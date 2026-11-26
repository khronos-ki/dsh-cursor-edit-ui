import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createOpenFile, sameOpenPath } from '../src/client/shell/open-file.ts'
import { WorkbenchTabs } from '../src/client/shell/tabs.ts'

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
      dispose: (key: string) => { log.push(`dispose ${key}`) },
    },
    tabs: {
      open: (sessionId: string, path: string) => { log.push(`open ${sessionId} ${path}`); return '' },
      setError: (message: string | undefined) => { log.push(`error ${String(message)}`) },
      showMissing: () => { log.push('missing') },
      close: (key: string) => { log.push(`close ${key}`) },
      getSnapshot: () => ({ tabs: [] as { key: string; path: string }[] }),
    },
  }
  return { deps, log }
}

test('相对路径和绝对路径算同一个打开目标', () => {
  assert.equal(sameOpenPath('D:/book/scratch.md', 'scratch.md'), true)
  assert.equal(sameOpenPath('D:\\book\\scratch.md', 'scratch.md'), true)
  assert.equal(sameOpenPath('D:/book/chapter.md', 'ch.md'), false)
})

test('相对路径打开：读盘拿到绝对路径，用绝对路径建文档和标签', async () => {
  const { deps, log } = fakes(false)
  const key = await createOpenFile(deps)('s1', 'a.md')
  assert.deepEqual(log, ['ensure D:/book/a.md', 'apply D:/book/a.md hello', 'open s1 D:/book/a.md'])
  assert.equal(key, 'D:/book/a.md')
})

test('已有未保存修改时不覆盖，只切过去', async () => {
  const { deps, log } = fakes(true)
  await createOpenFile(deps)('s1', 'a.md')
  assert.deepEqual(log, ['ensure D:/book/a.md', 'open s1 D:/book/a.md'])
})

test('其它读失败报错，不开标签，也不清当前文件', async () => {
  const { deps, log } = fakes(false)
  deps.read = async (_sessionId, path) => path === 'locked.md'
    ? { ok: false as const, message: 'permission denied' }
    : { ok: true as const, text: 'hello', version: 'v1', absolutePath: `D:/book/${path}` }
  assert.equal(await createOpenFile(deps)('s1', 'locked.md'), undefined)
  assert.deepEqual(log, ['error permission denied'])
})

test('文件不存在：关掉该路径的标签，不显示上一个文件，进入缺失空状态', async () => {
  const tabs = new WorkbenchTabs()
  tabs.setSession('s1')
  tabs.open('s1', 'D:/book/kept.md')
  tabs.open('s1', 'D:/book/scratch.md')
  const disposed: string[] = []
  const open = createOpenFile({
    load: async () => ({}) as never,
    read: async () => ({ ok: false as const, code: 'not-found', message: "No entry at '/scratch.md'" }),
    documents: {
      ensure: () => ({ dirty: false }) as never,
      applyDiskText: () => {},
      dispose: (key) => { disposed.push(key) },
    },
    tabs,
  })
  assert.equal(await open('s1', 'scratch.md'), undefined)
  const snap = tabs.getSnapshot()
  assert.equal(snap.missing, true)
  assert.equal(snap.active, undefined)
  assert.equal(snap.error, undefined)
  assert.deepEqual(snap.tabs.map(t => t.path), ['D:/book/kept.md'])
  assert.deepEqual(disposed, ['D:/book/scratch.md'])
})
