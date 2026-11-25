import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  createPaneSizer,
  cssForHiddenGuides,
  DEFAULT_PANE_SIZES,
  EQUAL_PANE_SIZES,
  installPaneLayout,
  paneSizeGridTemplate,
  readDockPaneSizes,
  isToolKind,
  isWorkspaceFileAddress,
  leftoverGuideId,
  guidesToBlank,
  newGuideTab,
  pairFromDockPanes,
  paneSizesFromWidths,
  paneSizesNear,
  parsePaneSizes,
  planDocumentOpen,
  planFilesOpen,
  planPaneSizes,
  shouldResetPanes,
  toolTabPlacement,
} from '../src/client/panes.ts'

test('打开文件夹时分栏成功：工具进左栏，右栏留给编辑器', () => {
  const plan = planFilesOpen({ originPaneId: 'p1', splitPaneId: 'p2', dockPair: undefined })
  assert.deepEqual(plan, { pair: { editor: 'p2', files: 'p1' }, paneId: 'p1' })
})

test('已经两栏时工具落到左栏', () => {
  const plan = planFilesOpen({
    originPaneId: 'p1',
    splitPaneId: undefined,
    dockPair: { editor: 'right', files: 'left' },
  })
  assert.deepEqual(plan, { pair: { editor: 'right', files: 'left' }, paneId: 'left' })
})

test('无法分栏且没有现成两栏时不改写', () => {
  assert.equal(planFilesOpen({ originPaneId: 'p1', splitPaneId: undefined, dockPair: undefined }), undefined)
})

test('正文打开进右栏，不替换左栏工具页', () => {
  const next = planDocumentOpen({ editor: 'right', files: 'left' }, { paneId: 'left', replaceTab: 'tab-1' })
  assert.equal(next.paneId, 'right')
  assert.equal('replaceTab' in next, false)
})

test('浮窗打开不改写', () => {
  const next = planDocumentOpen({ editor: 'right', files: 'left' }, { destination: 'float', paneId: 'left' })
  assert.equal(next.destination, 'float')
  assert.equal(next.paneId, 'left')
})

test('只改写工作区文件地址', () => {
  assert.equal(isWorkspaceFileAddress('dsh-resource://file/session/s/%2Ftmp%2Fa.md'), true)
  assert.equal(isWorkspaceFileAddress('dsh-resource://browser/https://example.com'), false)
})

test('两栏按屏幕从左到右：左边是工具，右边是编辑器', () => {
  const pair = pairFromDockPanes([
    { id: 'right', column: 1, left: 800 },
    { id: 'left', column: 0, left: 200 },
  ])
  assert.deepEqual(pair, { editor: 'right', files: 'left' })
})

test('没有 column 标记时也按 left 取最左栏当工具栏', () => {
  const pair = pairFromDockPanes([
    { id: 'later', left: 640 },
    { id: 'first', left: 40 },
  ])
  assert.deepEqual(pair, { editor: 'later', files: 'first' })
})

test('开始页上的文件、终端、浏览器和更多里的项都算工具，开始页本身不算', () => {
  assert.equal(isToolKind('files'), true)
  assert.equal(isToolKind('terminal'), true)
  assert.equal(isToolKind('browser'), true)
  assert.equal(isToolKind('session-inspector-log'), true)
  assert.equal(isToolKind('guide'), false)
})

test('引导页点开时留下的 tab 就是要被顶掉的开始页', () => {
  assert.equal(leftoverGuideId({ replaceTab: 'guide-1' }), 'guide-1')
  assert.equal(leftoverGuideId({ paneId: 'p1' }), undefined)
})

test('只藏右栏种下的开始页，不藏正在点的那张', () => {
  assert.deepEqual(guidesToBlank('left-guide', 'right-seed'), ['right-seed'])
  assert.deepEqual(guidesToBlank('left-guide', undefined), [])
  assert.deepEqual(guidesToBlank(undefined, 'right-seed'), ['right-seed'])
})

test('分栏种下的新开始页是右栏要藏的那张', () => {
  assert.equal(newGuideTab(
    [{ id: 'g0', kind: 'guide' }],
    [{ id: 'g0', kind: 'guide' }, { id: 'g1', kind: 'guide' }, { id: 'other', kind: 'files' }],
  ), 'g1')
  assert.equal(newGuideTab([{ id: 'g0', kind: 'guide' }], [{ id: 'g0', kind: 'guide' }]), undefined)
})

test('工具页顶掉左栏原来的开始页', () => {
  const next = toolTabPlacement('p1', 'left-guide')
  assert.equal(next.paneId, 'p1')
  assert.equal(next.replaceTab, 'left-guide')
})

test('不知道开始页 id 时工具只进左栏', () => {
  const next = toolTabPlacement('p1', undefined)
  assert.equal(next.paneId, 'p1')
  assert.equal('replaceTab' in next, false)
})

test('藏开始页时芯片和四张入口一起藏', () => {
  const css = cssForHiddenGuides(['guide-1', 'tab.2'])
  assert.match(css, /\[data-dockkit-tab="guide-1"\]/)
  assert.match(css, /\[data-sidebar-right-tab="guide-1"\]/)
  assert.match(css, /\[data-dockkit-tab="tab\\.2"\]/)
})

test('安装分栏后点工作区文件仍走原打开，不先 split', () => {
  const opened: string[] = []
  let splits = 0
  const sidebar = {
    mounted: { getSnapshot: () => 's1', subscribe: () => () => {} },
    openTab(kind: string) { opened.push(kind) },
    openResource() {},
    split() { splits += 1; return 'p2' },
  }
  const dispose = installPaneLayout(sidebar as never)
  sidebar.openTab('files')
  assert.deepEqual(opened, ['files'])
  assert.equal(splits, 0)
  dispose()
})

test('只有换会话才忘掉分栏，分栏本身不清掉已藏的开始页', () => {
  assert.equal(shouldResetPanes('s1', 's1'), false)
  assert.equal(shouldResetPanes('s1', 's2'), true)
  assert.equal(shouldResetPanes('s1', undefined), true)
})

test('默认两栏不是均分：左边宽、右边窄', () => {
  assert.equal(DEFAULT_PANE_SIZES.left + DEFAULT_PANE_SIZES.right, 1)
  assert.ok(DEFAULT_PANE_SIZES.left > DEFAULT_PANE_SIZES.right)
  assert.ok(DEFAULT_PANE_SIZES.left <= 0.8)
  assert.ok(DEFAULT_PANE_SIZES.right >= 0.2)
})

test('坏缓存丢掉，好缓存夹到 20%～80%', () => {
  assert.equal(parsePaneSizes(undefined), undefined)
  assert.equal(parsePaneSizes('{'), undefined)
  assert.equal(parsePaneSizes({ left: 1, right: 0 }), undefined)
  assert.deepEqual(parsePaneSizes({ left: 0.9, right: 0.1 }), { left: 0.8, right: 0.2 })
  assert.deepEqual(parsePaneSizes({ left: 0.05, right: 0.95 }), { left: 0.2, right: 0.8 })
  assert.deepEqual(parsePaneSizes({ left: 0.6, right: 0.4 }), { left: 0.6, right: 0.4 })
})

test('按像素宽算出比例', () => {
  assert.deepEqual(paneSizesFromWidths(720, 280), { left: 0.72, right: 0.28 })
  assert.equal(paneSizesFromWidths(0, 100), undefined)
})

test('没有缓存时套默认，已经是默认则只记下', () => {
  assert.deepEqual(planPaneSizes(EQUAL_PANE_SIZES, undefined), { apply: DEFAULT_PANE_SIZES })
  assert.deepEqual(planPaneSizes({ left: 0.6, right: 0.4 }, undefined), { apply: DEFAULT_PANE_SIZES })
  assert.deepEqual(planPaneSizes(DEFAULT_PANE_SIZES, undefined), { cache: DEFAULT_PANE_SIZES })
})

test('读两栏宽度看的是 dock 栅格列，不是 flex cell', () => {
  const asked: string[] = []
  const root = {
    querySelectorAll(sel: string) {
      asked.push(sel)
      if (sel.includes('data-dockkit-cell')) return []
      return [
        { getBoundingClientRect: () => ({ width: 720 }), closest: () => null },
        { getBoundingClientRect: () => ({ width: 280 }), closest: () => null },
      ]
    },
  }
  assert.deepEqual(readDockPaneSizes(root as never), { left: 0.72, right: 0.28 })
  assert.ok(asked.some(sel => sel.includes('data-dockkit-column')))
  assert.equal(asked.some(sel => sel.includes('data-dockkit-cell')), false)
})

test('藏着的会话两栏不算', () => {
  const col = (width: number, hidden: boolean) => ({
    getBoundingClientRect: () => ({ width }),
    closest: (sel: string) => sel.includes('hidden') && hidden ? {} : null,
  })
  const root = {
    querySelectorAll() {
      return [col(500, true), col(500, true), col(720, false), col(280, false)]
    },
  }
  assert.deepEqual(readDockPaneSizes(root as never), { left: 0.72, right: 0.28 })
})

test('套比例写成 dockkit 栅格 fr', () => {
  assert.equal(paneSizeGridTemplate(DEFAULT_PANE_SIZES), 'minmax(0, 0.72fr) 0px minmax(0, 0.28fr)')
})

function stubbornDock(width: { left: number; right: number }) {
  const writes: string[] = []
  const split = {
    style: { set gridTemplateColumns(value: string) { writes.push(value) } },
    querySelector: () => null,
    closest: () => null,
  }
  const col = (w: number) => ({ getBoundingClientRect: () => ({ width: w }), closest: () => null })
  const root = {
    querySelectorAll(sel: string) {
      if (sel.includes('data-dockkit-split')) return [split]
      return [col(width.left), col(width.right)]
    },
  }
  return { root, writes, split }
}

test('布局不跟着变时也只套一次，不能反复改 style 把界面卡死', () => {
  const { root, writes } = stubbornDock({ left: 500, right: 500 })
  const sync = createPaneSizer({ root: root as never, store: { read: () => undefined, write() {} } })
  for (let i = 0; i < 20; i += 1) sync()
  assert.equal(writes.length, 1)
})

test('换了一组新的两栏才再套一次', () => {
  const first = stubbornDock({ left: 500, right: 500 })
  let current = first
  const root = { querySelectorAll: (sel: string) => current.root.querySelectorAll(sel) }
  const sync = createPaneSizer({ root: root as never, store: { read: () => undefined, write() {} } })
  sync()
  sync()
  current = stubbornDock({ left: 500, right: 500 })
  sync()
  sync()
  assert.equal(first.writes.length, 1)
  assert.equal(current.writes.length, 1)
})

test('有缓存就跟缓存，已经对上了不动', () => {
  const cached = { left: 0.65, right: 0.35 }
  assert.deepEqual(planPaneSizes(EQUAL_PANE_SIZES, cached), { apply: cached })
  assert.equal(planPaneSizes(cached, cached), undefined)
  assert.ok(paneSizesNear({ left: 0.651, right: 0.349 }, cached))
})
