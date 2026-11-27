import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isMissingRead, readText } from '../src/client/editor/source.ts'

test('dsh 的 No entry at、not-found、ENOENT 都算文件不存在', () => {
  assert.equal(isMissingRead('not-found', 'x'), true)
  assert.equal(isMissingRead('ENOENT', ''), true)
  assert.equal(isMissingRead(undefined, "No entry at '/superpowers/sdd/scratch.md'"), true)
  assert.equal(isMissingRead('permission', 'denied'), false)
  assert.equal(isMissingRead(undefined, 'permission denied'), false)
})

test('读盘失败：不存在带 not-found，其它失败只带统一文案、不含底层信息', async () => {
  const t = (key: string) => key === 'error.readFailed' ? '读取失败' : key
  const missing = await readText({
    readBytes: async () => ({ ok: false as const, error: { code: 'not-found', message: "No entry at '/a.md'" } }),
  } as never, t, 's1', 'a.md', new AbortController().signal)
  assert.deepEqual(missing, { ok: false, code: 'not-found', message: '读取失败' })
  const other = await readText({
    readBytes: async () => ({ ok: false as const, error: { code: 'permission', message: 'denied' } }),
  } as never, t, 's1', 'a.md', new AbortController().signal)
  assert.deepEqual(other, { ok: false, message: '读取失败' })
  const thrown = await readText({
    readBytes: async () => {
      throw new Error('"E:\\\\a.mp4" exceeds the 33554432 byte full-file cap')
    },
  } as never, t, 's1', 'a.md', new AbortController().signal)
  assert.deepEqual(thrown, { ok: false, message: '读取失败' })
})

test('不是 UTF-8 文本时带 not-text', async () => {
  const t = (key: string) => key
  const outcome = await readText({
    readBytes: async () => ({
      ok: true as const,
      value: { absolutePath: '/a.bin', version: 'v1', data: new Uint8Array([0xff, 0xfe, 0x00]) },
    }),
  } as never, t, 's1', 'a.bin', new AbortController().signal)
  assert.deepEqual(outcome, { ok: false, code: 'not-text', message: 'error.notText' })
})
