import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isOurUninstall, listenPagehide, waitUntilGone } from '../src/client/shell/habits.ts'

test('听到 pagehide 之后，结束函数报正在退出', () => {
  const target = new EventTarget()
  const ended = listenPagehide(target)
  assert.equal(ended(), false)
  const again = listenPagehide(target)
  target.dispatchEvent(new Event('pagehide'))
  assert.equal(again(), true)
})

test('只有本包的 remove started 算卸载；停用和别的包都不算', () => {
  const name = 'dsh-cursor-edit-ui'
  assert.equal(isOurUninstall({ phase: 'started', reason: 'remove', target: name }, name), true)
  assert.equal(isOurUninstall({ phase: 'started', reason: 'bundle', target: name }, name), false)
  assert.equal(isOurUninstall({ phase: 'settled', reason: 'remove', target: name }, name), false)
  assert.equal(isOurUninstall({ phase: 'started', reason: 'remove', target: 'other' }, name), false)
  assert.equal(isOurUninstall({ phase: 'started', reason: 'remove', target: null }, name), false)
})

test('轮询到不再安装才算卸完；一直装着是停用', async () => {
  const checks = [true, true, false]
  assert.equal(await waitUntilGone({
    stillInstalled: async () => checks.shift() ?? false,
    wait: async () => {},
    delayMs: 0,
    tries: 5,
  }), true)
  assert.equal(await waitUntilGone({
    stillInstalled: async () => true,
    wait: async () => {},
    delayMs: 0,
    tries: 3,
  }), false)
})

test('问还在不在时失败，当成已经卸掉', async () => {
  assert.equal(await waitUntilGone({
    stillInstalled: async () => { throw new Error('gone') },
    wait: async () => {},
    delayMs: 0,
    tries: 2,
  }), true)
})
