import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { applyHostLayout, CREATOR_ATTR, WIDTH_VAR } from '../src/client/shell/host-dom.ts'
import { SHELL_STYLES } from '../src/client/shell/styles.ts'

function fakeDoc() {
  const attrs = new Map<string, string>()
  const vars = new Map<string, string>()
  const doc = {
    documentElement: {
      setAttribute: (name: string, value: string) => { attrs.set(name, value) },
      removeAttribute: (name: string) => { attrs.delete(name) },
      style: {
        setProperty: (name: string, value: string) => { vars.set(name, value) },
        removeProperty: (name: string) => { vars.delete(name); return '' },
      },
    },
  }
  return { doc, attrs, vars }
}

test('creator UI：标记 html、写宽度变量', () => {
  const { doc, attrs, vars } = fakeDoc()
  applyHostLayout(doc, 'creator', 800.4)
  assert.equal(attrs.get(CREATOR_ATTR), 'on')
  assert.equal(vars.get(WIDTH_VAR), '800px')
})

test('dsh UI：全部还原', () => {
  const { doc, attrs, vars } = fakeDoc()
  applyHostLayout(doc, 'creator', 800)
  applyHostLayout(doc, 'dsh', 800)
  assert.equal(attrs.has(CREATOR_ATTR), false)
  assert.equal(vars.has(WIDTH_VAR), false)
})

test('返回的还原函数撤掉本次写入', () => {
  const { doc, attrs, vars } = fakeDoc()
  const restore = applyHostLayout(doc, 'creator', 640)
  restore()
  assert.equal(attrs.has(CREATOR_ATTR), false)
  assert.equal(vars.has(WIDTH_VAR), false)
})

test('样式表打开工作台时不关 dsh 原右栏，对话区给工作台让位', () => {
  assert.doesNotMatch(SHELL_STYLES, /\[data-sidebar-right-panel\] \{ display: none/)
  assert.doesNotMatch(SHELL_STYLES, /minmax\(400px, 1fr\) var\(--cui-width\) !important/)
  assert.match(SHELL_STYLES, /\[style\*="1fr\) minmax\(0px"\]/)
  assert.match(SHELL_STYLES, /--cui-width: min\(var\(--creator-ui-width\), calc\(100vw - var\(--dsh-windows-sidebar-width, 280px\) - 400px\)\)/)
  assert.match(SHELL_STYLES, /\[data-rightbar-col\] \{ anchor-name: --dsh-rightbar; \}/)
  assert.match(SHELL_STYLES, /position-anchor: --dsh-rightbar/)
  assert.match(SHELL_STYLES, /right: anchor\(left\)/)
  assert.match(SHELL_STYLES, /:has\(\+ \[data-rightbar-col\]\) \{ padding-right: var\(--cui-width, var\(--creator-ui-width\)\);/)
  assert.match(SHELL_STYLES, /\.cui-workbench \{\n  position: absolute;/)
})

test('工作台左缘、文件树左缘用 dsh 同款细线隔开，两栏紧贴不留 6px 空白列；原右栏收起时不贴窗口边画缝', () => {
  const workbench = readFileSync(new URL('../src/client/shell/Workbench.tsx', import.meta.url), 'utf8')
  assert.match(SHELL_STYLES, /html\[data-creator-ui="on"\] \.cui-workbench \{ border-left: 0\.5px solid var\(--dsw-alias-border-l3\); border-right: 0\.5px solid var\(--dsw-alias-border-l3\); \}/)
  assert.match(SHELL_STYLES, /html\[data-creator-ui="on"\] \[data-rightbar-collapsed\] \.cui-workbench \{ border-right: none; \}/)
  assert.match(SHELL_STYLES, /grid-template-columns: minmax\(0, var\(--cui-left\)\) minmax\(0, var\(--cui-right\)\);/)
  assert.doesNotMatch(SHELL_STYLES, /minmax\(0, var\(--cui-left\)\) 6px/)
  assert.match(SHELL_STYLES, /\.cui-explorer \{ background: var\(--dsw-alias-bg-layer-1\); border-left: 0\.5px solid var\(--dsw-alias-border-l3\); \}/)
  assert.match(SHELL_STYLES, /\.cui-divider \{ position: absolute; left: calc\(var\(--cui-split, 73\.7%\) - 3px\); top: 0; bottom: 0; width: 6px; cursor: col-resize; z-index: 1; background: transparent; \}/)
  assert.match(workbench, /--cui-split/)
})

test('没打开文件时「待选择文件」用次要文字色', () => {
  assert.match(SHELL_STYLES, /\.cui-editor-empty \{[^}]*color: var\(--dsw-alias-label-secondary\);/)
})

test('文件不存在空状态有图标位', () => {
  assert.match(SHELL_STYLES, /\.cui-editor-empty \{[^}]*flex-direction: column;/)
  assert.match(SHELL_STYLES, /\.cui-editor-empty-icon \{/)
  const editor = readFileSync(new URL('../src/client/editor/WorkbenchEditor.tsx', import.meta.url), 'utf8')
  assert.match(editor, /editor\.missing/)
  assert.match(editor, /cui-editor-empty-icon/)
  assert.match(editor, /MediaPane/)
  assert.match(SHELL_STYLES, /\.cui-media-pane \{/)
})

test('当前行用底色标出、不画 Monaco 默认灰框', () => {
  assert.match(SHELL_STYLES, /\.cui-editor-host \.monaco-editor \.view-overlays \.current-line,\n\.cui-editor-host \.monaco-editor \.margin-view-overlays \.current-line \{\n  border: none;\n  background-color: var\(--dsw-alias-interactive-bg-hover\);\n\}/)
})

test('入口按钮跟会话头控件同一套紧凑样式', () => {
  assert.match(SHELL_STYLES, /\.cui-header-toggle \{/)
  assert.match(SHELL_STYLES, /width: 28px/)
  assert.match(SHELL_STYLES, /margin: 0 -16px 0 8px/)
  assert.match(SHELL_STYLES, /\[data-conversation-header-corner\]:has\(\+ \.cui-header-toggle\) \{ margin-right: 0; \}/)
  assert.match(SHELL_STYLES, /\.cui-header-toggle-icon \{ width: 15px; height: 15px; \}/)
  assert.match(SHELL_STYLES, /-webkit-app-region: no-drag/)
})

test('ToggleIcon 渲染双栏工作台 + 提示符 SVG，portal 到原生右栏按钮右侧且不占用 header.corner', () => {
  const modeBar = readFileSync(new URL('../src/client/shell/ModeBar.tsx', import.meta.url), 'utf8')
  assert.doesNotMatch(modeBar, /IconEditOutlineRegular/)
  assert.match(modeBar, /createPortal/)
  assert.match(modeBar, /data-conversation-header-corner/)
  assert.match(modeBar, /parentElement/)
  assert.match(modeBar, /querySelector\(CORNER\)/)
  assert.doesNotMatch(modeBar, /closest\(/)
  assert.doesNotMatch(modeBar, /header\.corner/)
  assert.match(modeBar, /M11\.5 1\.5V14\.5/)
  assert.match(modeBar, /M4\.2 5\.8L6\.6 8L4\.2 10\.2/)
  assert.match(modeBar, /M7\.2 10\.5H9\.4/)
  assert.doesNotMatch(modeBar, /cui-header-toggle-pane/)
  assert.doesNotMatch(SHELL_STYLES, /cui-header-toggle-pane/)
  assert.doesNotMatch(SHELL_STYLES, /\.cui-header-toggle\[data-active="true"\]/)
  assert.match(SHELL_STYLES, /\.cui-header-toggle-mount \{ display: contents; \}/)
})

test('入口按钮挂在对话输入层，新对话卸会话头时还能打开工作台', () => {
  const index = readFileSync(new URL('../src/client/index.tsx', import.meta.url), 'utf8')
  assert.match(index, /id: 'creator-ui-mode-toggle'/)
  assert.doesNotMatch(index, /conversation\.session\.header\.utilities/)
  const toggleInject = index.slice(index.indexOf("id: 'creator-ui-mode-toggle'") - 200, index.indexOf("id: 'creator-ui-mode-toggle'"))
  assert.match(toggleInject, /conversation\.input\.overlay/)
})

test('没有当前会话时工作台和入口都不渲染，让位按 dsh UI', () => {
  const workbench = readFileSync(new URL('../src/client/shell/Workbench.tsx', import.meta.url), 'utf8')
  assert.match(workbench, /creatorActive\(layout\.mode, sessionId\)/)
  assert.match(workbench, /applyHostLayout\(document, active \? 'creator' : 'dsh', width\)/)
  assert.match(workbench, /if \(!active\) return null/)
})

test('工作台打开时左缘再放一颗开关，新会话把头藏了也能关', () => {
  const workbench = readFileSync(new URL('../src/client/shell/Workbench.tsx', import.meta.url), 'utf8')
  const modeBar = readFileSync(new URL('../src/client/shell/ModeBar.tsx', import.meta.url), 'utf8')
  assert.match(modeBar, /export function ModeToggle/)
  assert.match(workbench, /cui-panel-toggle/)
  assert.match(workbench, /ModeToggle/)
  assert.match(SHELL_STYLES, /\.cui-panel-toggle \{/)
  assert.match(SHELL_STYLES, /translateX\(-100%\)/)
  assert.match(SHELL_STYLES, /\.cui-panel-toggle \{[^}]*top: 10px;[^}]*height: 30px;/)
  assert.match(SHELL_STYLES, /\.cui-panel-toggle \.cui-header-toggle \{ margin: 0 8px 0 0; \}/)
  assert.match(SHELL_STYLES, /html\[data-creator-ui="on"\] \[data-conversation-header-corner\] \{ margin-right: 8px; \}/)
  assert.match(SHELL_STYLES, /html\[data-creator-ui="on"\] \.cui-header-toggle:not\(\.cui-header-toggle-float\) \{ display: none; \}/)
})

test('工作台顶栏与会话头齐平：51px 高、与对话标题同底色、底边 0.5px 细线；标签无竖线无底色无下划线，不加粗仅靠字色区分当前项', () => {
  assert.match(SHELL_STYLES, /\.cui-workbench \{\n  position: absolute;\n  top: env\(titlebar-area-height, 0px\);/)
  assert.match(SHELL_STYLES, /--cui-chrome: 51px;/)
  assert.match(SHELL_STYLES, /\.cui-chrome, \.cui-explorer-head \{[^}]*height: var\(--cui-chrome\);[^}]*background: var\(--dsw-alias-bg-base\);[^}]*border-bottom: 0\.5px solid var\(--dsw-alias-border-l3\);/)
  assert.doesNotMatch(SHELL_STYLES, /\.cui-tab \{[^}]*border-right:/)
  assert.match(SHELL_STYLES, /\.cui-tab \{[^}]*color: var\(--dsw-alias-label-tertiary\);/)
  assert.match(SHELL_STYLES, /\.cui-tab\[data-active="true"\] \{[^}]*color: var\(--dsw-alias-label-primary\);[^}]*background: transparent;/)
  assert.doesNotMatch(SHELL_STYLES, /\.cui-tab\[data-active="true"\] \{[^}]*font-weight:/)
  assert.doesNotMatch(SHELL_STYLES, /\.cui-tab\[data-active="true"\]::after/)
  assert.match(SHELL_STYLES, /\.cui-tab-close \{[^}]*opacity: 0;[^}]*pointer-events: none;/)
  assert.match(SHELL_STYLES, /\.cui-tab\[data-active="true"\] \.cui-tab-close,[\s\S]*?opacity: 1;/)
  assert.match(SHELL_STYLES, /\.cui-tabs \{[^}]*overflow: auto hidden;[^}]*--dsh-scrollbar-thumb: transparent;/)
  assert.match(SHELL_STYLES, /\.cui-tabs:hover \{[^}]*--dsh-scrollbar-thumb: var\(--dsw-alias-scrollbar-bg-l2\);/)
  assert.doesNotMatch(SHELL_STYLES, /\.cui-tabs \{[^}]*scrollbar-width: none;/)
  assert.doesNotMatch(SHELL_STYLES, /\.cui-tabs::-webkit-scrollbar \{ display: none/)
  const editor = readFileSync(new URL('../src/client/editor/WorkbenchEditor.tsx', import.meta.url), 'utf8')
  assert.match(editor, /onWheel=/)
  assert.match(editor, /tabWheelDelta/)
  assert.match(editor, /visibleTabScrollLeft/)
})

test('插件图标 icon.svg 与顶栏 Creator UI 图标保持同一套双栏工作台 + 提示符造型', () => {
  const iconSvg = readFileSync(new URL('../icon.svg', import.meta.url), 'utf8')
  assert.match(iconSvg, /M11\.5 1\.5V14\.5/)
  assert.match(iconSvg, /M4\.2 5\.8L6\.6 8L4\.2 10\.2/)
  assert.match(iconSvg, /M7\.2 10\.5H9\.4/)
  assert.doesNotMatch(iconSvg, /fill-opacity/)
})

test('插件页简介换行：只给本插件的卡片、详情和组件行设 pre-line', () => {
  const css = readFileSync(new URL('../src/client/styles.ts', import.meta.url), 'utf8')
  assert.match(css, /\[data-plugin-detail="dsh-cursor-edit-ui"\] p/)
  assert.match(css, /\[data-plugin-detail="dsh-cursor-edit-ui"\] \[data-plugin-row\] span/)
  assert.match(css, /\[data-plugin-package="dsh-cursor-edit-ui"\] span\[id\]/)
  assert.match(css, /white-space: pre-line/)
})

