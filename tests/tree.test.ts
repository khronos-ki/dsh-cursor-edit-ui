import assert from 'node:assert/strict'
import { test } from 'node:test'
import { joinPath, listPath, showEmptyCreateActions, sortEntries, TreeModel } from '../src/client/explorer/tree.ts'

test('根目录是空串，子路径用 / 连接', () => {
  assert.equal(joinPath('', 'docs'), 'docs')
  assert.equal(joinPath('docs', 'a.md'), 'docs/a.md')
})

test('相对键转成会话工作目录下的绝对路径', () => {
  assert.equal(listPath('D:/book', ''), 'D:/book')
  assert.equal(listPath('D:/book', 'docs/a.md'), 'D:/book/docs/a.md')
  assert.equal(listPath('D:\\', 'docs'), 'D:\\docs')
  assert.equal(listPath('/', 'x'), '/x')
})

test('目录在前，再按名字自然排序', () => {
  const sorted = sortEntries([
    { name: 'b.md', type: 'file' },
    { name: 'ch-10.md', type: 'file' },
    { name: 'z', type: 'directory' },
    { name: 'ch-2.md', type: 'file' },
    { name: 'a', type: 'directory' },
  ])
  assert.deepEqual(sorted.map(e => e.name), ['a', 'z', 'b.md', 'ch-2.md', 'ch-10.md'])
})

test('拍平成行：只展开的目录才露出子项，深度递增', () => {
  const tree = new TreeModel()
  tree.setChildren('', { status: 'ready', truncated: false, entries: [
    { name: 'docs', type: 'directory' }, { name: 'README.md', type: 'file' },
  ] })
  tree.setChildren('docs', { status: 'ready', truncated: false, entries: [{ name: 'a.md', type: 'file' }] })
  assert.deepEqual(tree.rows().map(r => r.path), ['docs', 'README.md'])
  assert.equal(tree.toggle('docs'), true)
  assert.deepEqual(tree.rows().map(r => [r.path, r.depth]), [['docs', 0], ['docs/a.md', 1], ['README.md', 0]])
  assert.equal(tree.toggle('docs'), false)
  assert.deepEqual(tree.rows().map(r => r.path), ['docs', 'README.md'])
})

test('take / restore 保留展开、子项和选中', () => {
  const tree = new TreeModel()
  tree.setChildren('', { status: 'ready', truncated: false, entries: [
    { name: 'docs', type: 'directory' }, { name: 'a.md', type: 'file' },
  ] })
  tree.toggle('docs')
  tree.setChildren('docs', { status: 'ready', truncated: false, entries: [{ name: 'b.md', type: 'file' }] })
  tree.setSelection({ items: ['a.md'], anchor: 'a.md' })
  const snap = tree.take()
  tree.reset()
  assert.deepEqual(tree.rows(), [])
  tree.restore(snap)
  assert.equal(tree.isExpanded('docs'), true)
  assert.deepEqual(tree.rows().map(r => r.path), ['docs', 'docs/b.md', 'a.md'])
  assert.deepEqual(tree.selection(), { items: ['a.md'], anchor: 'a.md' })
})

test('换会话 reset：展开、子项、选中全部清掉', () => {
  const tree = new TreeModel()
  tree.setChildren('', { status: 'ready', truncated: false, entries: [{ name: 'a.md', type: 'file' }] })
  tree.setSelection({ items: ['a.md'], anchor: 'a.md' })
  tree.reset()
  assert.equal(tree.children(''), undefined)
  assert.deepEqual(tree.selection(), { items: [], anchor: undefined })
  assert.deepEqual(tree.rows(), [])
})

test('每次变化版本号递增，供 useSyncExternalStore 比较', () => {
  const tree = new TreeModel()
  const before = tree.getSnapshot()
  tree.setSelection({ items: ['x'], anchor: 'x' })
  assert.notEqual(tree.getSnapshot(), before)
})

function sample(): TreeModel {
  const tree = new TreeModel()
  tree.setChildren('', { status: 'ready', truncated: false, entries: [
    { name: 'vol', type: 'directory' }, { name: '.git', type: 'directory' }, { name: '.env', type: 'file' }, { name: 'a.md', type: 'file' },
  ] })
  tree.setChildren('vol', { status: 'ready', truncated: false, entries: [{ name: 'ch', type: 'directory' }] })
  tree.setChildren('vol/ch', { status: 'ready', truncated: false, entries: [{ name: '1.md', type: 'file' }] })
  tree.toggle('vol')
  tree.toggle('vol/ch')
  return tree
}

test('隐藏文件始终列出，并标成 hidden', () => {
  const tree = sample()
  const rows = tree.rows()
  assert.ok(rows.some(r => r.path === '.git'))
  assert.ok(rows.some(r => r.path === '.env'))
  assert.deepEqual(rows.filter(r => r.hidden).map(r => r.path), ['.git', '.env'])
})

test('文件夹改名：展开状态、子项、选择与父目录条目都换到新键，不等重列即可见', () => {
  const tree = sample()
  tree.setSelection({ items: ['vol/ch/1.md', 'a.md'], anchor: 'vol/ch' })
  tree.remap('vol', 'book')
  assert.equal(tree.isExpanded('book/ch'), true)
  assert.equal(tree.isExpanded('vol'), false)
  assert.equal(tree.children('book/ch')?.status, 'ready')
  assert.deepEqual(tree.selection(), { items: ['book/ch/1.md', 'a.md'], anchor: 'book/ch' })
  assert.deepEqual(tree.rows().map(r => r.path), ['.git', 'book', 'book/ch', 'book/ch/1.md', '.env', 'a.md'])
})

test('删掉的文件夹连同子项、展开、选择一起忘掉；已读目录列表跟着变', () => {
  const tree = sample()
  tree.setSelection({ items: ['vol/ch/1.md', 'a.md'], anchor: 'vol/ch/1.md' })
  assert.deepEqual(tree.loadedDirs().sort(), ['', 'vol', 'vol/ch'])
  tree.forget('vol')
  assert.equal(tree.children('vol/ch'), undefined)
  assert.equal(tree.isExpanded('vol'), false)
  assert.deepEqual(tree.selection(), { items: ['a.md'], anchor: undefined })
  assert.deepEqual(tree.loadedDirs(), [''])
})

test('收起父目录时 loadedDirs 不含其下子目录，再展开时恢复', () => {
  const tree = sample()
  assert.deepEqual(tree.loadedDirs().sort(), ['', 'vol', 'vol/ch'])
  tree.toggle('vol')
  assert.deepEqual(tree.loadedDirs(), [''])
  tree.toggle('vol')
  assert.deepEqual(tree.loadedDirs().sort(), ['', 'vol', 'vol/ch'])
})

test('空文件夹给新建入口，正在该目录新建时不给，加载失败也不给', () => {
  const empty = { status: 'ready' as const, entries: [], truncated: false }
  assert.equal(showEmptyCreateActions(undefined, false), false)
  assert.equal(showEmptyCreateActions({ status: 'loading' }, false), false)
  assert.equal(showEmptyCreateActions({ status: 'failed', message: 'x' }, false), false)
  assert.equal(showEmptyCreateActions({ status: 'ready', entries: [{ name: 'a.md', type: 'file' }], truncated: false }, false), false)
  assert.equal(showEmptyCreateActions(empty, false), true)
  assert.equal(showEmptyCreateActions(empty, true), false)
})
