import assert from 'node:assert/strict'
import { test } from 'node:test'
import { joinPath, listPath, sortEntries, TreeModel } from '../src/client/explorer/tree.ts'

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

test('换会话 reset：展开、子项、选中全部清掉', () => {
  const tree = new TreeModel()
  tree.setChildren('', { status: 'ready', truncated: false, entries: [{ name: 'a.md', type: 'file' }] })
  tree.select('a.md')
  tree.reset()
  assert.equal(tree.children(''), undefined)
  assert.equal(tree.selected(), undefined)
  assert.deepEqual(tree.rows(), [])
})

test('每次变化版本号递增，供 useSyncExternalStore 比较', () => {
  const tree = new TreeModel()
  const before = tree.getSnapshot()
  tree.select('x')
  assert.notEqual(tree.getSnapshot(), before)
})
