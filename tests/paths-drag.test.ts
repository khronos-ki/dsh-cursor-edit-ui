import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  COMPOSER_DROP_SELECTOR, dragItemsFor, dropElement, isComposerElement, parsePathsDrag, PATHS_DRAG_TYPE,
  serializePathsDrag, shouldCopyOntoComposer,
} from '../src/client/explorer/paths-drag.ts'
import { installComposerPathDrop } from '../src/client/explorer/composer-drop.ts'

test('拖拽载荷带路径和类型，能原样读回', () => {
  const items = [
    { path: 'a.py', type: 'file' as const },
    { path: 'novel', type: 'directory' as const },
  ]
  assert.deepEqual(parsePathsDrag(serializePathsDrag(items)), items)
})

test('旧载荷只是路径数组时按文件读', () => {
  assert.deepEqual(parsePathsDrag(JSON.stringify(['a.py', 'b.md'])), [
    { path: 'a.py', type: 'file' },
    { path: 'b.md', type: 'file' },
  ])
})

test('坏数据读不成载荷', () => {
  assert.equal(parsePathsDrag(''), undefined)
  assert.equal(parsePathsDrag('{'), undefined)
  assert.equal(parsePathsDrag(JSON.stringify({ v: 1, items: [{ path: 1 }] })), undefined)
})

test('从树行取出拖走的项；other 当文件', () => {
  const types = new Map<'a' | 'd' | 'x', 'file' | 'directory' | 'other'>([
    ['a', 'file'],
    ['d', 'directory'],
    ['x', 'other'],
  ])
  assert.deepEqual(dragItemsFor(['a', 'd', 'x'], types), [
    { path: 'a', type: 'file' },
    { path: 'd', type: 'directory' },
    { path: 'x', type: 'file' },
  ])
})

test('只有拖到输入卡片、且是文件栏自己的载荷，才复制成引用', () => {
  assert.equal(shouldCopyOntoComposer({ types: [PATHS_DRAG_TYPE], overComposer: true }), true)
  assert.equal(shouldCopyOntoComposer({ types: [PATHS_DRAG_TYPE], overComposer: false }), false)
  assert.equal(shouldCopyOntoComposer({ types: ['Files'], overComposer: true }), false)
  assert.equal(shouldCopyOntoComposer({ types: ['Files', PATHS_DRAG_TYPE], overComposer: true }), true)
})

test('输入卡片选择器覆盖 card 和 input；closest 命中才算', () => {
  assert.match(COMPOSER_DROP_SELECTOR, /data-composer-card/)
  assert.match(COMPOSER_DROP_SELECTOR, /data-composer-input/)
  assert.equal(isComposerElement({ closest: sel => sel === COMPOSER_DROP_SELECTOR ? {} : null }), true)
  assert.equal(isComposerElement({ closest: () => null }), false)
  assert.equal(isComposerElement(null), false)
})

test('落点是文本节点时看 parentElement', () => {
  const composer = { closest: (sel: string) => sel === COMPOSER_DROP_SELECTOR ? {} : null }
  const text = { parentElement: composer }
  assert.equal(isComposerElement(dropElement(text)), true)
  assert.equal(dropElement(null), null)
})
