import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SessionInherit } from '../src/client/shell/inherit-session.ts'
import { tabKey, WorkbenchTabs } from '../src/client/shell/tabs.ts'

function sidebarFake(init: { expanded: boolean; tabs?: readonly { kind: string; contentId: string }[] }) {
  const log: string[] = []
  let expanded = init.expanded
  return {
    log,
    setExpanded: (value: boolean) => { expanded = value },
    sidebar: {
      isExpanded: () => expanded,
      toggleExpanded: () => { expanded = !expanded; log.push(`expanded ${String(expanded)}`) },
      tabsIn: (sessionId: string) => sessionId === 'blank' ? [] : (init.tabs ?? []),
      openResourceIn: (sessionId: string, address: string) => { log.push(`open ${sessionId} ${address}`) },
    },
  }
}

function apply(inherit: SessionInherit, tabs: WorkbenchTabs, change: Parameters<SessionInherit['apply']>[0], extra: Omit<Parameters<SessionInherit['apply']>[2], 'openFile'> & { opened?: string[] }) {
  const opened = extra.opened ?? []
  inherit.apply({ cwd: '/proj', ...change }, tabs, {
    openFile: (sessionId, path) => { opened.push(`${sessionId} ${path}`) },
    creator: extra.creator,
    sidebar: extra.sidebar,
  })
  return opened
}

test('不同项目的新会话不继承另一项目打开的文件', () => {
  const inherit = new SessionInherit()
  const tabs = new WorkbenchTabs()
  const opened: string[] = []
  apply(inherit, tabs, { sessionId: 'book', blank: false, known: true, cwd: '/book' }, { creator: true, opened })
  tabs.open('book', '/book/a.md')
  apply(inherit, tabs, { sessionId: 'novel-blank', blank: true, known: true, cwd: '/novel' }, { creator: true, opened })
  assert.equal(tabs.getSnapshot().sessionId, 'novel-blank')
  assert.deepEqual(tabs.getSnapshot().tabs, [])
  assert.deepEqual(opened, [])
})

test('进入 blank 会话时，从上一非 blank 会话复制工作台标签并打开文件', () => {
  const inherit = new SessionInherit()
  const tabs = new WorkbenchTabs()
  const opened: string[] = []
  apply(inherit, tabs, { sessionId: 'old', blank: false, known: true }, { creator: true, opened })
  tabs.open('old', '/a.md')
  tabs.open('old', '/b.md')
  apply(inherit, tabs, { sessionId: 'blank', blank: true, known: true }, { creator: true, opened })
  assert.deepEqual(tabs.getSnapshot().tabs.map(t => t.path), ['/a.md', '/b.md'])
  assert.equal(tabs.getSnapshot().sessionId, 'blank')
  assert.equal(tabs.getSnapshot().tabs[0]?.sessionId, 'blank')
  assert.deepEqual(opened, [])
})

test('同一项目里切到已有会话，仍看到刚才打开的文件', () => {
  const inherit = new SessionInherit()
  const tabs = new WorkbenchTabs()
  apply(inherit, tabs, { sessionId: 'old', blank: false, known: true }, { creator: true })
  tabs.open('old', '/a.md')
  apply(inherit, tabs, { sessionId: 'other', blank: false, known: true }, { creator: true })
  assert.deepEqual(tabs.getSnapshot().tabs.map(t => t.path), ['/a.md'])
  assert.equal(tabs.getSnapshot().tabs[0]?.sessionId, 'other')
})

test('切到另一项目的已有会话不带过来；列表还没给出该会话时不当成非 blank 记住', () => {
  const inherit = new SessionInherit()
  const tabs = new WorkbenchTabs()
  apply(inherit, tabs, { sessionId: 'ghost', blank: false, known: false, cwd: '/ghost' }, { creator: true })
  tabs.open('ghost', '/ghost.md')
  apply(inherit, tabs, { sessionId: 'blank', blank: true, known: true, cwd: '/proj' }, { creator: true })
  assert.deepEqual(tabs.getSnapshot().tabs, [])
  apply(inherit, tabs, { sessionId: 'old', blank: false, known: true, cwd: '/book' }, { creator: true })
  tabs.open('old', '/book/a.md')
  apply(inherit, tabs, { sessionId: 'other', blank: false, known: true, cwd: '/novel' }, { creator: true })
  assert.deepEqual(tabs.getSnapshot().tabs, [])
  apply(inherit, tabs, { sessionId: 'old', blank: false, known: true, cwd: '/book' }, { creator: true })
  assert.deepEqual(tabs.getSnapshot().tabs.map(t => t.path), ['/book/a.md'])
})

test('creator UI：对齐上一会话原右栏开合，不把文件再丢进原右栏', () => {
  const inherit = new SessionInherit()
  const tabs = new WorkbenchTabs()
  const { sidebar, log, setExpanded } = sidebarFake({ expanded: false })
  apply(inherit, tabs, { sessionId: 'old', blank: false, known: true }, { creator: true, sidebar })
  tabs.open('old', '/a.md')
  setExpanded(true)
  apply(inherit, tabs, { sessionId: 'blank', blank: true, known: true }, { creator: true, sidebar })
  assert.deepEqual(log, ['expanded false'])
  assert.equal(log.some(line => line.startsWith('open ')), false)
})

test('dsh UI：原右栏打开上一会话的文件地址，并改写到新会话', () => {
  const inherit = new SessionInherit()
  const tabs = new WorkbenchTabs()
  const { sidebar, log } = sidebarFake({
    expanded: true,
    tabs: [
      { kind: 'guide', contentId: 'sidebar://guide' },
      { kind: 'document', contentId: 'dsh-resource://file/session/old/ch/01.md' },
      { kind: 'files', contentId: 'sidebar://files' },
    ],
  })
  apply(inherit, tabs, { sessionId: 'old', blank: false, known: true }, { creator: false, sidebar })
  apply(inherit, tabs, { sessionId: 'blank', blank: true, known: true }, { creator: false, sidebar })
  assert.deepEqual(log, ['open blank dsh-resource://file/session/blank/ch/01.md'])
})

test('blank 稍后才展开原右栏时，再对齐一次，不循环', async () => {
  const inherit = new SessionInherit()
  const tabs = new WorkbenchTabs()
  const { sidebar, log, setExpanded } = sidebarFake({ expanded: false })
  apply(inherit, tabs, { sessionId: 'old', blank: false, known: true }, { creator: true, sidebar })
  apply(inherit, tabs, { sessionId: 'blank', blank: true, known: true }, { creator: true, sidebar })
  assert.deepEqual(log, [])
  setExpanded(true)
  await new Promise<void>(resolve => { setTimeout(resolve, 0) })
  assert.deepEqual(log, ['expanded false'])
})

test('原右栏开合已经一致时不反复 toggle', () => {
  const inherit = new SessionInherit()
  const tabs = new WorkbenchTabs()
  const { sidebar, log } = sidebarFake({ expanded: true })
  apply(inherit, tabs, { sessionId: 'old', blank: false, known: true }, { creator: true, sidebar })
  apply(inherit, tabs, { sessionId: 'blank', blank: true, known: true }, { creator: true, sidebar })
  assert.deepEqual(log, [])
})

test('重新打开文件后，当前标签仍是上一会话的当前，不被后开的文件抢走', async () => {
  const inherit = new SessionInherit()
  const tabs = new WorkbenchTabs()
  apply(inherit, tabs, { sessionId: 'old', blank: false, known: true }, { creator: true })
  const first = tabs.open('old', '/a.md')
  tabs.open('old', '/b.md')
  tabs.activate(first)
  inherit.apply({ sessionId: 'blank', blank: true, known: true, cwd: '/proj' }, tabs, {
    openFile: (sessionId, path) => { tabs.open(sessionId, path) },
    creator: true,
  })
  await new Promise<void>(resolve => { setTimeout(resolve, 0) })
  assert.equal(tabs.getSnapshot().active, tabKey('blank', '/a.md'))
})

test('blank 已有工作台标签时不再复制，避免冲掉用户刚打开的文件', () => {
  const inherit = new SessionInherit()
  const tabs = new WorkbenchTabs()
  apply(inherit, tabs, { sessionId: 'old', blank: false, known: true }, { creator: true })
  tabs.open('old', '/a.md')
  apply(inherit, tabs, { sessionId: 'blank', blank: true, known: true }, { creator: true })
  assert.equal(tabs.getSnapshot().active, tabKey('blank', '/a.md'))
  const opened: string[] = []
  apply(inherit, tabs, { sessionId: 'old', blank: false, known: true }, { creator: true, opened })
  apply(inherit, tabs, { sessionId: 'blank', blank: true, known: true }, { creator: true, opened })
  assert.deepEqual(opened, [])
})
