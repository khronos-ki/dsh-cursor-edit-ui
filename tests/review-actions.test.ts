import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { WriteRequest } from '../src/shared/protocol.ts'
import type { WriteOutcome } from '../src/client/editor/source.ts'
import { PendingReviews } from '../src/client/review/pending.ts'
import { ReviewActions, splitDisplayPath } from '../src/client/review/actions.ts'

test('单文件接受与全部接受：仅移除目标文件或目标会话的待审项', () => {
  const pending = new PendingReviews()
  pending.offer('s1', 'E:\\work\\a.md', ['a'], { current: ['a', 'b'], version: 'v1', eol: '\n' })
  pending.offer('s1', 'E:\\work\\b.md', ['x'], { current: ['y'], version: 'v2', eol: '\n' })
  pending.offer('s2', 'E:\\work\\c.md', ['m'], { current: ['n'], version: 'v3', eol: '\n' })

  const actions = new ReviewActions({
    pending,
    documents: { keys: () => [], state: () => undefined, model: () => undefined, update: () => {}, discardLocal: () => {} },
    tabs: { setView: () => {} },
    write: async () => ({ ok: true, version: 'v-next' }),
    save: async () => 'v-next',
    openFile: async () => undefined,
    ensureCreator: () => {},
    goFirst: () => {},
    t: key => key,
  })

  actions.acceptFile('s1', 'E:\\work\\a.md')
  assert.deepEqual(pending.listSession('s1').map(i => i.path), ['E:\\work\\b.md'])
  assert.equal(pending.listSession('s2').length, 1)

  actions.acceptSession('s1')
  assert.equal(pending.listSession('s1').length, 0)
  assert.equal(pending.listSession('s2').length, 1)
})

test('未打开文件的单文件拒绝：直接按基线与版本写回磁盘并移除待审', async () => {
  const pending = new PendingReviews()
  pending.offer('s1', 'E:\\work\\a.md', ['line1', 'line2', ''], {
    current: ['line1', 'changed', ''],
    version: 'v10',
    eol: '\r\n',
  })
  const writes: WriteRequest[] = []
  const actions = new ReviewActions({
    pending,
    documents: { keys: () => [], state: () => undefined, model: () => undefined, update: () => {}, discardLocal: () => {} },
    tabs: { setView: () => {} },
    write: async (req): Promise<WriteOutcome> => {
      writes.push(req)
      return { ok: true, version: 'v11' }
    },
    save: async () => 'v11',
    openFile: async () => undefined,
    ensureCreator: () => {},
    goFirst: () => {},
    t: key => key,
  })

  await actions.rejectFile('s1', 'E:\\work\\a.md')
  assert.deepEqual(writes, [{
    protocol: 1,
    sessionId: 's1',
    path: 'E:\\work\\a.md',
    text: 'line1\r\nline2\r\n',
    baseVersion: 'v10',
  }])
  assert.equal(pending.listSession('s1').length, 0)
})

test('未打开文件拒绝遇到版本冲突：打开文件重读并提示冲突，不丢待审基线', async () => {
  const pending = new PendingReviews()
  pending.offer('s1', 'E:\\work\\a.md', ['old'], { current: ['new'], version: 'v1', eol: '\n' })
  const opened: string[] = []
  const patches: Array<{ readonly key: string; readonly message: string | undefined }> = []
  const actions = new ReviewActions({
    pending,
    documents: {
      keys: () => ['E:\\work\\a.md'],
      state: () => ({ sessionId: 's1', path: 'E:\\work\\a.md', phase: 'ready', version: 'v2', dirty: false, saving: false, conflict: undefined, message: undefined }),
      model: () => undefined,
      update: (key, patch) => { patches.push({ key, message: patch.message }) },
      discardLocal: () => {},
    },
    tabs: { setView: () => {} },
    write: async (): Promise<WriteOutcome> => ({ ok: false, code: 'stale-version', currentVersion: 'v2' }),
    save: async () => undefined,
    openFile: async (_sid, path) => { opened.push(path) },
    ensureCreator: () => {},
    goFirst: () => {},
    t: key => key,
  })

  await actions.rejectFile('s1', 'E:\\work\\a.md')
  assert.deepEqual(opened, ['E:\\work\\a.md'])
  assert.deepEqual(patches, [{ key: 'E:\\work\\a.md', message: 'review.conflict' }])
  assert.deepEqual(pending.base('s1', 'E:\\work\\a.md'), ['old'])
})

test('点击待审文件：切到 creator UI、以编辑视图打开文件并跳到首处改动', async () => {
  const steps: string[] = []
  const actions = new ReviewActions({
    pending: new PendingReviews(),
    documents: { keys: () => [], state: () => undefined, model: () => undefined, update: () => {}, discardLocal: () => {} },
    tabs: { setView: (key, view) => { steps.push(`view:${key}:${view}`) } },
    write: async () => ({ ok: true, version: 'v1' }),
    save: async () => 'v1',
    openFile: async (sid, path) => { steps.push(`open:${sid}:${path}`) },
    ensureCreator: () => { steps.push('creator') },
    goFirst: () => { steps.push('goFirst') },
    t: key => key,
  })

  await actions.openForReview('s1', 'E:\\work\\a.md')
  assert.deepEqual(steps, [
    'creator',
    'open:s1:E:\\work\\a.md',
    'view:E:\\work\\a.md:edit',
    'goFirst',
  ])
})

test('待审文件展示路径：拆分文件名与相对目录', () => {
  assert.deepEqual(splitDisplayPath('E:\\work', 'E:\\work\\a.md'), {
    name: 'a.md',
    dir: '',
    relative: 'a.md',
  })
  assert.deepEqual(splitDisplayPath('E:\\work', 'E:\\work\\novel1\\nhao.md'), {
    name: 'nhao.md',
    dir: 'novel1',
    relative: 'novel1/nhao.md',
  })
})
