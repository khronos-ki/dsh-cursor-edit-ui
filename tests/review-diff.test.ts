import assert from 'node:assert/strict'
import { test } from 'node:test'
import { diffBlocks, diffStats, sameLines, toLines } from '../src/client/review/line-diff.ts'

test('按 Monaco 口径切行：去掉 \\r，换行结尾多一个空行', () => {
  assert.deepEqual(toLines('a\r\nb\n'), ['a', 'b', ''])
  assert.deepEqual(toLines(''), [''])
  assert.ok(sameLines(toLines('x\ny'), ['x', 'y']))
  assert.ok(!sameLines(['x'], ['x', '']))
})

test('相同内容没有块', () => {
  assert.deepEqual(diffBlocks(['a', 'b'], ['a', 'b']), [])
})

test('改一行是一块：基线旧行 + 当前一行', () => {
  assert.deepEqual(diffBlocks(['a', 'b', 'c'], ['a', 'B', 'c']), [{ baseStart: 1, baseLines: ['b'], start: 1, count: 1 }])
})

test('只增、只删各成一块，位置都对', () => {
  assert.deepEqual(diffBlocks(['a', 'c'], ['a', 'b', 'c']), [{ baseStart: 1, baseLines: [], start: 1, count: 1 }])
  assert.deepEqual(diffBlocks(['a', 'b', 'c'], ['a', 'c']), [{ baseStart: 1, baseLines: ['b'], start: 1, count: 0 }])
})

test('不相邻的改动分成多块', () => {
  const base = ['1', '2', '3', '4', '5', '6', '7', '8', '']
  const now = ['1', '二', '3', '4', '5', '6', '7', '8', '9', '']
  assert.deepEqual(diffBlocks(base, now), [
    { baseStart: 1, baseLines: ['2'], start: 1, count: 1 },
    { baseStart: 8, baseLines: [], start: 8, count: 1 },
  ])
})

test('中间夹着相同行的增删被 Myers 对齐，不整段替换', () => {
  const blocks = diffBlocks(['a', 'x', 'b', 'y', 'c'], ['a', 'b', 'c', 'z'])
  assert.deepEqual(blocks, [
    { baseStart: 1, baseLines: ['x'], start: 1, count: 0 },
    { baseStart: 3, baseLines: ['y'], start: 2, count: 0 },
    { baseStart: 5, baseLines: [], start: 3, count: 1 },
  ])
})

test('随机内容：按块换回基线行能还原基线', () => {
  let seed = 7
  const next = (): number => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed }
  for (let round = 0; round < 200; round += 1) {
    const base = Array.from({ length: next() % 30 }, () => String(next() % 5))
    const now = Array.from({ length: next() % 30 }, () => String(next() % 5))
    let restored = [...now]
    for (const block of diffBlocks(base, now).reverse()) {
      restored = [...restored.slice(0, block.start), ...block.baseLines, ...restored.slice(block.start + block.count)]
    }
    assert.deepEqual(restored, base)
  }
})

test('从空到有、从有到空', () => {
  assert.deepEqual(diffBlocks([''], ['a', 'b', '']), [{ baseStart: 0, baseLines: [], start: 0, count: 2 }])
  assert.deepEqual(diffBlocks(['a', ''], ['']), [{ baseStart: 0, baseLines: ['a'], start: 0, count: 0 }])
})

test('统计增删行数：汇总所有块的 count 与 baseLines 长度', () => {
  const blocks = diffBlocks(['a', 'b', 'c', 'd'], ['a', 'B', 'B2', 'c'])
  assert.deepEqual(diffStats(blocks), { added: 2, deleted: 2 })
  assert.deepEqual(diffStats([]), { added: 0, deleted: 0 })
})
