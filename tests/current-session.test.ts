import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CurrentSession } from '../src/client/shell/current-session.ts'

test('最近进入的会话为当前；离开后回到上一个', () => {
  const current = new CurrentSession()
  assert.equal(current.getSnapshot(), undefined)
  current.enter('a')
  current.enter('b')
  assert.equal(current.getSnapshot(), 'b')
  current.leave('b')
  assert.equal(current.getSnapshot(), 'a')
  current.leave('a')
  assert.equal(current.getSnapshot(), undefined)
})

test('新会话先挂载、旧会话后卸载，当前仍是新会话', () => {
  const current = new CurrentSession()
  current.enter('a')
  current.enter('b')
  current.leave('a')
  assert.equal(current.getSnapshot(), 'b')
})

test('只有当前会话变了才通知', () => {
  const current = new CurrentSession()
  let calls = 0
  current.subscribe(() => { calls += 1 })
  current.enter('a')
  current.enter('b')
  current.leave('a')
  current.leave('x')
  current.enter('b')
  assert.equal(calls, 2)
})
