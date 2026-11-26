import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { en, zh } from '../src/client/locales.ts'

const preview = readFileSync(new URL('../src/client/editor/MarkdownPreview.tsx', import.meta.url), 'utf8')
const editor = readFileSync(new URL('../src/client/editor/WorkbenchEditor.tsx', import.meta.url), 'utf8')
const styles = readFileSync(new URL('../src/client/shell/styles.ts', import.meta.url), 'utf8')
const tree = readFileSync(new URL('../src/client/explorer/FileTree.tsx', import.meta.url), 'utf8')

test('预览排编辑器当前正文，不重读磁盘上的 md', () => {
  const props = preview.match(/export interface MarkdownPreviewProps \{[^}]+\}/)?.[0]
  assert.ok(props)
  assert.match(props, /readonly text: string/)
  assert.doesNotMatch(props, /\bread:/)
  assert.doesNotMatch(props, /refresh/)
  assert.doesNotMatch(preview, /read\(sessionId, path/)
  assert.match(editor, /text=\{model\?\.getValue\(\)/)
  assert.doesNotMatch(editor, /read=\{deps\.read\}/)
})

test('任意打开的文件都有相对路径；待审条与 Markdown 预览/编辑同在路径行右侧，且顺序为左预览右编辑', () => {
  assert.match(editor, /activeTab === undefined \? null/)
  assert.match(editor, /cui-md-path/)
  assert.match(editor, /relativeToRoot\(snap\.cwd, activeTab\.path\)/)
  assert.match(editor, /!markdown \? null/)
  assert.match(editor, /\(\['preview', 'edit'\] as const\)/)
  const pathAt = editor.indexOf('cui-md-path')
  const reviewAt = editor.indexOf('deps.review.Bar')
  const toggleAt = editor.indexOf('cui-md-toggle')
  assert.ok(pathAt > 0 && reviewAt > pathAt && toggleAt > reviewAt)
  assert.match(styles, /\.cui-md-toggle \{[^}]*margin-left: auto/)
})

test('标签行与文件树顶栏同高；路径与编辑/预览放在标签行下面一行且不画底线', () => {
  assert.match(editor, /<div className="cui-chrome">[\s\S]*?cui-tabs[\s\S]*?<\/div>\s*\{activeTab === undefined \? null : \(\s*<div className="cui-md-bar"/)
  assert.doesNotMatch(styles, /\.cui-md-bar \{[^}]*border-bottom:/)
  assert.match(styles, /\.cui-md-path \{[^}]*flex: 1 1 auto;/)
  assert.match(tree, /cui-explorer-head/)
  assert.match(tree, /cui-explorer-title/)
  assert.match(tree, /workspaceLabel\(root\)/)
  assert.match(tree, /cui-explorer-refresh/)
  assert.match(tree, /controller\.refresh\(\)/)
  assert.equal(zh['explorer.refresh'], '刷新')
  assert.equal(en['explorer.refresh'], 'Refresh')
  assert.match(styles, /--cui-chrome: 51px;/)
  assert.match(styles, /\.cui-chrome, \.cui-explorer-head \{[^}]*height: var\(--cui-chrome\)/)
  assert.match(styles, /\.cui-explorer-title \{[^}]*color: var\(--dsw-alias-label-primary\);/)
  assert.doesNotMatch(styles, /\.cui-explorer-title \{[^}]*font-weight:/)
  assert.match(styles, /\.cui-explorer-refresh \{[^}]*margin-left: auto;[^}]*opacity: 0;[^}]*pointer-events: none;/)
  assert.match(styles, /\.cui-explorer-head:hover \.cui-explorer-refresh,[\s\S]*?opacity: 1;[\s\S]*?pointer-events: auto;/)
  assert.match(styles, /\.cui-tabs \{[^}]*align-items: stretch;/)
  assert.match(styles, /\.cui-tab \{[^}]*height: 100%;/)
  assert.doesNotMatch(styles, /\.cui-tab \{[^}]*border-radius:/)
})

test('编辑/预览栏没有保存按钮，标签和文件树不打未保存圆点', () => {
  assert.equal('preview.stale' in zh, false)
  assert.equal('preview.stale' in en, false)
  assert.doesNotMatch(editor, /cui-md-save/)
  assert.doesNotMatch(editor, /CloseDialog/)
  assert.doesNotMatch(editor, /data-dirty/)
  assert.doesNotMatch(editor, /cui-tab-dot/)
  assert.doesNotMatch(tree, /cui-row-dot/)
  assert.doesNotMatch(styles, /cui-md-save/)
  assert.doesNotMatch(styles, /cui-md-stale/)
  assert.doesNotMatch(styles, /cui-tab-dot/)
  assert.doesNotMatch(styles, /cui-row-dot/)
})

test('预览样式使用明暗主题均生效的 Markdown 语义变量、代码块自动换行与 Monaco 语法着色', () => {
  assert.match(preview, /colorize\?:/)
  assert.match(preview, /code\[data-lang\]/)
  assert.match(preview, /formatColorizedHtml/)
  assert.match(editor, /colorize=/)
  assert.doesNotMatch(styles, /\.cui-md-toggle \{[^}]*background:/)
  assert.match(styles, /\.cui-md-mode \{[^}]*padding: 2px 8px;/)
  assert.doesNotMatch(styles, /\.cui-md-mode\[data-active="true"\] \{[^}]*font-weight:/)
  assert.match(styles, /\.cui-md-mode\[data-active="true"\] \{[^}]*--dsw-alias-interactive-bg-hover/)
  assert.doesNotMatch(styles, /\.cui-md-mode\[data-active="true"\] \{[^}]*box-shadow:/)
  assert.match(styles, /\.cui-md-body :not\(pre\) > code \{[^}]*--dsw-alias-markdown-inline-code/)
  assert.match(styles, /\.cui-md-body pre \{[^}]*--dsw-alias-markdown-code-block/)
  assert.match(styles, /\.cui-md-body pre \{[^}]*white-space: pre-wrap/)
  assert.match(styles, /\.cui-md-link \{[^}]*--dsw-alias-link/)
})

test('默认无衬线时 Markdown 编辑器用 Cursor 等宽，预览跟 dsh 正文、代码块仍等宽', () => {
  assert.match(editor, /fontFamilyForFile\(markdown, appearance\)/)
  assert.doesNotMatch(editor, /proseSerif/)
  assert.doesNotMatch(preview, /proseSerif|data-prose-serif/)
  assert.doesNotMatch(styles, /data-prose-serif|MARKDOWN_SERIF|MARKDOWN_EDITOR_FAMILY/)
  assert.match(styles, /\.cui-md-doc \{[^}]*--dsw-font-markdown-base/)
  assert.match(styles, /\.cui-md-fm-raw, \.cui-md-body code, \.cui-md-body pre \{[^}]*--ds-font-family-code/)
})
