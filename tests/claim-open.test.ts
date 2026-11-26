import assert from 'node:assert/strict'
import { test } from 'node:test'
import { claimCreatorOpen } from '../src/client/shell/claim-open.ts'
import { parseFileAddress, retargetFileAddress } from '../src/client/shell/file-address.ts'
import { installOpenIntercept } from '../src/client/shell/open-intercept.ts'
import { isTextPath } from '../src/client/shell/text-files.ts'

test('解析会话文件地址，段内编码还原', () => {
  const parsed = parseFileAddress('dsh-resource://file/session/s1/superpowers/ddo/scratch.md')
  assert.deepEqual(parsed, { scope: 'session', sessionId: 's1', path: 'superpowers/ddo/scratch.md' })
  assert.deepEqual(
    parseFileAddress('dsh-resource://file/session/s%201/a%20b.md'),
    { scope: 'session', sessionId: 's 1', path: 'a b.md' },
  )
})

test('解析 Windows 绝对路径和 UNC', () => {
  assert.deepEqual(
    parseFileAddress('dsh-resource://file/absolute/C:/book/a.md'),
    { scope: 'absolute', path: 'C:/book/a.md' },
  )
  assert.deepEqual(
    parseFileAddress('dsh-resource://file/absolute//server/share/a.md'),
    { scope: 'absolute', path: '//server/share/a.md' },
  )
})

test('不是 file 地址则无法解析', () => {
  assert.equal(parseFileAddress('dsh-resource://browser/https://example.com'), undefined)
  assert.equal(parseFileAddress('https://example.com'), undefined)
})

test('会话文件地址改写到新会话；绝对路径不动', () => {
  assert.equal(
    retargetFileAddress('dsh-resource://file/session/old/ch/01.md', 'blank'),
    'dsh-resource://file/session/blank/ch/01.md',
  )
  assert.equal(
    retargetFileAddress('dsh-resource://file/absolute/C:/book/a.md', 'blank'),
    'dsh-resource://file/absolute/C:/book/a.md',
  )
  assert.equal(retargetFileAddress('sidebar://guide', 'blank'), undefined)
})

test('文本后缀命中，图片不命中', () => {
  assert.equal(isTextPath('scratch.md'), true)
  assert.equal(isTextPath('C:/book/.gitignore'), true)
  assert.equal(isTextPath('pic.png'), false)
  assert.equal(isTextPath('deck.pptx'), false)
})

test('会话里的文本文件交给 creator UI', () => {
  assert.deepEqual(
    claimCreatorOpen('dsh-resource://file/session/s1/superpowers/ddo/scratch.md', 's1'),
    { sessionId: 's1', path: 'superpowers/ddo/scratch.md' },
  )
})

test('绝对路径用当前会话；没有当前会话则不截获', () => {
  assert.deepEqual(
    claimCreatorOpen('dsh-resource://file/absolute/C:/book/a.md', 's1'),
    { sessionId: 's1', path: 'C:/book/a.md' },
  )
  assert.equal(claimCreatorOpen('dsh-resource://file/absolute/C:/book/a.md', undefined), undefined)
})

test('图片、非文件地址不截获', () => {
  assert.equal(claimCreatorOpen('dsh-resource://file/session/s1/cover.png', 's1'), undefined)
  assert.equal(claimCreatorOpen('dsh-resource://browser/https://x', 's1'), undefined)
})

test('creator 模式截获 openResource：文本文件只进工作台，不调原方法', () => {
  const log: string[] = []
  const sidebar = {
    openResource(address: string, options?: { readonly kind?: string }) {
      log.push(`orig ${address} ${options?.kind ?? ''}`)
    },
  }
  const stop = installOpenIntercept(sidebar, address => claimCreatorOpen(address, 's1'), (sessionId, path) => {
    log.push(`open ${sessionId} ${path}`)
  })
  sidebar.openResource('dsh-resource://file/session/s1/scratch.md')
  sidebar.openResource('dsh-resource://file/session/s1/cover.png')
  sidebar.openResource('dsh-resource://file/session/s1/scratch.md', { kind: 'browser' })
  stop()
  sidebar.openResource('dsh-resource://file/session/s1/scratch.md')
  assert.deepEqual(log, [
    'open s1 scratch.md',
    'orig dsh-resource://file/session/s1/cover.png ',
    'orig dsh-resource://file/session/s1/scratch.md browser',
    'orig dsh-resource://file/session/s1/scratch.md ',
  ])
})

test('tab.actions 走 openResourceIn 时同样只进工作台', () => {
  const log: string[] = []
  const sidebar = {
    openResource() { log.push('orig-open') },
    openResourceIn(sessionId: string, address: string) { log.push(`orig-in ${sessionId} ${address}`) },
  }
  const stop = installOpenIntercept(sidebar, address => claimCreatorOpen(address, 's1'), (sessionId, path) => {
    log.push(`open ${sessionId} ${path}`)
  })
  sidebar.openResourceIn('s1', 'dsh-resource://file/session/s1/scratch.md')
  stop()
  sidebar.openResourceIn('s1', 'dsh-resource://file/session/s1/scratch.md')
  assert.deepEqual(log, [
    'open s1 scratch.md',
    'orig-in s1 dsh-resource://file/session/s1/scratch.md',
  ])
})
