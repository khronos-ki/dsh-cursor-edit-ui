import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseVscodeVars } from '../src/client/overlay-vars.ts'

test('从 Monaco 配色表文本里抽出 --vscode 变量', () => {
  const css = '.monaco-editor { --vscode-menu-background: #fffffe; --vscode-menu-foreground: #3b3b3b; }'
  const vars = parseVscodeVars(css)
  assert.equal(vars.get('--vscode-menu-background'), '#fffffe')
  assert.equal(vars.get('--vscode-menu-foreground'), '#3b3b3b')
})

test('忽略不是 --vscode 的声明', () => {
  const vars = parseVscodeVars('.x { color: red; --other: 1; --vscode-widget-border: #ccc }')
  assert.equal(vars.size, 1)
  assert.equal(vars.get('--vscode-widget-border'), '#ccc')
})
