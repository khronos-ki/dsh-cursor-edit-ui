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

test('读盘失败：不存在带 not-found，其它失败只带文案', async () => {
  const t = (key: string, params?: Record<string, string | number>) =>
    key === 'error.readFailed' ? `读取失败：${String(params?.message ?? '')}` : key
  const missing = await readText({
    readBytes: async () => ({ ok: false as const, error: { code: 'not-found', message: "No entry at '/a.md'" } }),
  } as never, t, 's1', 'a.md', new AbortController().signal)
  assert.deepEqual(missing, { ok: false, code: 'not-found', message: "读取失败：No entry at '/a.md'" })
  const other = await readText({
    readBytes: async () => ({ ok: false as const, error: { code: 'permission', message: 'denied' } }),
  } as never, t, 's1', 'a.md', new AbortController().signal)
  assert.deepEqual(other, { ok: false, message: '读取失败：denied' })
})
