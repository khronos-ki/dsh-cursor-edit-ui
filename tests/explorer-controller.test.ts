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
  dirty: string[]
  failNext: FsOutcome | undefined
}

const LISTING: Record<string, WorkspaceDirectoryEntry[]> = {
  '/book': [{ name: 'vol', type: 'directory' }, { name: 'a.md', type: 'file' }, { name: 'b.md', type: 'file' }],
  '/book/vol': [{ name: 'ch', type: 'directory' }, { name: '1.md', type: 'file' }],
  '/book/vol/ch': [],
}

async function harness(): Promise<Harness> {
  const h: Harness = { controller: undefined as never, calls: [], moved: [], closed: [], opened: [], dirty: [], failNext: undefined }
  const deps: ExplorerDeps = {
    list: (_sessionId, path) => Promise.resolve({ ok: true, value: { path, entries: LISTING[path] ?? [], truncated: false } }),
    fs: (call) => {
      h.calls.push(call)
      const outcome = h.failNext ?? { ok: true }
      h.failNext = undefined
      return Promise.resolve(outcome)
    },
    follow: {
      dirtyUnder: () => h.dirty,
      closeUnder: (_root, keys) => { h.closed.push([...keys]) },
      moved: (_root, from, to) => { h.moved.push([from, to]); return Promise.resolve() },
    },
    open: (_sessionId, path) => { h.opened.push(path) },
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

test('重命名：发 rename、标签跟随；有未保存修改时不让改', async () => {
  const h = await harness()
  h.dirty = ['a.md']
  h.controller.beginRename('a.md')
  assert.equal(h.controller.getSnapshot().edit, undefined)
  assert.match(h.controller.getSnapshot().notice?.text ?? '', /fs\.saveFirst/u)
  h.dirty = []
  h.controller.beginRename('a.md')
  assert.equal(await h.controller.commitEdit('c.md'), true)
  assert.deepEqual(h.calls.at(-1), { sessionId: 's1', op: 'rename', path: '/book/a.md', to: '/book/c.md' })
  assert.deepEqual(h.moved, [['a.md', 'c.md']])
})

test('删除：只删最外层，确认里点名未保存的文件，删完关标签', async () => {
  const h = await harness()
  h.dirty = ['1.md']
  h.controller.requestDelete(['vol/1.md', 'vol', 'a.md'])
  assert.deepEqual(h.controller.getSnapshot().dialog, { keys: ['vol', 'a.md'], dirty: ['1.md'] })
  await h.controller.confirmDelete()
  assert.deepEqual(h.calls.map(c => [c.op, c.path]), [['delete', '/book/vol'], ['delete', '/book/a.md']])
  assert.deepEqual(h.closed, [['vol'], ['a.md']])
  assert.equal(h.controller.getSnapshot().dialog, undefined)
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

test('右键菜单：多选只有删除；单项四项；空白处只有新建', async () => {
  const h = await harness()
  const ids = (key: string | null, keys: string[]) => menuActions(h.controller, t, { sessionId: 's1', key, keys, dir: '' }).map(a => a.id)
  assert.deepEqual(ids('a.md', ['a.md', 'b.md']), ['delete'])
  assert.deepEqual(ids('a.md', ['a.md']), ['new-file', 'new-folder', 'rename', 'delete'])
  assert.deepEqual(ids(null, []), ['new-file', 'new-folder'])
  assert.deepEqual(menuActions(h.controller, t, { sessionId: 'other', key: null, keys: [], dir: '' }), [])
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
