import assert from 'node:assert/strict'
import { test } from 'node:test'
import { centeredScrollTop } from '../src/client/explorer/scroll-row.ts'

test('行已在可视区中间则不滚', () => {
  assert.equal(centeredScrollTop(100, 200, 160, 20), 100)
})

test('行在可视区外时滚到中间', () => {
  assert.equal(centeredScrollTop(0, 200, 800, 20), 710)
})

test('行只贴在可视区底边时也要滚到中间', () => {
  assert.equal(centeredScrollTop(0, 200, 188, 20), 98)
})
