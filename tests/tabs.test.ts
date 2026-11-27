import assert from 'node:assert/strict'
import { test } from 'node:test'
import { editorPlaceholder, MAX_OPEN_TABS, tabKey, tabWheelDelta, visibleTabScrollLeft, WorkbenchTabs } from '../src/client/shell/tabs.ts'

test('同一文件开两次只有一个标签，并成为当前', () => {
  const tabs = new WorkbenchTabs()
  tabs.setSession('s1')
  tabs.open('s1', 'D:/book/a.md')
  tabs.open('s1', 'D:/book/b.md')
  tabs.open('s1', 'D:/book/a.md')
  const snap = tabs.getSnapshot()
  assert.deepEqual(snap.tabs.map(t => t.title), ['a.md', 'b.md'])
  assert.equal(snap.active, tabKey('s1', 'D:/book/a.md'))
})

test('关掉当前标签，右邻成为当前；没有右邻用左邻', () => {
  const tabs = new WorkbenchTabs()
  tabs.setSession('s1')
  const a = tabs.open('s1', '/a.md')
  const b = tabs.open('s1', '/b.md')
  const c = tabs.open('s1', '/c.md')
  tabs.activate(b)
  tabs.close(b)
  assert.equal(tabs.getSnapshot().active, c)
  tabs.close(c)
  assert.equal(tabs.getSnapshot().active, a)
  tabs.close(a)
  assert.equal(tabs.getSnapshot().active, undefined)
})

test('标签按会话分开，切回来还在', () => {
  const tabs = new WorkbenchTabs()
  tabs.setSession('s1')
  tabs.open('s1', '/a.md')
  tabs.setSession('s2')
  assert.deepEqual(tabs.getSnapshot().tabs, [])
  tabs.setSession('s1')
  assert.deepEqual(tabs.getSnapshot().tabs.map(t => t.path), ['/a.md'])
})

test('同一工作目录的多个会话共用打开的文件，标签上的会话换成当前的', () => {
  const tabs = new WorkbenchTabs()
  tabs.setSession('a', '/proj')
  tabs.open('a', '/proj/a.md')
  tabs.setView(tabKey('a', '/proj/a.md'), 'preview')
  tabs.setSession('b', '/proj')
  const snap = tabs.getSnapshot()
  assert.deepEqual(snap.tabs.map(t => ({ path: t.path, view: t.view, sessionId: t.sessionId })), [
    { path: '/proj/a.md', view: 'preview', sessionId: 'b' },
  ])
  assert.equal(snap.active, tabKey('b', '/proj/a.md'))
  assert.equal(snap.sessionId, 'b')
})

test('不同工作目录不共用打开的文件，切回去还在', () => {
  const tabs = new WorkbenchTabs()
  tabs.setSession('book', '/book')
  tabs.open('book', '/book/a.md')
  tabs.setSession('novel', '/novel')
  assert.deepEqual(tabs.getSnapshot().tabs, [])
  tabs.open('novel', '/novel/x.md')
  tabs.setSession('book', '/book')
  assert.deepEqual(tabs.getSnapshot().tabs.map(t => t.path), ['/book/a.md'])
  tabs.setSession('novel', '/novel')
  assert.deepEqual(tabs.getSnapshot().tabs.map(t => t.path), ['/novel/x.md'])
})

test('打开别的会话的文件不混进当前会话', () => {
  const tabs = new WorkbenchTabs()
  tabs.setSession('s1')
  tabs.open('s2', '/x.md')
  assert.deepEqual(tabs.getSnapshot().tabs, [])
})

test('快照带当前工作目录，用来把标签路径收成相对路径', () => {
  const tabs = new WorkbenchTabs()
  assert.equal(tabs.getSnapshot().cwd, undefined)
  tabs.setSession('s1', 'E:\\Book')
  assert.equal(tabs.getSnapshot().cwd, 'E:\\Book')
  tabs.setSession('s2', '/other')
  assert.equal(tabs.getSnapshot().cwd, '/other')
})

test('Windows 反斜杠路径也取出文件名', () => {
  const tabs = new WorkbenchTabs()
  tabs.setSession('s1')
  tabs.open('s1', 'E:\\book\\ch-01.md')
  assert.equal(tabs.getSnapshot().tabs[0]?.title, 'ch-01.md')
})

const viewOf = (tabs: WorkbenchTabs, key: string): string | undefined => tabs.getSnapshot().tabs.find(t => t.key === key)?.view

test('新标签默认是编辑视图；视图按标签记，切走再切回不变', () => {
  const tabs = new WorkbenchTabs()
  tabs.setSession('s1')
  const a = tabs.open('s1', '/a.md')
  const b = tabs.open('s1', '/b.md')
  assert.equal(viewOf(tabs, a), 'edit')
  tabs.setView(a, 'preview')
  tabs.activate(b)
  tabs.activate(a)
  assert.equal(viewOf(tabs, a), 'preview')
  assert.equal(viewOf(tabs, b), 'edit')
})

test('同一文件再次打开保持原视图；关掉后重开回到编辑', () => {
  const tabs = new WorkbenchTabs()
  tabs.setSession('s1')
  const a = tabs.open('s1', '/a.md')
  tabs.setView(a, 'preview')
  tabs.open('s1', '/a.md')
  assert.equal(viewOf(tabs, a), 'preview')
  tabs.close(a)
  tabs.open('s1', '/a.md')
  assert.equal(viewOf(tabs, a), 'edit')
})

test('空的目标会话继承来源的路径、视图和当前标签', () => {
  const tabs = new WorkbenchTabs()
  tabs.setSession('old')
  const a = tabs.open('old', '/a.md')
  tabs.open('old', '/b.md')
  tabs.setView(a, 'preview')
  tabs.activate(a)
  tabs.setSession('blank')
  const copied = tabs.inherit('old', 'blank')
  assert.deepEqual(copied.map(t => ({ path: t.path, view: t.view, sessionId: t.sessionId })), [
    { path: '/a.md', view: 'preview', sessionId: 'blank' },
    { path: '/b.md', view: 'edit', sessionId: 'blank' },
  ])
  const snap = tabs.getSnapshot()
  assert.deepEqual(snap.tabs.map(t => t.path), ['/a.md', '/b.md'])
  assert.equal(snap.active, tabKey('blank', '/a.md'))
  assert.equal(viewOf(tabs, tabKey('blank', '/a.md')), 'preview')
})

test('目标已有标签或来源为空则不继承；同会话是空操作', () => {
  const tabs = new WorkbenchTabs()
  tabs.setSession('old')
  tabs.open('old', '/a.md')
  assert.deepEqual(tabs.inherit('old', 'old'), [])
  tabs.setSession('blank')
  tabs.open('blank', '/kept.md')
  assert.deepEqual(tabs.inherit('old', 'blank').map(t => t.path), [])
  assert.deepEqual(tabs.getSnapshot().tabs.map(t => t.path), ['/kept.md'])
  tabs.setSession('empty-src')
  assert.deepEqual(tabs.inherit('missing', 'empty-src'), [])
})

test('文件不存在：清掉当前标签，不把上一个文件继续当作打开中', () => {
  const tabs = new WorkbenchTabs()
  tabs.setSession('s1')
  tabs.open('s1', '/a.md')
  tabs.setError('old')
  tabs.showMissing()
  const snap = tabs.getSnapshot()
  assert.equal(snap.blank, 'missing')
  assert.equal(snap.active, undefined)
  assert.equal(snap.error, undefined)
  assert.deepEqual(snap.tabs.map(t => t.path), ['/a.md'])
})

test('再打开或点标签时退出缺失空状态', () => {
  const tabs = new WorkbenchTabs()
  tabs.setSession('s1')
  const a = tabs.open('s1', '/a.md')
  tabs.open('s1', '/b.md')
  tabs.showMissing()
  tabs.activate(a)
  assert.equal(tabs.getSnapshot().blank, undefined)
  assert.equal(tabs.getSnapshot().active, a)
  tabs.showMissing()
  tabs.open('s1', '/c.md')
  assert.equal(tabs.getSnapshot().blank, undefined)
  assert.equal(tabs.getSnapshot().active, tabKey('s1', '/c.md'))
})

test('非文本：清掉当前标签，编辑区走提示空状态', () => {
  const tabs = new WorkbenchTabs()
  tabs.setSession('s1')
  tabs.open('s1', '/a.md')
  tabs.setError('old')
  tabs.showNotText()
  const snap = tabs.getSnapshot()
  assert.equal(snap.blank, 'not-text')
  assert.equal(snap.active, undefined)
  assert.equal(snap.error, undefined)
  assert.deepEqual(snap.tabs.map(t => t.path), ['/a.md'])
})

test('编辑区占位：缺失 / 非文本优先于待选择，有当前文件则不占位', () => {
  assert.equal(editorPlaceholder(undefined, 'missing'), 'missing')
  assert.equal(editorPlaceholder('/a.md', 'missing'), 'missing')
  assert.equal(editorPlaceholder(undefined, 'not-text'), 'not-text')
  assert.equal(editorPlaceholder(undefined, undefined), 'idle')
  assert.equal(editorPlaceholder('/a.md', undefined), undefined)
})

test('视图没变不通知；别的会话的标签不受影响', () => {
  const tabs = new WorkbenchTabs()
  tabs.setSession('s1')
  const a = tabs.open('s1', '/a.md')
  let calls = 0
  tabs.subscribe(() => { calls++ })
  tabs.setView(a, 'edit')
  assert.equal(calls, 0)
  tabs.setView(a, 'preview')
  assert.equal(calls, 1)
  tabs.setSession('s2')
  tabs.setView(a, 'edit')
  tabs.setSession('s1')
  assert.equal(viewOf(tabs, a), 'preview')
})

test('再点当前标签或再打开当前文件也发出定位序号，文件树好再滚一次', () => {
  const tabs = new WorkbenchTabs()
  tabs.setSession('s1')
  const a = tabs.open('s1', '/a.md')
  const first = tabs.getSnapshot().locateAt
  tabs.activate(a)
  const second = tabs.getSnapshot().locateAt
  assert.ok(second > first)
  tabs.open('s1', '/a.md')
  assert.ok(tabs.getSnapshot().locateAt > second)
})

test('标签栏滚轮：纵向滚轮转成横向位移，触控板横向优先，行模式按行高换算', () => {
  assert.equal(tabWheelDelta({ deltaX: 0, deltaY: 100, deltaMode: 0 }), 100)
  assert.equal(tabWheelDelta({ deltaX: 0, deltaY: -80, deltaMode: 0 }), -80)
  assert.equal(tabWheelDelta({ deltaX: 60, deltaY: 10, deltaMode: 0 }), 60)
  assert.equal(tabWheelDelta({ deltaX: 0, deltaY: 3, deltaMode: 1 }), 48)
  assert.equal(tabWheelDelta({ deltaX: 0, deltaY: 0, deltaMode: 0 }), 0)
})

test('当前标签滚入可视区：已在可视区内不动，超出左/右边界时贴边滚入', () => {
  assert.equal(visibleTabScrollLeft(50, 400, 100, 120), 50)
  assert.equal(visibleTabScrollLeft(50, 400, 20, 120), 20)
  assert.equal(visibleTabScrollLeft(50, 400, 380, 120), 100)
})

test('最多打开 4 个标签页，第 5 个新文件替换第 4 个标签页并成为当前', () => {
  assert.equal(MAX_OPEN_TABS, 4)
  const tabs = new WorkbenchTabs()
  tabs.setSession('s1')
  tabs.open('s1', '/1.md')
  tabs.open('s1', '/2.md')
  tabs.open('s1', '/3.md')
  tabs.open('s1', '/4.md')
  assert.deepEqual(tabs.getSnapshot().tabs.map(t => t.path), ['/1.md', '/2.md', '/3.md', '/4.md'])
  tabs.open('s1', '/2.md')
  assert.deepEqual(tabs.getSnapshot().tabs.map(t => t.path), ['/1.md', '/2.md', '/3.md', '/4.md'])
  assert.equal(tabs.getSnapshot().active, '/2.md')
  tabs.open('s1', '/5.md')
  assert.deepEqual(tabs.getSnapshot().tabs.map(t => t.path), ['/1.md', '/2.md', '/3.md', '/5.md'])
  assert.equal(tabs.getSnapshot().active, '/5.md')
})


