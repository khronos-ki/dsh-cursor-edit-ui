import assert from 'node:assert/strict'
import { test } from 'node:test'
import { headerTemplate, matchSentQuote, quoteHeader, serializeQuote } from '../src/client/quote/codec.ts'
import type { QuoteRef } from '../src/client/quote/reference.ts'

const ref: QuoteRef = {
  session: 's1',
  path: 'E:\\book\\ch\\01.md',
  relative: 'ch/01.md',
  start: 3,
  end: 5,
  text: '她推开门。\r\n\r\n门外是雪。',
}

test('首行写明来源与行号：中文与英文模板', () => {
  assert.equal(quoteHeader(headerTemplate('zh-CN'), 'ch/01.md', 3, 5), '来自 `ch/01.md` 第 3–5 行')
  assert.equal(quoteHeader(headerTemplate('en'), 'ch/01.md', 3, 5), 'From `ch/01.md` lines 3–5')
})

test('发送时展开为 Markdown 引用：首行来源，后接逐行引用的原文，前后空行隔开', () => {
  assert.equal(
    serializeQuote(ref, headerTemplate('zh')),
    '\n\n来自 `ch/01.md` 第 3–5 行\n> 她推开门。\n>\n> 门外是雪。\n\n',
  )
})

test('已发消息里认出展开的引用：从首行到引用块末尾', () => {
  const text = `看看这段${serializeQuote(ref, headerTemplate('zh'))}怎么改`
  const node = matchSentQuote(text, 0)
  assert.ok(node !== undefined)
  assert.equal(text.slice(node.start, node.end), '来自 `ch/01.md` 第 3–5 行\n> 她推开门。\n>\n> 门外是雪。')
  assert.deepEqual(node.data, { path: 'ch/01.md', start: 3, end: 5, text: '她推开门。\n\n门外是雪。' })
})

test('英文首行同样认得；from 之后才找', () => {
  const one = serializeQuote(ref, headerTemplate('en'))
  const text = `a${one}b${one}c`
  const first = matchSentQuote(text, 0)
  assert.ok(first !== undefined)
  const second = matchSentQuote(text, first.end)
  assert.ok(second !== undefined && second.start > first.end)
  assert.equal(matchSentQuote(text, second.end), undefined)
})

test('只有首行、没有引用块的不算；首行不在行首的不算', () => {
  assert.equal(matchSentQuote('来自 `a.md` 第 1–2 行\n普通文字', 0), undefined)
  assert.equal(matchSentQuote('说 来自 `a.md` 第 1–2 行\n> x', 0), undefined)
})
