import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ExplorerController, type ExplorerDeps } from '../src/client/explorer/controller.ts'
import type { FsCall, FsOutcome } from '../src/client/explorer/fs-client.ts'
import { menuActions } from '../src/client/explorer/menu.ts'
import type { WorkspaceDirectoryEntry } from '../src/client/types.ts'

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
  const ids = (key: string | null, keys: string[]) => menuActions(h.controller, t, { sessionId: 's1', key, keys, dir: '' }).map(a => a.id)
  assert.deepEqual(ids('a.md', ['a.md', 'b.md']), ['copy-path', 'copy-relative', 'delete'])
  assert.deepEqual(ids('a.md', ['a.md']), [
    'new-file', 'new-folder', 'rename', 'delete', 'copy-path', 'copy-relative', 'reveal',
  ])
  assert.deepEqual(ids(null, []), ['new-file', 'new-folder'])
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

test('定位文件夹里的文件：展开祖先并列出，不改选择', async () => {
  const h = await harness()
  const order = h.controller.tree.rows().map(r => r.path)
  h.controller.click(rowOf(h, 'a.md'), { toggle: false, range: false }, order)
  assert.equal(h.controller.tree.isExpanded('vol'), false)
  await h.controller.locate('/book/vol/1.md')
  assert.equal(h.controller.tree.isExpanded('vol'), true)
  assert.ok(h.controller.tree.rows().some(r => r.path === 'vol/1.md'))
  assert.deepEqual(h.controller.tree.selection().items, ['a.md'])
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
