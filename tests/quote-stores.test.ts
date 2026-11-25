import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SessionInputs } from '../src/client/quote/inputs.ts'
import { QuoteNotice } from '../src/client/quote/notice.ts'
import { RevealChannel } from '../src/client/quote/reveal.ts'

test('会话输入动作按会话 id 存；只删自己那一份', () => {
  const inputs = new SessionInputs<string>()
  const off1 = inputs.set('s1', 'a')
  inputs.set('s2', 'b')
  assert.equal(inputs.get('s1'), 'a')
  const off1b = inputs.set('s1', 'c')
  off1()
  assert.equal(inputs.get('s1'), 'c')
  off1b()
  assert.equal(inputs.get('s1'), undefined)
  assert.equal(inputs.get('s2'), 'b')
})

test('打开后选中：按标签 key 取一次就清掉；每次请求都通知', () => {
  const reveal = new RevealChannel()
  let calls = 0
  reveal.subscribe(() => { calls += 1 })
  const range = { startLine: 1, startColumn: 1, endLine: 2, endColumn: 3 }
  reveal.request('k', range)
  assert.equal(calls, 1)
  assert.equal(reveal.take('other'), undefined)
  assert.deepEqual(reveal.take('k'), range)
  assert.equal(reveal.take('k'), undefined)
  reveal.request('k', range)
  assert.equal(reveal.getSnapshot(), 2)
})

test('提示：同一句再提示也换一个序号，便于重新计时', () => {
  const notice = new QuoteNotice()
  notice.show('忙')
  const first = notice.getSnapshot()
  notice.show('忙')
  assert.equal(notice.getSnapshot()?.text, '忙')
  assert.notEqual(notice.getSnapshot()?.seq, first?.seq)
  notice.clear(first?.seq ?? -1)
  assert.ok(notice.getSnapshot() !== undefined)
  notice.clear(notice.getSnapshot()?.seq ?? -1)
  assert.equal(notice.getSnapshot(), undefined)
})
