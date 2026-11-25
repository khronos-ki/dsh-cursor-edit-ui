import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PROTOCOL, parseWriteRequest } from '../src/shared/protocol.ts'

const valid = { protocol: PROTOCOL, sessionId: 's1', path: '/work/ch1.md', text: '正文', baseVersion: 'v1' }

test('合法写盘请求原样通过', () => {
  assert.deepEqual(parseWriteRequest(valid), { ok: true, value: valid })
})

test('协议版本不一致时拒绝，提示刷新', () => {
  const result = parseWriteRequest({ ...valid, protocol: 2 })
  assert.equal(result.ok, false)
  assert.match(result.ok ? '' : result.message, /protocol/)
})

test('缺字段、类型不对、空会话或空路径都拒绝', () => {
  for (const broken of [
    null,
    'text',
    { ...valid, sessionId: '' },
    { ...valid, path: '' },
    { ...valid, text: 1 },
    { ...valid, baseVersion: undefined },
  ]) {
    assert.equal(parseWriteRequest(broken).ok, false, JSON.stringify(broken))
  }
})
