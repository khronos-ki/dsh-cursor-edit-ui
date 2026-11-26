import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const tree = readFileSync(new URL('../src/client/explorer/FileTree.tsx', import.meta.url), 'utf8')
const styles = readFileSync(new URL('../src/client/shell/styles.ts', import.meta.url), 'utf8')

test('切标签时在文件树里定位当前文件：展开祖先并滚入视野', () => {
  assert.match(tree, /controller\.locate\(activePath\)/)
  assert.match(tree, /scrollRowIntoScroller\(tree, el\)/)
  assert.match(tree, /querySelector\('\[data-current="true"\]'\)/)
  assert.doesNotMatch(tree, /scrollIntoView/)
})

test('树最末一项也能离开可视区底边', () => {
  assert.match(styles, /\.cui-tree \{[^}]*padding: 4px 6px 48px/)
})

test('文件树行高收到 Cursor 资源管理器一档', () => {
  assert.match(styles, /\.cui-row \{[^}]*height: 22px/)
  assert.match(styles, /\.cui-row \{[^}]*padding: 3px 8px/)
})
