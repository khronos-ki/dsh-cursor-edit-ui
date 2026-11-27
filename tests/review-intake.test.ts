import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { ReadOutcome } from '../src/client/editor/source.ts'
import { TurnIntake, type TurnIntakeDeps } from '../src/client/review/intake.ts'
import { PendingReviews } from '../src/client/review/pending.ts'
import { turnChangesDefinition, TURN_CHANGES_KEY } from '../src/client/review/turn-changes.ts'

const silent = { info: () => {}, warn: () => {} }

function harness(routes: Record<string, unknown>, disk: Record<string, string>) {
  const pending = new PendingReviews()
  const asked: string[] = []
  const deps: TurnIntakeDeps = {
    getJson: async (url) => { asked.push(url); return routes[url] },
    read: async (_sessionId, path): Promise<ReadOutcome> => {
      const text = disk[path]
      return text === undefined ? { ok: false, message: 'missing' } : { ok: true, text, version: 'v1', absolutePath: path }
    },
    cwd: () => 'E:\\work',
    pending,
    logger: silent,
  }
  return { pending, asked, deps }
}

const summary = {
  turn: 2,
  files: [
    { path: 'img.png', display: 'img.png', added: 0, deleted: 0, binary: true },
    { path: 'notes\\a.md', display: 'notes/a.md', added: 1, deleted: 1 },
  ],
}
const diff = { kind: 'text', path: 'notes\\a.md', display: 'notes/a.md', before: true, after: true, coarse: false,
  hunks: [{ oldStart: 1, oldLines: 2, newStart: 1, newLines: 2, lines: [' x', '-old', '+new'] }] }

test('一轮结束：跳过二进制，按工作目录拼出绝对路径，记下改动前的基线', async () => {
  const { pending, asked, deps } = harness({
    'api/changes.summary?sessionId=s1&seq=40': summary,
    'api/changes.diff?sessionId=s1&seq=40&index=1': diff,
  }, { 'E:\\work\\notes\\a.md': 'x\nnew\n' })
  await new TurnIntake(deps, 1000).report({ sessionId: 's1', seq: 40, time: 2000 })
  assert.deepEqual(asked, ['api/changes.summary?sessionId=s1&seq=40', 'api/changes.diff?sessionId=s1&seq=40&index=1'])
  assert.deepEqual(pending.base('s1', 'e:/work/notes/a.md'), ['x', 'old', ''])
})

test('插件启动前结束的轮次、同一序号的重复上报都不处理', () => {
  const { deps } = harness({}, {})
  const intake = new TurnIntake(deps, 1000)
  assert.equal(intake.report({ sessionId: 's1', seq: 1, time: 999 }), undefined)
  assert.notEqual(intake.report({ sessionId: 's1', seq: 2, time: 1000 }), undefined)
  assert.equal(intake.report({ sessionId: 's1', seq: 2, time: 1000 }), undefined)
})

test('会话已释放（摘要 404）时什么也不记', async () => {
  const { pending, deps } = harness({}, { 'E:\\work\\notes\\a.md': 'x\nnew\n' })
  await new TurnIntake(deps, 0).report({ sessionId: 's1', seq: 40, time: 1 })
  assert.equal(pending.base('s1', 'E:\\work\\notes\\a.md'), undefined)
})

test('连续两轮未审：保留最早那轮的基线，同时更新当前内容与增删统计', async () => {
  const second = { kind: 'text', path: 'notes\\a.md', display: 'notes/a.md', before: true, after: true, coarse: false,
    hunks: [{ oldStart: 1, oldLines: 2, newStart: 1, newLines: 3, lines: [' x', '-new', '+newer', '+extra'] }] }
  const disk = { 'E:\\work\\notes\\a.md': 'x\nnew\n' }
  const { pending, deps } = harness({
    'api/changes.summary?sessionId=s1&seq=40': summary,
    'api/changes.diff?sessionId=s1&seq=40&index=1': diff,
    'api/changes.summary?sessionId=s1&seq=50': summary,
    'api/changes.diff?sessionId=s1&seq=50&index=1': second,
  }, disk)
  const intake = new TurnIntake(deps, 0)
  await intake.report({ sessionId: 's1', seq: 40, time: 1 })
  assert.deepEqual(pending.listSession('s1'), [{
    sessionId: 's1',
    path: 'E:\\work\\notes\\a.md',
    base: ['x', 'old', ''],
    current: ['x', 'new', ''],
    version: 'v1',
    eol: '\n',
    added: 1,
    deleted: 1,
  }])
  disk['E:\\work\\notes\\a.md'] = 'x\nnewer\nextra\n'
  await intake.report({ sessionId: 's1', seq: 50, time: 2 })
  assert.deepEqual(pending.base('s1', 'E:\\work\\notes\\a.md'), ['x', 'old', ''])
  assert.deepEqual(pending.listSession('s1'), [{
    sessionId: 's1',
    path: 'E:\\work\\notes\\a.md',
    base: ['x', 'old', ''],
    current: ['x', 'newer', 'extra', ''],
    version: 'v1',
    eol: '\n',
    added: 2,
    deleted: 1,
  }])
  // listSession 对未变状态返回稳定引用（供 useSyncExternalStore 使用）
  assert.equal(pending.listSession('s1'), pending.listSession('s1'))
  assert.equal(pending.listSession('none'), pending.listSession('none'))
})

test('会话没了：它的待审全部丢掉（视为已接受）', () => {
  const pending = new PendingReviews()
  pending.offer('s1', '/a', ['1'])
  pending.offer('s2', '/b', ['2'])
  pending.retainSessions(id => id === 's2')
  assert.equal(pending.base('s1', '/a'), undefined)
  assert.deepEqual(pending.base('s2', '/b'), ['2'])
})

test('轮次定义：workspace/changes 的序号与时间发布到所在轮次，数据键与 kind 相同', () => {
  assert.equal(turnChangesDefinition.kind, TURN_CHANGES_KEY)
  const started = turnChangesDefinition.start(undefined, { event: { type: 'turn/start', seq: 10, time: 5, data: { turn: 3 } } })
  assert.equal(turnChangesDefinition.match['workspace/changes']({ type: 'workspace/changes', data: { turn: 3 } })?.id, '3')
  assert.equal(turnChangesDefinition.match['workspace/changes']({ type: 'workspace/changes', data: {} }), null)
  const state = turnChangesDefinition.update({ state: started }, { event: { type: 'workspace/changes', seq: 42, time: 9, data: { turn: 3 } } })
  const data = turnChangesDefinition.buildLocationData({ state }, 'turn', null)
  assert.deepEqual(data, { kind: 'turn', turn: 3, key: TURN_CHANGES_KEY, value: { seq: 42, time: 9 } })
  assert.equal(turnChangesDefinition.buildLocationData({ state }, 'turn', data), data)
  assert.equal(turnChangesDefinition.buildLocationData({ state: started }, 'turn', null), null)
})
