import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CloseGuard } from '../src/client/shell/close-guard.ts'

interface FakeState { dirty: boolean; saving: boolean; message: string | undefined; conflict: { kind: 'stale' | 'external' } | undefined }

function fakes(initial: Partial<FakeState>, save: (doc: FakeState) => string | undefined = (doc) => { doc.dirty = false; return 'v2' }) {
  const log: string[] = []
  const state: FakeState = { dirty: true, saving: false, message: undefined, conflict: undefined, ...initial }
  const guard = new CloseGuard({
    save: async (key) => { log.push(`save ${key}`); return save(state) },
    documents: {
      state: () => state as never,
      dispose: (key) => { log.push(`dispose ${key}`) },
    },
    tabs: {
      close: (key) => { log.push(`close ${key}`) },
      activate: (key) => { log.push(`activate ${key}`) },
    },
  })
  return { guard, log, state }
}

test('没有未写出的字直接关闭，不问保存', async () => {
  const { guard, log } = fakes({ dirty: false })
  await guard.request('a')
  assert.deepEqual(log, ['close a', 'dispose a'])
})

test('有未写出的字：先写再关，不弹对话框', async () => {
  const { guard, log } = fakes({})
  await guard.request('a')
  assert.deepEqual(log, ['save a', 'close a', 'dispose a'])
})

test('写出失败：不关标签', async () => {
  const { guard, log } = fakes({}, (state) => { state.message = '磁盘满'; return undefined })
  await guard.request('a')
  assert.deepEqual(log, ['save a'])
})

test('写出遇到版本冲突：不关标签，切到该标签', async () => {
  const { guard, log } = fakes({}, (state) => { state.conflict = { kind: 'stale' }; return undefined })
  await guard.request('a')
  assert.deepEqual(log, ['save a', 'activate a'])
})

test('换会话后，进行中的写出不再关标签', async () => {
  let finish: ((value: string | undefined) => void) | undefined
  const { guard, log } = fakes({}, () => new Promise(resolve => { finish = resolve }) as never)
  const pending = guard.request('a')
  guard.dismiss()
  finish?.('v2')
  await pending
  assert.deepEqual(log, ['save a'])
})

test('批量关闭：按顺序逐个写出并关掉；中间遇到冲突则停住并切到冲突标签', async () => {
  const log: string[] = []
  const states: Record<string, FakeState> = {
    a: { dirty: true, saving: false, message: undefined, conflict: undefined },
    b: { dirty: true, saving: false, message: undefined, conflict: undefined },
    c: { dirty: false, saving: false, message: undefined, conflict: undefined },
  }
  const guard = new CloseGuard({
    save: async (key) => {
      log.push(`save ${key}`)
      const doc = states[key]!
      if (key === 'b') {
        doc.conflict = { kind: 'stale' }
        return undefined
      }
      doc.dirty = false
      return 'v2'
    },
    documents: {
      state: key => states[key] as never,
      dispose: (key) => { log.push(`dispose ${key}`) },
    },
    tabs: {
      close: (key) => { log.push(`close ${key}`) },
      activate: (key) => { log.push(`activate ${key}`) },
    },
  })
  await guard.requestMany(['a', 'b', 'c'])
  assert.deepEqual(log, ['save a', 'close a', 'dispose a', 'save b', 'activate b'])
})
