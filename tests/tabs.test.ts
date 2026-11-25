import assert from 'node:assert/strict'
import { test } from 'node:test'
import { tabKey, WorkbenchTabs } from '../src/client/shell/tabs.ts'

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

test('打开别的会话的文件不混进当前会话', () => {
  const tabs = new WorkbenchTabs()
  tabs.setSession('s1')
  tabs.open('s2', '/x.md')
  assert.deepEqual(tabs.getSnapshot().tabs, [])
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
