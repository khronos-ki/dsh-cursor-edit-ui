import assert from 'node:assert/strict'
import { test } from 'node:test'
import { absorbEdit, acceptBlock, rejectBlock } from '../src/client/review/blocks.ts'
import { diffBlocks } from '../src/client/review/line-diff.ts'

const base = ['a', 'b', 'c', 'd', 'e', 'f', 'g', '']
const now = ['a', 'B', 'c', 'd', 'e', 'g', 'h', '']

function blocksOf(baseLines: readonly string[], current: readonly string[]): number {
  return diffBlocks(baseLines, current).length
}

test('三处改动：改一行、删一行、加一行', () => {
  assert.equal(blocksOf(base, now), 3)
})

test('接受一块：只有这一块的标记消失，正文不变', () => {
  const [first] = diffBlocks(base, now)
  assert.ok(first !== undefined)
  const next = acceptBlock(base, now, first)
  assert.deepEqual(diffBlocks(next, now).map(block => block.start), [5, 6])
})

test('拒绝一块：这一块恢复成基线，其余块不受影响', () => {
  const blocks = diffBlocks(base, now)
  const deleted = blocks[1]
  assert.ok(deleted !== undefined)
  const restored = rejectBlock(now, deleted)
  assert.deepEqual(restored, ['a', 'B', 'c', 'd', 'e', 'f', 'g', 'h', ''])
  assert.deepEqual(diffBlocks(base, restored).map(block => block.baseLines), [['b'], []])
})

test('全部接受 = 基线换成现状；全部拒绝 = 现状换成基线', () => {
  let accepted: readonly string[] = base
  for (const block of diffBlocks(base, now).reverse()) accepted = acceptBlock(accepted, now, block)
  assert.deepEqual(accepted, now)
  let rejected: readonly string[] = now
  for (const block of diffBlocks(base, now).reverse()) rejected = rejectBlock(rejected, block)
  assert.deepEqual(rejected, base)
})

test('在块里改字：这一块视为已接受，其余块还在', () => {
  const edited = ['a', 'Bx', 'c', 'd', 'e', 'g', 'h', '']
  const next = absorbEdit(base, now, edited)
  assert.deepEqual(next, ['a', 'Bx', 'c', 'd', 'e', 'f', 'g', ''])
  assert.equal(blocksOf(next, edited), 2)
})

test('在块外改字：不新增改动，原有块不动', () => {
  const edited = ['a', 'B', 'c', 'D', 'e', 'g', 'h', '']
  const next = absorbEdit(base, now, edited)
  assert.deepEqual(diffBlocks(next, edited).map(block => block.start), [1, 5, 6])
  assert.deepEqual(next, ['a', 'b', 'c', 'D', 'e', 'f', 'g', ''])
})

test('在块外加行、删行：后面的块跟着挪，仍是原来的改动', () => {
  const inserted = ['新', ...now]
  const next = absorbEdit(base, now, inserted)
  assert.deepEqual(diffBlocks(next, inserted).map(block => block.start), [2, 6, 7])
  const removed = ['a', 'B', 'c', 'e', 'g', 'h', '']
  const after = absorbEdit(base, now, removed)
  assert.deepEqual(diffBlocks(after, removed).map(block => block.start), [1, 4, 5])
})

test('跨过只删行的缝才算碰到它；紧挨着改字不算', () => {
  // 'f' 被删，缝在当前第 5 行之前（'e' 与 'g' 之间）
  const nextToGap = ['a', 'B', 'c', 'd', 'e', 'G', 'h', '']
  assert.equal(blocksOf(absorbEdit(base, now, nextToGap), nextToGap), 3)
  const acrossGap = ['a', 'B', 'c', 'd', 'eg', 'h', '']
  const next = absorbEdit(base, now, acrossGap)
  assert.deepEqual(diffBlocks(next, acrossGap).map(block => block.start), [1, 5])
})

test('没改内容时基线不变', () => {
  assert.deepEqual(absorbEdit(base, now, [...now]), base)
})
