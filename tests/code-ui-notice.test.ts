import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CodeUiNotice, codeUiRegistered } from '../src/client/shell/code-ui-notice.ts'

test('认得 code UI 在 shell.overlay 里的注册：按 id 或注册者', () => {
  assert.equal(codeUiRegistered([{ options: { id: 'creator-ui-workbench' } }]), false)
  assert.equal(codeUiRegistered([{ options: { id: 'cdex-workbench' } }]), true)
  assert.equal(codeUiRegistered([{ options: { id: 'cdex-mode-tabs' } }]), true)
  assert.equal(codeUiRegistered([{ options: { id: 'other', registrant: 'dsh-code-ui' } }]), true)
  assert.equal(codeUiRegistered([]), false)
})

test('只在检查时读一次注册表，检测到才显示', () => {
  let present = false
  let probes = 0
  const notice = new CodeUiNotice(() => { probes++; return present })
  assert.equal(probes, 0)
  assert.equal(notice.getSnapshot(), false)
  notice.check()
  assert.equal(notice.getSnapshot(), false)
  present = true
  notice.check()
  assert.equal(notice.getSnapshot(), true)
  assert.equal(probes, 2)
})

test('code UI 停用后再检查，提示收起', () => {
  let present = true
  const notice = new CodeUiNotice(() => present)
  notice.check()
  present = false
  notice.check()
  assert.equal(notice.getSnapshot(), false)
})

test('关闭后本次会话不再显示，也不再读注册表', () => {
  let probes = 0
  const notice = new CodeUiNotice(() => { probes++; return true })
  let calls = 0
  notice.subscribe(() => { calls++ })
  notice.check()
  assert.equal(calls, 1)
  notice.dismiss()
  assert.equal(notice.getSnapshot(), false)
  assert.equal(calls, 2)
  notice.check()
  assert.equal(notice.getSnapshot(), false)
  assert.equal(probes, 1)
})

test('结果没变不通知', () => {
  const notice = new CodeUiNotice(() => true)
  let calls = 0
  notice.subscribe(() => { calls++ })
  notice.check()
  notice.check()
  assert.equal(calls, 1)
})
