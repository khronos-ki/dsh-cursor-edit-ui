import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CloseGuard } from '../src/client/shell/close-guard.ts'

interface FakeState { dirty: boolean; saving: boolean; message: string | undefined; conflict: { kind: 'stale' | 'external' } | undefined }

function fakes(initial: Partial<FakeState>, save: (state: FakeState) => string | undefined = () => 'v2') {
  const log: string[] = []
  const state: FakeState = { dirty: true, saving: false, message: undefined, conflict: undefined, ...initial }
  const guard = new CloseGuard({
    save: async (key) => { log.push(`save ${key}`); return save(state) },
    documents: {
      state: () => state as never,
      discardLocal: (key) => { log.push(`discard ${key}`) },
      dispose: (key) => { log.push(`dispose ${key}`) },
    },
    tabs: {
      close: (key) => { log.push(`close ${key}`) },
      activate: (key) => { log.push(`activate ${key}`) },
    },
  })
  return { guard, log, state }
}

test('没有未保存修改直接关闭，不弹对话框', () => {
  const { guard, log } = fakes({ dirty: false })
  guard.request('a')
  assert.deepEqual(log, ['close a', 'dispose a'])
  assert.equal(guard.getSnapshot(), undefined)
})

test('有未保存修改时只弹对话框，不关', () => {
  const { guard, log } = fakes({})
  guard.request('a')
  assert.deepEqual(log, [])
  assert.deepEqual(guard.getSnapshot(), { key: 'a', busy: false, message: undefined })
})

test('保存成功才关闭', async () => {
  const { guard, log } = fakes({})
  guard.request('a')
  await guard.save()
  assert.deepEqual(log, ['save a', 'close a', 'dispose a'])
  assert.equal(guard.getSnapshot(), undefined)
})

test('保存中对话框处于忙碌态，取消无效', async () => {
  const { guard } = fakes({})
  guard.request('a')
  const pending = guard.save()
  assert.equal(guard.getSnapshot()?.busy, true)
  guard.cancel()
  assert.equal(guard.getSnapshot()?.busy, true)
  await pending
})

test('保存失败对话框不关，显示原因', async () => {
  const { guard, log } = fakes({}, (state) => { state.message = '保存失败：磁盘满'; return undefined })
  guard.request('a')
  await guard.save()
  assert.deepEqual(log, ['save a'])
  assert.deepEqual(guard.getSnapshot(), { key: 'a', busy: false, message: '保存失败：磁盘满' })
})

test('保存遇到版本冲突：收起对话框、不关标签，切到该标签看冲突提示', async () => {
  const { guard, log } = fakes({}, (state) => { state.conflict = { kind: 'stale' }; return undefined })
  guard.request('a')
  await guard.save()
  assert.deepEqual(log, ['save a', 'activate a'])
  assert.equal(guard.getSnapshot(), undefined)
})

test('不保存：丢弃本地修改并关闭', () => {
  const { guard, log } = fakes({})
  guard.request('a')
  guard.discard()
  assert.deepEqual(log, ['discard a', 'close a', 'dispose a'])
  assert.equal(guard.getSnapshot(), undefined)
})

test('取消：什么都不做', () => {
  const { guard, log } = fakes({})
  guard.request('a')
  guard.cancel()
  assert.deepEqual(log, [])
  assert.equal(guard.getSnapshot(), undefined)
})

test('换会话收起对话框；之后保存结束也不去关标签', async () => {
  const { guard, log } = fakes({})
  guard.request('a')
  const pending = guard.save()
  guard.dismiss()
  await pending
  assert.deepEqual(log, ['save a'])
  assert.equal(guard.getSnapshot(), undefined)
})
