import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  buildEditorTheme,
  readPalette,
  schemeThemeId,
  toHexColor,
  tokenForeground,
} from '../src/client/editor/theme.ts'

const sample = {
  base: '#fdf6e3',
  layer2: '#eee8d5',
  layer3: '#eee8d5',
  border1: '#657b8347',
  border2: '#657b8347',
  selection: '#657b8338',
  hover: '#e5dec9',
  accent: '#657b83',
  primary: '#657b83',
  secondary: '#95a49f',
  link: '#268bd2',
  error: '#b85c57',
  warn: '#9a6700',
} as const

test('css 颜色规范成 Monaco 能吃的十六进制', () => {
  assert.equal(toHexColor('#FDF6E3'), '#fdf6e3')
  assert.equal(toHexColor('#eee'), '#eeeeee')
  assert.equal(toHexColor('rgb(101, 123, 131)'), '#657b83')
  assert.equal(toHexColor('rgba(101, 123, 131, 0.5)'), '#657b8380')
  assert.equal(toHexColor('rgb(101 123 131 / 0.25)'), '#657b8340')
  assert.equal(toHexColor('color(srgb 1 0 0.5)'), '#ff0080')
  assert.equal(toHexColor(''), undefined)
  assert.equal(toHexColor('var(--x)'), undefined)
})

test('token 前景去掉 #，主题 id 带插件前缀', () => {
  assert.equal(tokenForeground('#657B83'), '657b83')
  assert.equal(schemeThemeId('light'), 'dsh-cursor-edit-ui-light')
  assert.equal(schemeThemeId('dark'), 'dsh-cursor-edit-ui-dark')
})

test('读调色板时把变量值规范成 hex，解不出的键省略', () => {
  const palette = readPalette((variable) => {
    if (variable === '--dsw-alias-bg-base') return 'rgb(253, 246, 227)'
    if (variable === '--dsw-alias-label-primary') return '#657B83'
    if (variable === '--dsw-alias-link') return 'not-a-color'
    return undefined
  })
  assert.equal(palette.base, '#fdf6e3')
  assert.equal(palette.primary, '#657b83')
  assert.equal(palette.link, undefined)
})

test('编辑器底和行号栏同色，选区/当前行用 dsh 语义色', () => {
  const { colors, base } = buildEditorTheme('light', sample)
  assert.equal(base, 'vs')
  assert.equal(colors['editor.background'], sample.base)
  assert.equal(colors['editorGutter.background'], sample.base)
  assert.equal(colors['editor.foreground'], sample.primary)
  assert.equal(colors['editorLineNumber.foreground'], sample.secondary)
  assert.equal(colors['editor.lineHighlightBackground'], sample.hover)
  assert.equal(colors['editor.selectionBackground'], sample.selection)
  assert.equal(colors['editorCursor.foreground'], sample.accent)
  assert.equal(buildEditorTheme('dark', sample).base, 'vs-dark')
})

test('Markdown 与代码块语法色对齐 Cursor Solarized，覆盖 vs 默认绿注释与红字符串', () => {
  const { rules } = buildEditorTheme('light', sample)
  const byToken = new Map(rules.map(rule => [rule.token, rule]))
  assert.equal(byToken.get('')?.foreground, '657b83')
  assert.equal(byToken.get('delimiter')?.foreground, '657b83')
  assert.equal(byToken.get('comment')?.foreground, '93a1a1')
  assert.equal(byToken.get('comment')?.fontStyle, 'italic')
  assert.equal(byToken.get('comment.md')?.foreground, '93a1a1')
  assert.equal(byToken.get('comment.md')?.fontStyle, 'italic')
  assert.equal(byToken.get('string')?.foreground, '2aa198')
  assert.equal(byToken.get('number')?.foreground, 'd33682')
  assert.equal(byToken.get('variable')?.foreground, '268bd2')
  assert.equal(byToken.get('keyword')?.foreground, '859900')
  assert.equal(byToken.get('type')?.foreground, 'b58900')
  assert.equal(byToken.get('keyword.md')?.foreground, '268bd2')
  assert.equal(byToken.get('keyword.md')?.fontStyle, 'bold')
  assert.equal(byToken.get('keyword.table.header.md')?.foreground, '268bd2')
  assert.equal(byToken.get('keyword.table.header.md')?.fontStyle, 'bold')
  assert.equal(byToken.get('strong.md')?.foreground, 'd33682')
  assert.equal(byToken.get('strong.md')?.fontStyle, 'bold')
  assert.equal(byToken.get('emphasis.md')?.foreground, 'd33682')
  assert.equal(byToken.get('emphasis.md')?.fontStyle, 'italic')
  assert.equal(byToken.get('variable.md')?.foreground, '2aa198')
  assert.equal(byToken.get('variable.source.md')?.foreground, '2aa198')
  assert.equal(byToken.get('string.link.md')?.foreground, '268bd2')
  assert.equal(byToken.get('string.md')?.foreground, '95a49f')
  assert.equal(byToken.get('meta.separator.md')?.foreground, '95a49f')
})

test('缺色时不写进主题，避免 Monaco 抛 Illegal value', () => {
  const { colors, rules } = buildEditorTheme('light', { primary: '#657b83' })
  assert.equal(colors['editor.background'], undefined)
  assert.equal(colors['editor.foreground'], '#657b83')
  assert.equal(rules.some(rule => rule.token === 'string.link.md'), false)
  assert.equal(rules.find(rule => rule.token === '')?.foreground, '657b83')
})

test('工作台创建前先登记换算主题，不再直接用 vs / vs-dark', () => {
  const index = readFileSync(new URL('../src/client/index.tsx', import.meta.url), 'utf8')
  const editor = readFileSync(new URL('../src/client/editor/WorkbenchEditor.tsx', import.meta.url), 'utf8')
  const styles = readFileSync(new URL('../src/client/shell/styles.ts', import.meta.url), 'utf8')
  assert.match(index, /applyEditorTheme/)
  assert.doesNotMatch(index, /colorScheme === 'dark' \? 'vs-dark' : 'vs'/)
  assert.match(editor, /applyTheme\(/)
  assert.match(editor, /theme: deps\.applyTheme\(api\)/)
  assert.match(styles, /\.cui-editor-host \{[^}]*--dsw-alias-bg-base/)
})
