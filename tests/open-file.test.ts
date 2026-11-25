import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createOpenFile } from '../src/client/shell/open-file.ts'

function fakes(dirty: boolean) {
  const log: string[] = []
  const deps = {
    load: async () => ({}) as never,
    read: async (_sessionId: string, path: string) => path === 'missing.md'
      ? { ok: false as const, message: 'not found' }
      : { ok: true as const, text: 'hello', version: 'v1', absolutePath: `D:/book/${path}` },
    documents: {
      ensure: (key: string) => { log.push(`ensure ${key}`); return { dirty } as never },
      applyDiskText: (key: string, _api: unknown, text: string) => { log.push(`apply ${key} ${text}`) },
    },
    tabs: {
      open: (sessionId: string, path: string) => { log.push(`open ${sessionId} ${path}`); return '' },
      setError: (message: string | undefined) => { log.push(`error ${String(message)}`) },
    },
  }
  return { deps, log }
}

test('相对路径打开：读盘拿到绝对路径，用绝对路径建文档和标签', async () => {
  const { deps, log } = fakes(false)
  const key = await createOpenFile(deps)('s1', 'a.md')
  assert.deepEqual(log, ['ensure s1\u0000D:/book/a.md', 'apply s1\u0000D:/book/a.md hello', 'open s1 D:/book/a.md'])
  assert.equal(key, 's1\u0000D:/book/a.md')
})

test('已有未保存修改时不覆盖，只切过去', async () => {
  const { deps, log } = fakes(true)
  await createOpenFile(deps)('s1', 'a.md')
  assert.deepEqual(log, ['ensure s1\u0000D:/book/a.md', 'open s1 D:/book/a.md'])
})

test('读失败报错，不开标签', async () => {
  const { deps, log } = fakes(false)
  assert.equal(await createOpenFile(deps)('s1', 'missing.md'), undefined)
  assert.deepEqual(log, ['error not found'])
})
