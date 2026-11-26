import assert from 'node:assert/strict'
import { test } from 'node:test'
import { splitFromDrag, widthFromDrag } from '../src/client/shell/drag.ts'

test('工作台在右侧：左缘往左拖变宽', () => {
  assert.equal(widthFromDrag(700, 1000, 900), 800)
  assert.equal(widthFromDrag(700, 1000, 1100), 600)
})

test('分隔条位置换算成编辑器栏比例', () => {
  assert.equal(splitFromDrag(540, 720), 0.75)
  assert.equal(splitFromDrag(10, 720), 0.2)
  assert.equal(splitFromDrag(0, 0), 0.737)
})
