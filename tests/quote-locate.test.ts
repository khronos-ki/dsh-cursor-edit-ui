import assert from 'node:assert/strict'
import { test } from 'node:test'
import { locateQuote } from '../src/client/quote/locate.ts'

const doc = ['标题', '', '她推开门。', '门外是雪。', '', '她推开门。', '门外是雪。'].join('\n')

test('原位置没变：选中原来那几行', () => {
  assert.deepEqual(locateQuote(doc, '她推开门。\n门外是雪。', 6), { startLine: 6, startColumn: 1, endLine: 7, endColumn: 6 })
})

test('多处相同：取离原起始行最近的一处', () => {
  assert.deepEqual(locateQuote(doc, '她推开门。\n门外是雪。', 2), { startLine: 3, startColumn: 1, endLine: 4, endColumn: 6 })
  assert.deepEqual(locateQuote(doc, '她推开门。\n门外是雪。', 5), { startLine: 6, startColumn: 1, endLine: 7, endColumn: 6 })
})

test('文件前面插了行：按原文就近找到挪动后的位置；行内片段带列号', () => {
  const moved = `新加一行\n新加两行\n${doc}`
  assert.deepEqual(locateQuote(moved, '门外', 4), { startLine: 6, startColumn: 1, endLine: 6, endColumn: 3 })
  assert.deepEqual(locateQuote('abc 推开 def', '推开', 1), { startLine: 1, startColumn: 5, endLine: 1, endColumn: 7 })
})

test('原文里的 CRLF 按 LF 比；找不到或全空白返回 undefined', () => {
  assert.deepEqual(locateQuote(doc, '她推开门。\r\n门外是雪。', 3), { startLine: 3, startColumn: 1, endLine: 4, endColumn: 6 })
  assert.equal(locateQuote(doc, '不存在的句子', 3), undefined)
  assert.equal(locateQuote(doc, '  \n ', 3), undefined)
})
