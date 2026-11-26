import assert from 'node:assert/strict'
import { test } from 'node:test'
import { tabMenuActions, type TabMenuDeps } from '../src/client/shell/tab-menu.ts'
import { WorkbenchTabs } from '../src/client/shell/tabs.ts'

const t = (key: string, params?: Record<string, string | number>): string =>
  params === undefined ? key : `${key}:${JSON.stringify(params)}`

function setup(cwd: string | undefined = 'E:\\book') {
  const tabs = new WorkbenchTabs()
  tabs.setSession('s1', cwd)
  const closed: string[][] = []
  const flushed: string[] = []
  const copied: string[] = []
  const revealed: [string, string][] = []
  const treeRevealed: string[] = []
  const deps: TabMenuDeps = {
    tabs,
    guard: {
      request: async (key) => { closed.push([key]) },
      requestMany: async (keys) => { closed.push([...keys]) },
    },
    autosave: {
      flush: async (key) => { flushed.push(key); return 'v2' },
    },
    clipboard: {
      writeText: async (text) => { copied.push(text) },
    },
    reveal: async (sessionId, path) => {
      revealed.push([sessionId, path])
      return { ok: true }
    },
    revealInTree: async (path) => {
      treeRevealed.push(path)
    },
    t,
  }
  return { tabs, deps, closed, flushed, copied, revealed, treeRevealed }
}

test('Markdown 标签：包含全部 10 项，编辑态显示打开预览，预览态显示返回编辑', () => {
  const { tabs, deps, flushed } = setup()
  const a = tabs.open('s1', 'E:\\book\\a.md')
  tabs.open('s1', 'E:\\book\\b.ts')
  const editActions = tabMenuActions(deps, { key: a })
  assert.deepEqual(editActions.map(item => [item.id, item.label, item.separatorBefore === true, item.disabled === true]), [
    ['close', 'tabs.close', false, false],
    ['close-others', 'tabs.closeOthers', false, false],
    ['close-left', 'tabs.closeLeft', false, true],
    ['close-right', 'tabs.closeRight', false, false],
    ['close-all', 'tabs.closeAll', false, false],
    ['copy-path', 'menu.copyPath', true, false],
    ['copy-relative', 'menu.copyRelative', false, false],
    ['toggle-preview', 'tabs.openPreview', true, false],
    ['reveal', 'menu.reveal', true, false],
    ['reveal-in-tree', 'tabs.revealInTree', false, false],
  ])
  editActions.find(item => item.id === 'toggle-preview')?.run?.()
  assert.deepEqual(flushed, [a])
  assert.equal(tabs.getSnapshot().active, a)
  assert.equal(tabs.getSnapshot().tabs[0]?.view, 'preview')

  const previewActions = tabMenuActions(deps, { key: a })
  const toggleBack = previewActions.find(item => item.id === 'toggle-preview')
  assert.equal(toggleBack?.label, 'tabs.openEdit')
  toggleBack?.run?.()
  assert.equal(tabs.getSnapshot().tabs[0]?.view, 'edit')
})

test('非 Markdown 标签：不显示预览切换项；最左禁用关闭左侧、最右禁用关闭右侧、单标签禁用关闭其他', () => {
  const { tabs, deps } = setup()
  const only = tabs.open('s1', 'E:\\book\\index.ts')
  const singleActions = tabMenuActions(deps, { key: only })
  assert.equal(singleActions.some(item => item.id === 'toggle-preview'), false)
  assert.equal(singleActions.find(item => item.id === 'close-others')?.disabled, true)
  assert.equal(singleActions.find(item => item.id === 'close-left')?.disabled, true)
  assert.equal(singleActions.find(item => item.id === 'close-right')?.disabled, true)

  const right = tabs.open('s1', 'E:\\book\\second.ts')
  const rightActions = tabMenuActions(deps, { key: right })
  assert.equal(rightActions.find(item => item.id === 'close-others')?.disabled, false)
  assert.equal(rightActions.find(item => item.id === 'close-left')?.disabled, false)
  assert.equal(rightActions.find(item => item.id === 'close-right')?.disabled, true)
})

test('关闭、关闭其他、关闭左侧、关闭右侧、全部关闭分别传入正确的标签列表', () => {
  const { tabs, deps, closed } = setup()
  const a = tabs.open('s1', 'E:\\book\\a.md')
  const b = tabs.open('s1', 'E:\\book\\b.md')
  const c = tabs.open('s1', 'E:\\book\\c.md')
  const actions = tabMenuActions(deps, { key: b })
  actions.find(item => item.id === 'close')?.run?.()
  actions.find(item => item.id === 'close-others')?.run?.()
  actions.find(item => item.id === 'close-left')?.run?.()
  actions.find(item => item.id === 'close-right')?.run?.()
  actions.find(item => item.id === 'close-all')?.run?.()
  assert.deepEqual(closed, [
    [b],
    [a, c],
    [a],
    [c],
    [a, b, c],
  ])
})

test('复制路径、复制相对路径、在资源管理器中显示、在文件栏中定位', async () => {
  const { tabs, deps, copied, revealed, treeRevealed } = setup('E:\\book')
  const a = tabs.open('s1', 'E:/book/vol/ch1.md')
  const actions = tabMenuActions(deps, { key: a })
  actions.find(item => item.id === 'copy-path')?.run?.()
  actions.find(item => item.id === 'copy-relative')?.run?.()
  actions.find(item => item.id === 'reveal')?.run?.()
  actions.find(item => item.id === 'reveal-in-tree')?.run?.()
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(copied, ['E:\\book\\vol\\ch1.md', 'vol\\ch1.md'])
  assert.deepEqual(revealed, [['s1', 'E:/book/vol/ch1.md']])
  assert.deepEqual(treeRevealed, ['E:/book/vol/ch1.md'])
})

test('工作目录外的标签禁用复制相对路径与在文件栏中定位；不存在的标签返回空菜单', () => {
  const { tabs, deps } = setup('E:\\book')
  const out = tabs.open('s1', 'D:\\elsewhere\\note.md')
  const actions = tabMenuActions(deps, { key: out })
  assert.equal(actions.find(item => item.id === 'copy-relative')?.disabled, true)
  assert.equal(actions.find(item => item.id === 'reveal-in-tree')?.disabled, true)
  assert.deepEqual(tabMenuActions(deps, { key: 'missing' }), [])
})
