import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  decodeQuoteRef, encodeQuoteRef, hashText, joinRoot, quoteLabel, quoteLines, relativeToRoot, type QuoteRef,
} from '../src/client/quote/reference.ts'

const sample: QuoteRef = {
  session: 's1',
  path: 'E:\\book\\ch\\01.md',
  relative: 'ch/01.md',
  start: 3,
  end: 5,
  text: '第一行\n第二行\n第三行',
}

test('引用 id 自包含：编码后再解码原样还原', () => {
  const id = encodeQuoteRef(sample)
  assert.deepEqual(decodeQuoteRef(id), sample)
  const raw = JSON.parse(id) as Record<string, unknown>
  assert.equal(raw.h, hashText(sample.text))
  assert.equal(raw.s, 's1')
  assert.equal(raw.p, 'E:\\book\\ch\\01.md')
})

test('解码拒绝坏数据：不是 JSON、缺字段、行号反了、哈希对不上', () => {
  assert.equal(decodeQuoteRef('not json'), undefined)
  assert.equal(decodeQuoteRef('{"v":1}'), undefined)
  const raw = JSON.parse(encodeQuoteRef(sample)) as Record<string, unknown>
  assert.equal(decodeQuoteRef(JSON.stringify({ ...raw, a: 6 })), undefined)
  assert.equal(decodeQuoteRef(JSON.stringify({ ...raw, t: '改过的' })), undefined)
  assert.equal(decodeQuoteRef(JSON.stringify({ ...raw, v: 2 })), undefined)
})

test('哈希稳定且区分内容', () => {
  assert.equal(hashText('abc'), hashText('abc'))
  assert.notEqual(hashText('abc'), hashText('abd'))
  assert.match(hashText(''), /^[0-9a-f]{8}$/u)
})

test('标签是「文件名:a-b」，单行也写成 a-a', () => {
  assert.equal(quoteLabel('ch/01.md', 3, 5), '01.md:3-5')
  assert.equal(quoteLabel('E:\\book\\序.txt', 7, 7), '序.txt:7-7')
})

test('选区行号：止于下一行行首时不算那一行', () => {
  assert.deepEqual(quoteLines({ startLineNumber: 3, startColumn: 1, endLineNumber: 6, endColumn: 1 }), { start: 3, end: 5 })
  assert.deepEqual(quoteLines({ startLineNumber: 3, startColumn: 2, endLineNumber: 3, endColumn: 9 }), { start: 3, end: 3 })
  assert.deepEqual(quoteLines({ startLineNumber: 3, startColumn: 4, endLineNumber: 4, endColumn: 2 }), { start: 3, end: 4 })
})

test('相对会话工作目录的路径：Windows 不分大小写、分隔符统一成 /', () => {
  assert.equal(relativeToRoot('E:\\Book', 'e:\\book\\ch\\01.md'), 'ch/01.md')
  assert.equal(relativeToRoot('/home/me/book/', '/home/me/book/a.md'), 'a.md')
  assert.equal(relativeToRoot('/home/me/book', '/home/me/bookish/a.md'), '/home/me/bookish/a.md')
  assert.equal(relativeToRoot(undefined, 'D:\\x\\a.md'), 'D:/x/a.md')
})

test('相对路径拼回绝对路径：沿用工作目录的分隔符，绝对路径原样', () => {
  assert.equal(joinRoot('E:\\book', 'ch/01.md'), 'E:\\book\\ch\\01.md')
  assert.equal(joinRoot('/home/me/book/', 'ch/01.md'), '/home/me/book/ch/01.md')
  assert.equal(joinRoot('E:\\book', 'D:/x/a.md'), 'D:/x/a.md')
  assert.equal(joinRoot(undefined, 'ch/01.md'), 'ch/01.md')
})
