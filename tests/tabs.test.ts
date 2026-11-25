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
