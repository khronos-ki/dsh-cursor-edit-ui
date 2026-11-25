import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  clickSelection, contextSelection, EMPTY_SELECTION, opensOnClick, remapSelection, type ClickModifiers, type Selection,
} from '../src/client/explorer/selection.ts'

const ORDER = ['a', 'b', 'c', 'd', 'e', 'f']
const PLAIN: ClickModifiers = { toggle: false, range: false }
const CTRL: ClickModifiers = { toggle: true, range: false }
const SHIFT: ClickModifiers = { toggle: false, range: true }

const click = (sel: Selection, path: string, mods: ClickModifiers): Selection => clickSelection(sel, ORDER, path, mods)

test('单击只选这一项，锚点改到这一项；只有单击才打开', () => {
  const sel = click({ items: ['a', 'b'], anchor: 'a' }, 'c', PLAIN)
  assert.deepEqual(sel, { items: ['c'], anchor: 'c' })
  assert.equal(opensOnClick(PLAIN), true)
  assert.equal(opensOnClick(CTRL), false)
  assert.equal(opensOnClick(SHIFT), false)
})

test('Ctrl+单击加上或去掉这一项，锚点都改到这一项', () => {
  let sel = click(EMPTY_SELECTION, 'b', PLAIN)
  sel = click(sel, 'd', CTRL)
  assert.deepEqual(sel, { items: ['b', 'd'], anchor: 'd' })
  sel = click(sel, 'b', CTRL)
  assert.deepEqual(sel, { items: ['d'], anchor: 'b' })
})

test('Shift+单击从锚点到这一项全选，锚点不变；反方向也行', () => {
  let sel = click(EMPTY_SELECTION, 'c', PLAIN)
  sel = click(sel, 'e', SHIFT)
  assert.deepEqual(sel, { items: ['c', 'd', 'e'], anchor: 'c' })
  sel = click(sel, 'a', SHIFT)
  assert.deepEqual(sel, { items: ['a', 'b', 'c'], anchor: 'c' })
})

test('再 Shift+单击：仍从同一锚点起整段替换，不从上次终点扩、不取并集', () => {
  let sel = click(EMPTY_SELECTION, 'b', PLAIN)
  sel = click(sel, 'f', SHIFT)
  sel = click(sel, 'd', SHIFT)
  assert.deepEqual(sel, { items: ['b', 'c', 'd'], anchor: 'b' })
})

test('Ctrl+单击挪了锚点后，Shift 从新锚点起算，丢掉之前的零散选中', () => {
  let sel = click(EMPTY_SELECTION, 'a', PLAIN)
  sel = click(sel, 'f', CTRL)
  sel = click(sel, 'd', CTRL)
  sel = click(sel, 'b', SHIFT)
  assert.deepEqual(sel, { items: ['b', 'c', 'd'], anchor: 'd' })
})

test('没有锚点时 Shift+单击只选这一项，也不设锚点', () => {
  assert.deepEqual(click(EMPTY_SELECTION, 'c', SHIFT), { items: ['c'], anchor: undefined })
})

test('Ctrl+Shift 按 Shift 处理', () => {
  const sel = click({ items: ['a'], anchor: 'a' }, 'c', { toggle: true, range: true })
  assert.deepEqual(sel, { items: ['a', 'b', 'c'], anchor: 'a' })
})

test('右键：点在选中项上保持多选，点在别处只选它且锚点不动', () => {
  const sel: Selection = { items: ['a', 'b'], anchor: 'a' }
  assert.equal(contextSelection(sel, 'b'), sel)
  assert.deepEqual(contextSelection(sel, 'e'), { items: ['e'], anchor: 'a' })
})

test('改名后选择跟着换键，删掉的项丢弃', () => {
  const sel: Selection = { items: ['a', 'b'], anchor: 'b' }
  assert.deepEqual(remapSelection(sel, key => key === 'a' ? undefined : `${key}2`), { items: ['b2'], anchor: 'b2' })
})
