import assert from 'node:assert/strict'
import { test } from 'node:test'
import { headerTemplate } from '../src/client/quote/codec.ts'
import { addToChat, isInputActions, QUOTE_SOURCE, spanAtEnd, type ChatInput, type InputActionsLike } from '../src/client/quote/insert.ts'
import { decodeQuoteRef, type QuoteRef } from '../src/client/quote/reference.ts'

const ref: QuoteRef = { session: 's1', path: 'E:\\book\\a.md', relative: 'a.md', start: 2, end: 3, text: '甲\n乙' }
const header = headerTemplate('zh')

function fakeInput(accept: boolean, log: string[]): ChatInput {
  return {
    insertReference: (insert, span) => {
      log.push(`ref ${insert.source} ${insert.label} ${insert.clipboardText} ${String(insert.appearance)} ${String(span.start)}-${String(span.end)}@${String(span.draftRev)}`)
      assert.deepEqual(decodeQuoteRef(insert.ref), ref)
      return accept
    },
    insertQuote: (text) => { log.push(`input-quote ${text}`); return accept },
    focus: () => { log.push('focus') },
    state: { getSnapshot: () => ({ draft: 'ab', draftRev: 4, occurrences: [] }) },
  }
}

function fakeActions(accept: boolean, log: string[]): InputActionsLike {
  return {
    captureInsertion: () => ({ start: 1, end: 1, draftRev: 7 }),
    insertQuote: (text, summary) => { log.push(`quote ${text} | ${summary?.label ?? ''}`); return accept },
    insertText: (text, span) => { log.push(`text ${JSON.stringify(text)} @${String(span.draftRev)}`); return accept },
  }
}

test('主路径：先聚焦再在光标处插引用标签，光标落在标签后面', () => {
  const log: string[] = []
  const outcome = addToChat(ref, { input: fakeInput(true, log), actions: fakeActions(true, log), referenceSource: true, header })
  assert.equal(outcome, 'reference')
  assert.deepEqual(log, ['focus', `ref ${QUOTE_SOURCE} a.md:2-3 a.md:2-3 file 1-1@7`])
})

test('输入框忙或锁定：不插、报 busy；已为插入聚焦过', () => {
  const log: string[] = []
  assert.equal(addToChat(ref, { input: fakeInput(false, log), actions: fakeActions(true, log), referenceSource: true, header }), 'busy')
  assert.deepEqual(log, ['focus', `ref ${QUOTE_SOURCE} a.md:2-3 a.md:2-3 file 1-1@7`])
})

test('没有光标快照时插在草稿末尾：标签在检测坐标里只占 1 个字符', () => {
  assert.deepEqual(spanAtEnd({ draft: 'x a.md:2-3 y', draftRev: 9, occurrences: [{ length: 8 }] }), { start: 5, end: 5, draftRev: 9 })
  const log: string[] = []
  assert.equal(addToChat(ref, { input: fakeInput(true, log), actions: undefined, referenceSource: true, header }), 'reference')
  assert.equal(log[0], 'focus')
  assert.match(log[1] ?? '', / 2-2@4$/u)
})

test('退路一：引用源没注册时插引用块，首行带来源与行号', () => {
  const log: string[] = []
  assert.equal(addToChat(ref, { input: fakeInput(true, log), actions: fakeActions(true, log), referenceSource: false, header }), 'quote')
  assert.deepEqual(log, ['quote 来自 `a.md` 第 2–3 行\n甲\n乙 | a.md:2-3'])
})

test('退路二：拿不到会话门面也没有引用块时插纯文本 Markdown 引用', () => {
  const log: string[] = []
  const actions = { ...fakeActions(true, log), insertQuote: undefined }
  assert.equal(addToChat(ref, { input: undefined, actions, referenceSource: false, header }), 'text')
  assert.deepEqual(log, ['text "\\n\\n来自 `a.md` 第 2–3 行\\n> 甲\\n> 乙\\n\\n" @7'])
})

test('插槽给的 inputActions 先验形状再用', () => {
  assert.equal(isInputActions(fakeActions(true, [])), true)
  assert.equal(isInputActions({ captureInsertion: () => 0 }), false)
  assert.equal(isInputActions(undefined), false)
})

test('什么都拿不到：unavailable', () => {
  assert.equal(addToChat(ref, { input: undefined, actions: undefined, referenceSource: true, header }), 'unavailable')
})
