import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ExplorerController, type ExplorerDeps } from '../src/client/explorer/controller.ts'
import type { FsCall, FsOutcome } from '../src/client/explorer/fs-client.ts'
import { menuActions } from '../src/client/explorer/menu.ts'
import type { WorkspaceDirectoryEntry, WorkspaceFileWatchFrame } from '../src/client/types.ts'

const ROOT = '/book'
const t = (key: string, params?: Record<string, string | number>): string => params === undefined ? key : `${key}:${JSON.stringify(params)}`

interface Harness {
  readonly controller: ExplorerController
  readonly calls: FsCall[]
  readonly moved: [string, string][]
  readonly closed: string[][]
  readonly opened: string[]
  readonly copied: string[]
  readonly revealed: string[]
  dirty: string[]
  flushed: string[][]
  flushOk: boolean
  failNext: FsOutcome | undefined
  clipboardFail: Error | undefined
  revealFail: FsOutcome | undefined
}

const LISTING: Record<string, WorkspaceDirectoryEntry[]> = {
  '/book': [{ name: 'vol', type: 'directory' }, { name: 'a.md', type: 'file' }, { name: 'b.md', type: 'file' }],
  '/book/vol': [{ name: 'ch', type: 'directory' }, { name: '1.md', type: 'file' }],
  '/book/vol/ch': [],
}

async function harness(): Promise<Harness> {
  const h: Harness = {
    controller: undefined as never, calls: [], moved: [], closed: [], opened: [], copied: [], revealed: [],
    dirty: [], flushed: [], flushOk: true, failNext: undefined, clipboardFail: undefined, revealFail: undefined,
  }
  const deps: ExplorerDeps = {
    list: (_sessionId, path) => Promise.resolve({ ok: true, value: { path, entries: LISTING[path] ?? [], truncated: false } }),
    fs: (call) => {
      h.calls.push(call)
      const outcome = h.failNext ?? { ok: true }
      h.failNext = undefined
      return Promise.resolve(outcome)
    },
    follow: {
      unsavedKeys: () => h.dirty,
      closeUnder: (_root, keys) => { h.closed.push([...keys]) },
      moved: (_root, from, to) => { h.moved.push([from, to]); return Promise.resolve() },
    },
    flush: async (keys) => {
      h.flushed.push([...keys])
      if (!h.flushOk) return false
      h.dirty = []
      return true
    },
    open: (_sessionId, path) => { h.opened.push(path) },
    clipboard: {
      writeText: (text) => {
        if (h.clipboardFail !== undefined) return Promise.reject(h.clipboardFail)
        h.copied.push(text)
        return Promise.resolve()
      },
    },
    reveal: (_sessionId, path) => {
      h.revealed.push(path)
      const outcome = h.revealFail ?? { ok: true }
      h.revealFail = undefined
      return Promise.resolve(outcome)
    },
    t,
  }
  Object.assign(h, { controller: new ExplorerController(deps) })
  h.controller.bind('s1', ROOT)
  await new Promise(resolve => setImmediate(resolve))
  return h
}

const rowOf = (h: Harness, path: string) => {
  const row = h.controller.tree.rows().find(r => r.path === path)
  assert.ok(row, path)
  return row
}

test('单击文件打开，Ctrl/Shift 单击不打开', async () => {
  const h = await harness()
  const order = h.controller.tree.rows().map(r => r.path)
  h.controller.click(rowOf(h, 'a.md'), { toggle: false, range: false }, order)
  h.controller.click(rowOf(h, 'b.md'), { toggle: true, range: false }, order)
  assert.deepEqual(h.opened, ['/book/a.md'])
  assert.deepEqual(h.controller.tree.selection().items, ['a.md', 'b.md'])
})

test('新建文件：发 create、刷新后选中并打开；重名留着输入框并提示', async () => {
  const h = await harness()
  h.controller.beginCreate('vol', 'file')
  assert.equal(h.controller.tree.isExpanded('vol'), true)
  h.failNext = { ok: false, code: 'exists', message: 'x' }
  assert.equal(await h.controller.commitEdit('1.md'), false)
  assert.match(h.controller.getSnapshot().notice?.text ?? '', /fs\.exists.*1\.md/u)
  assert.notEqual(h.controller.getSnapshot().edit, undefined)
  assert.equal(await h.controller.commitEdit(' 2.md '), true)
  assert.deepEqual(h.calls.at(-1), { sessionId: 's1', op: 'create', path: '/book/vol/2.md' })
  assert.deepEqual(h.controller.tree.selection().items, ['vol/2.md'])
  assert.deepEqual(h.opened, ['/book/vol/2.md'])
})

test('名字为空就放弃，非法字符提示', async () => {
  const h = await harness()
  h.controller.beginCreate('', 'directory')
  assert.equal(await h.controller.commitEdit('a/b'), false)
  assert.equal(h.calls.length, 0)
  assert.equal(await h.controller.commitEdit('  '), true)
  assert.equal(h.controller.getSnapshot().edit, undefined)
})

test('重命名：有未写出的字先写完再改名；写出失败则不改', async () => {
  const h = await harness()
  h.dirty = ['k:a.md']
  h.flushOk = false
  await h.controller.beginRename('a.md')
  assert.equal(h.controller.getSnapshot().edit, undefined)
  assert.deepEqual(h.flushed, [['k:a.md']])
  h.flushOk = true
  await h.controller.beginRename('a.md')
  assert.equal(h.controller.getSnapshot().edit?.kind, 'rename')
  assert.equal(await h.controller.commitEdit('c.md'), true)
  assert.deepEqual(h.calls.at(-1), { sessionId: 's1', op: 'rename', path: '/book/a.md', to: '/book/c.md' })
  assert.deepEqual(h.moved, [['a.md', 'c.md']])
})

test('删除：只删最外层，立刻删、关标签，不弹确认', async () => {
  const h = await harness()
  h.dirty = ['1.md']
  await h.controller.requestDelete(['vol/1.md', 'vol', 'a.md'])
  assert.deepEqual(h.calls.map(c => [c.op, c.path]), [['delete', '/book/vol'], ['delete', '/book/a.md']])
  assert.deepEqual(h.closed, [['vol'], ['a.md']])
  assert.equal(h.controller.getSnapshot().busy, false)
})

test('拖拽：多选一起移进文件夹；不能拖进自己；重名提示', async () => {
  const h = await harness()
  const order = h.controller.tree.rows().map(r => r.path)
  h.controller.click(rowOf(h, 'a.md'), { toggle: false, range: false }, order)
  h.controller.click(rowOf(h, 'b.md'), { toggle: false, range: true }, order)
  assert.deepEqual(h.controller.startDrag('b.md'), ['a.md', 'b.md'])
  assert.equal(h.controller.dragOver('vol'), true)
  assert.equal(h.controller.getSnapshot().dropTarget, 'vol')
  h.failNext = { ok: false, code: 'exists', message: 'x' }
  await h.controller.drop('vol')
  assert.deepEqual(h.calls.map(c => [c.path, c.to]), [['/book/a.md', '/book/vol/a.md'], ['/book/b.md', '/book/vol/b.md']])
  assert.deepEqual(h.moved, [['b.md', 'vol/b.md']])
  assert.match(h.controller.getSnapshot().notice?.text ?? '', /fs\.exists.*a\.md/u)
  h.controller.startDrag('vol')
  assert.equal(h.controller.dragOver('vol'), false)
  assert.equal(h.controller.dragOver('vol/ch'), false)
})

test('右键菜单：单项含复制与在资源管理器中显示；多选复制+删除；空白处只有新建', async () => {
  const h = await harness()
  const items = (key: string | null, keys: string[]) =>
    menuActions(h.controller, t, { sessionId: 's1', key, keys, dir: '' }).map(a => [a.id, a.separatorBefore === true])
  assert.deepEqual(items('a.md', ['a.md', 'b.md']), [
    ['copy-path', false], ['copy-relative', false], ['delete', true],
  ])
  assert.deepEqual(items('a.md', ['a.md']), [
    ['new-file', false], ['new-folder', false], ['rename', true],
    ['copy-path', true], ['copy-relative', false], ['reveal', false], ['delete', true],
  ])
  assert.deepEqual(items(null, []), [['new-file', false], ['new-folder', false]])
  assert.deepEqual(menuActions(h.controller, t, { sessionId: 'other', key: null, keys: [], dir: '' }), [])
})

test('复制路径：绝对路径、相对路径、多选换行；失败时提示', async () => {
  const h = await harness()
  await h.controller.copyPaths(['a.md'], 'absolute')
  await h.controller.copyPaths(['vol/1.md'], 'relative')
  await h.controller.copyPaths(['a.md', 'b.md'], 'absolute')
  assert.deepEqual(h.copied, ['/book/a.md', 'vol/1.md', '/book/a.md\n/book/b.md'])
  h.clipboardFail = new Error('denied')
  await h.controller.copyPaths(['a.md'], 'absolute')
  assert.match(h.controller.getSnapshot().notice?.text ?? '', /fs\.failed.*denied/u)
})

test('在资源管理器中显示：走绝对路径；找不到时提示', async () => {
  const h = await harness()
  await h.controller.reveal('vol/1.md')
  assert.deepEqual(h.revealed, ['/book/vol/1.md'])
  h.revealFail = { ok: false, code: 'not-found', message: 'gone' }
  await h.controller.reveal('ghost.md')
  assert.match(h.controller.getSnapshot().notice?.text ?? '', /fs\.notFound.*ghost\.md/u)
})

test('同一项目换会话保留展开；换项目各记各的，切回去还在', async () => {
  const h = await harness()
  h.controller.tree.toggle('vol')
  await h.controller.load('vol')
  assert.equal(h.controller.tree.isExpanded('vol'), true)
  h.controller.bind('s2', ROOT)
  assert.equal(h.controller.sessionId, 's2')
  assert.equal(h.controller.tree.isExpanded('vol'), true)
  h.controller.bind('s3', '/novel')
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(h.controller.tree.isExpanded('vol'), false)
  h.controller.bind('s1', ROOT)
  assert.equal(h.controller.tree.isExpanded('vol'), true)
})

test('右键点在未选中的项上：只选它', async () => {
  const h = await harness()
  const order = h.controller.tree.rows().map(r => r.path)
  h.controller.click(rowOf(h, 'a.md'), { toggle: false, range: false }, order)
  h.controller.click(rowOf(h, 'b.md'), { toggle: true, range: false }, order)
  const target = h.controller.menuTarget(rowOf(h, 'vol'))
  assert.deepEqual(target, { sessionId: 's1', key: 'vol', keys: ['vol'], dir: 'vol' })
  assert.deepEqual(h.controller.menuTarget(rowOf(h, 'vol'))?.keys, ['vol'])
})

test('定位文件夹里的文件：展开祖先、列出并选中当前文件', async () => {
  const h = await harness()
  const order = h.controller.tree.rows().map(r => r.path)
  h.controller.click(rowOf(h, 'a.md'), { toggle: false, range: false }, order)
  assert.equal(h.controller.tree.isExpanded('vol'), false)
  await h.controller.locate('/book/vol/1.md')
  assert.equal(h.controller.tree.isExpanded('vol'), true)
  assert.ok(h.controller.tree.rows().some(r => r.path === 'vol/1.md'))
  assert.deepEqual(h.controller.tree.selection(), { items: ['vol/1.md'], anchor: 'vol/1.md' })
  await h.controller.locate('/book/vol/ch/ghost.md')
  assert.equal(h.controller.tree.isExpanded('vol/ch'), true)
})

test('在文件栏中定位：展开祖先、选中该文件并发出滚动目标', async () => {
  const h = await harness()
  await h.controller.revealInTree('/book/vol/1.md')
  assert.equal(h.controller.tree.isExpanded('vol'), true)
  assert.deepEqual(h.controller.tree.selection().items, ['vol/1.md'])
  assert.equal(h.controller.getSnapshot().revealed?.key, 'vol/1.md')
})

test('定位根上的文件：不展开目录；工作区外的路径不做事', async () => {
  const h = await harness()
  await h.controller.locate('/book/a.md')
  assert.equal(h.controller.tree.isExpanded('vol'), false)
  await h.controller.locate('/other/a.md')
  assert.equal(h.controller.tree.isExpanded('vol'), false)
  assert.deepEqual(h.controller.tree.rows().map(r => r.path), ['vol', 'a.md', 'b.md'])
})

test('快速切到另一个文件时，上一次定位不再展开旧路径的更深层', async () => {
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  const listed: string[] = []
  const deps: ExplorerDeps = {
    list: async (_sessionId, path) => {
      listed.push(path)
      if (path === '/book/vol') await gate
      return { ok: true, value: { path, entries: LISTING[path] ?? [], truncated: false } }
    },
    fs: async () => ({ ok: true }),
    follow: { unsavedKeys: () => [], closeUnder: () => {}, moved: async () => {} },
    flush: async () => true,
    open: () => {},
    clipboard: { writeText: async () => {} },
    reveal: async () => ({ ok: true }),
    t,
  }
  const controller = new ExplorerController(deps)
  controller.bind('s1', ROOT)
  await new Promise(resolve => setImmediate(resolve))
  const first = controller.locate('/book/vol/ch/ghost.md')
  await new Promise(resolve => setImmediate(resolve))
  const second = controller.locate('/book/a.md')
  release()
  await Promise.all([first, second])
  assert.equal(controller.tree.isExpanded('vol'), true)
  assert.equal(controller.tree.isExpanded('vol/ch'), false)
  assert.ok(!listed.includes('/book/vol/ch'))
})

class Feed {
  readonly frames: WorkspaceFileWatchFrame[] = []
  signal: AbortSignal | undefined
  #wake: (() => void) | undefined
  push(frame: WorkspaceFileWatchFrame): void {
    this.frames.push(frame)
    this.#wake?.()
  }
  async *iterate(signal: AbortSignal): AsyncIterable<WorkspaceFileWatchFrame> {
    this.signal = signal
    while (!signal.aborted) {
      const frame = this.frames.shift()
      if (frame !== undefined) {
        yield frame
        continue
      }
      await new Promise<void>((resolve) => {
        this.#wake = resolve
        signal.addEventListener('abort', () => { resolve() }, { once: true })
      })
    }
  }
}

const flush = (): Promise<void> => new Promise(resolve => { setTimeout(resolve, 0) })

test('磁盘变化：根目录自动重列新文件；展开才订子目录，收起退订', async () => {
  const listing: Record<string, WorkspaceDirectoryEntry[]> = {
    '/book': [{ name: 'vol', type: 'directory' }, { name: 'a.md', type: 'file' }],
    '/book/vol': [{ name: '1.md', type: 'file' }],
  }
  const feeds = new Map<string, Feed>()
  const listed: string[] = []
  const controller = new ExplorerController({
    list: async (_sessionId, path) => {
      listed.push(path)
      return { ok: true, value: { path, entries: listing[path] ?? [], truncated: false } }
    },
    fs: async () => ({ ok: true }),
    follow: { unsavedKeys: () => [], closeUnder: () => {}, moved: async () => {} },
    flush: async () => true,
    open: () => {},
    clipboard: { writeText: async () => {} },
    reveal: async () => ({ ok: true }),
    changes: (sessionId, path, signal) => {
      const feed = new Feed()
      feeds.set(`${sessionId} ${path}`, feed)
      return feed.iterate(signal)
    },
    t,
  })
  controller.bind('s1', ROOT)
  await flush()
  assert.ok(feeds.has('s1 /book'))
  assert.equal(feeds.has('s1 /book/vol'), false)
  listing['/book'] = [...listing['/book']!, { name: 'new.md', type: 'file' }]
  feeds.get('s1 /book')!.push({ kind: 'change', change: { absolutePath: '/book', version: 'v2' } })
  await flush()
  assert.ok(controller.tree.rows().some(row => row.path === 'new.md'))

  controller.click(controller.tree.rows().find(r => r.path === 'vol')!, { toggle: false, range: false }, controller.tree.rows().map(r => r.path))
  await flush()
  assert.ok(feeds.has('s1 /book/vol'))
  const volSignal = feeds.get('s1 /book/vol')!.signal
  controller.click(controller.tree.rows().find(r => r.path === 'vol')!, { toggle: false, range: false }, controller.tree.rows().map(r => r.path))
  await flush()
  assert.equal(volSignal?.aborted, true)
  controller.unbind()
})

test('目录被删：忘掉该夹并重列父目录', async () => {
  const listing: Record<string, WorkspaceDirectoryEntry[]> = {
    '/book': [{ name: 'vol', type: 'directory' }, { name: 'a.md', type: 'file' }],
    '/book/vol': [{ name: '1.md', type: 'file' }],
  }
  const feeds = new Map<string, Feed>()
  const controller = new ExplorerController({
    list: async (_sessionId, path) => ({ ok: true, value: { path, entries: listing[path] ?? [], truncated: false } }),
    fs: async () => ({ ok: true }),
    follow: { unsavedKeys: () => [], closeUnder: () => {}, moved: async () => {} },
    flush: async () => true,
    open: () => {},
    clipboard: { writeText: async () => {} },
    reveal: async () => ({ ok: true }),
    changes: (sessionId, path, signal) => {
      const feed = new Feed()
      feeds.set(`${sessionId} ${path}`, feed)
      return feed.iterate(signal)
    },
    t,
  })
  controller.bind('s1', ROOT)
  await flush()
  controller.click(controller.tree.rows().find(r => r.path === 'vol')!, { toggle: false, range: false }, controller.tree.rows().map(r => r.path))
  await flush()
  listing['/book'] = [{ name: 'a.md', type: 'file' }]
  feeds.get('s1 /book/vol')!.push({ kind: 'change', change: { absolutePath: '/book/vol', absent: true } })
  await flush()
  assert.equal(controller.tree.isExpanded('vol'), false)
  assert.ok(!controller.tree.rows().some(row => row.path === 'vol' || row.path.startsWith('vol/')))
  controller.unbind()
})

test('同一目录连续失效时，在途 list 结束后再多列一次', async () => {
  let release!: () => void
  let hang = false
  const gate = new Promise<void>(resolve => { release = resolve })
  const listed: string[] = []
  const feeds = new Map<string, Feed>()
  const controller = new ExplorerController({
    list: async (_sessionId, path) => {
      listed.push(path)
      if (hang && path === '/book') await gate
      return { ok: true, value: { path, entries: LISTING[path] ?? [], truncated: false } }
    },
    fs: async () => ({ ok: true }),
    follow: { unsavedKeys: () => [], closeUnder: () => {}, moved: async () => {} },
    flush: async () => true,
    open: () => {},
    clipboard: { writeText: async () => {} },
    reveal: async () => ({ ok: true }),
    changes: (sessionId, path, signal) => {
      const feed = new Feed()
      feeds.set(`${sessionId} ${path}`, feed)
      return feed.iterate(signal)
    },
    t,
  })
  controller.bind('s1', ROOT)
  await flush()
  listed.length = 0
  hang = true
  feeds.get('s1 /book')!.push({ kind: 'change', change: { absolutePath: '/book', version: 'a' } })
  await flush()
  feeds.get('s1 /book')!.push({ kind: 'change', change: { absolutePath: '/book', version: 'b' } })
  await flush()
  assert.equal(listed.filter(path => path === '/book').length, 1)
  release()
  await flush()
  await flush()
  assert.equal(listed.filter(path => path === '/book').length, 2)
  controller.unbind()
})

test('同一项目换会话：目录监听改订新会话', async () => {
  const feeds = new Map<string, Feed>()
  const controller = new ExplorerController({
    list: async (_sessionId, path) => ({ ok: true, value: { path, entries: LISTING[path] ?? [], truncated: false } }),
    fs: async () => ({ ok: true }),
    follow: { unsavedKeys: () => [], closeUnder: () => {}, moved: async () => {} },
    flush: async () => true,
    open: () => {},
    clipboard: { writeText: async () => {} },
    reveal: async () => ({ ok: true }),
    changes: (sessionId, path, signal) => {
      const feed = new Feed()
      feeds.set(`${sessionId} ${path}`, feed)
      return feed.iterate(signal)
    },
    t,
  })
  controller.bind('s1', ROOT)
  await flush()
  const first = feeds.get('s1 /book')!.signal
  controller.bind('s2', ROOT)
  await flush()
  assert.equal(first?.aborted, true)
  assert.ok(feeds.has('s2 /book'))
  controller.unbind()
})

test('刷新：重列根目录与已展开目录，保留展开态和选择', async () => {
  const listed: string[] = []
  const deps: ExplorerDeps = {
    list: async (_sessionId, path) => {
      listed.push(path)
      return { ok: true, value: { path, entries: LISTING[path] ?? [], truncated: false } }
    },
    fs: async () => ({ ok: true }),
    follow: { unsavedKeys: () => [], closeUnder: () => {}, moved: async () => {} },
    flush: async () => true,
    open: () => {},
    clipboard: { writeText: async () => {} },
    reveal: async () => ({ ok: true }),
    t,
  }
  const controller = new ExplorerController(deps)
  controller.bind('s1', ROOT)
  await new Promise(resolve => setImmediate(resolve))
  const order = controller.tree.rows().map(r => r.path)
  controller.click(controller.tree.rows().find(r => r.path === 'vol')!, { toggle: false, range: false }, order)
  await new Promise(resolve => setImmediate(resolve))
  controller.click(controller.tree.rows().find(r => r.path === 'a.md')!, { toggle: false, range: false }, controller.tree.rows().map(r => r.path))
  listed.length = 0
  await controller.refresh()
  assert.deepEqual(new Set(listed), new Set(['/book', '/book/vol']))
  assert.equal(controller.tree.isExpanded('vol'), true)
  assert.deepEqual(controller.tree.selection().items, ['a.md'])
})

test('重命名文件夹前先退订该夹及子夹监听与打开标签监听，改名后再按新路径订回', async () => {
  const listing: Record<string, WorkspaceDirectoryEntry[]> = {
    '/book': [{ name: 'vol', type: 'directory' }, { name: 'a.md', type: 'file' }],
    '/book/vol': [{ name: 'ch', type: 'directory' }, { name: '1.md', type: 'file' }],
    '/book/vol/ch': [],
    '/book/1.vol': [{ name: 'ch', type: 'directory' }, { name: '1.md', type: 'file' }],
    '/book/1.vol/ch': [],
  }
  const feeds = new Map<string, Feed>()
  const events: string[] = []
  let volAbortedDuringFs = false
  let chAbortedDuringFs = false
  const controller = new ExplorerController({
    list: async (_sessionId, path) => ({ ok: true, value: { path, entries: listing[path] ?? [], truncated: false } }),
    fs: async (call) => {
      events.push(`fs:${call.op}`)
      volAbortedDuringFs = feeds.get('s1 /book/vol')?.signal?.aborted === true
      chAbortedDuringFs = feeds.get('s1 /book/vol/ch')?.signal?.aborted === true
      listing['/book'] = [{ name: '1.vol', type: 'directory' }, { name: 'a.md', type: 'file' }]
      return { ok: true }
    },
    follow: {
      unsavedKeys: () => [],
      closeUnder: () => {},
      moved: async () => { events.push('moved') },
      pauseUnder: (_root, keys) => { events.push(`pause:${keys.join(',')}`) },
      resume: () => { events.push('resume') },
    },
    flush: async () => true,
    open: () => {},
    clipboard: { writeText: async () => {} },
    reveal: async () => ({ ok: true }),
    changes: (sessionId, path, signal) => {
      const feed = new Feed()
      feeds.set(`${sessionId} ${path}`, feed)
      return feed.iterate(signal)
    },
    t,
  })
  controller.bind('s1', ROOT)
  await flush()
  controller.click(controller.tree.rows().find(r => r.path === 'vol')!, { toggle: false, range: false }, controller.tree.rows().map(r => r.path))
  await flush()
  controller.click(controller.tree.rows().find(r => r.path === 'vol/ch')!, { toggle: false, range: false }, controller.tree.rows().map(r => r.path))
  await flush()
  assert.equal(feeds.get('s1 /book/vol')?.signal?.aborted, false)
  assert.equal(feeds.get('s1 /book/vol/ch')?.signal?.aborted, false)

  await controller.beginRename('vol')
  assert.equal(await controller.commitEdit('1.vol'), true)
  assert.equal(volAbortedDuringFs, true)
  assert.equal(chAbortedDuringFs, true)
  assert.deepEqual(events, ['pause:vol', 'fs:rename', 'moved', 'resume'])
  assert.equal(feeds.get('s1 /book/1.vol')?.signal?.aborted, false)
  assert.equal(feeds.get('s1 /book/1.vol/ch')?.signal?.aborted, false)
  controller.unbind()
})

test('重命名回车瞬间乐观更新树节点并收起输入框；后台失败则回滚树并恢复输入框', async () => {
  const h = await harness()
  let rowsDuringFs: string[] = []
  let editDuringFs: unknown = 'unset'
  const origFs = h.controller
  void origFs
  let failMode = false
  const controller = new ExplorerController({
    list: (_sessionId, path) => Promise.resolve({ ok: true, value: { path, entries: LISTING[path] ?? [], truncated: false } }),
    fs: async () => {
      rowsDuringFs = controller.tree.rows().map(r => r.path)
      editDuringFs = controller.getSnapshot().edit
      if (failMode) return { ok: false, code: 'fs-failed', message: 'busy' }
      return { ok: true }
    },
    follow: { unsavedKeys: () => [], closeUnder: () => {}, moved: async () => {} },
    flush: async () => true,
    open: () => {},
    clipboard: { writeText: async () => {} },
    reveal: async () => ({ ok: true }),
    t,
  })
  controller.bind('s1', ROOT)
  await flush()

  failMode = true
  await controller.beginRename('vol')
  assert.equal(await controller.commitEdit('1.vol'), false)
  assert.deepEqual(rowsDuringFs, ['1.vol', 'a.md', 'b.md'])
  assert.equal(editDuringFs, undefined)
  // 失败后回滚回 vol 并恢复编辑态
  assert.deepEqual(controller.tree.rows().map(r => r.path), ['vol', 'a.md', 'b.md'])
  assert.deepEqual(controller.getSnapshot().edit, { kind: 'rename', key: 'vol' })

  failMode = false
  assert.equal(await controller.commitEdit('1.vol'), true)
  assert.deepEqual(rowsDuringFs, ['1.vol', 'a.md', 'b.md'])
  assert.equal(editDuringFs, undefined)
  assert.equal(controller.getSnapshot().edit, undefined)
})
