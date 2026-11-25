import assert from 'node:assert/strict'
import { test } from 'node:test'
import { restoreBaseline } from '../src/client/review/baseline.ts'

// 以下 hunk 都是 dsh 所用 jsdiff 9.0.0 `structuredPatch(..., { context: 3 })` 的真实输出。

test('改一行、末尾加一行：反向套用还原轮次开始时的内容', () => {
  const end = '1\n2\n3\n4\n5\n6\n7\nX\n9\n10\n11\n'
  const hunks = [{ oldStart: 5, oldLines: 6, newStart: 5, newLines: 7, lines: [' 5', ' 6', ' 7', '-8', '+X', ' 9', ' 10', '+11'] }]
  assert.deepEqual(restoreBaseline(end, hunks), ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', ''])
})

test('新建的文件基线为空', () => {
  assert.deepEqual(restoreBaseline('a\nb\n', [{ oldStart: 1, oldLines: 0, newStart: 1, newLines: 2, lines: ['+a', '+b'] }]), [''])
})

test('多段 hunk 从后往前套用，行号互不干扰', () => {
  const end = 'A\n2\n3\n4\n5\n6\n7\n8\n9\n10\n11\nL\n'
  const hunks = [
    { oldStart: 1, oldLines: 4, newStart: 1, newLines: 4, lines: ['-1', '+A', ' 2', ' 3', ' 4'] },
    { oldStart: 9, oldLines: 4, newStart: 9, newLines: 4, lines: [' 9', ' 10', ' 11', '-12', '+L'] },
  ]
  assert.deepEqual(restoreBaseline(end, hunks), ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', ''])
})

test('整文件替换（coarse）同样适用', () => {
  const hunks = [{ oldStart: 1, oldLines: 2, newStart: 1, newLines: 1, lines: ['-a', '-b', '+c'] }]
  assert.deepEqual(restoreBaseline('c\n', hunks), ['a', 'b', ''])
})

test('CRLF 文件：比较与还原都忽略 \\r', () => {
  const hunks = [{ oldStart: 1, oldLines: 2, newStart: 1, newLines: 2, lines: [' a', '-b', '+B'] }]
  assert.deepEqual(restoreBaseline('a\r\nB\r\n', hunks), ['a', 'b', ''])
})

test('没有末尾换行的文件，还原后也没有', () => {
  const hunks = [{ oldStart: 1, oldLines: 1, newStart: 1, newLines: 1, lines: ['-a', '+b'] }]
  assert.deepEqual(restoreBaseline('b', hunks), ['a'])
})

test('轮末之后文件又被改过、对不上 hunk 时放弃', () => {
  const hunks = [{ oldStart: 1, oldLines: 1, newStart: 1, newLines: 1, lines: ['-a', '+b'] }]
  assert.equal(restoreBaseline('c\n', hunks), undefined)
})
