import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bindEditorConfig, type ConfigFormLike, type ConfigFormSnapshotLike, type SettingsPathOp } from '../src/client/settings/config-form.ts'
import { SettingsDraft } from '../src/client/settings/settings-draft.ts'
import type { EditorConfig } from '../src/shared/editor-config.ts'

class FakeForm implements ConfigFormLike {
  snapshot: ConfigFormSnapshotLike = { status: 'loading', value: undefined, writable: false, revision: undefined }
  readonly listeners = new Set<() => void>()
  readonly writes: { ops: readonly SettingsPathOp[]; revision: number | undefined }[] = []
  answer: () => Promise<boolean> = async () => true

  getSnapshot = (): ConfigFormSnapshotLike => this.snapshot
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  async mutate(ops: readonly SettingsPathOp[], expectedRevision?: number): Promise<boolean> {
    this.writes.push({ ops, revision: expectedRevision })
    return this.answer()
  }

  publish(value: EditorConfig, revision = 1, writable = true): void {
    this.snapshot = { status: 'ready', value, writable, revision }
    for (const listener of this.listeners) listener()
  }
}

test('界面部分：配置就绪时推一次，之后每次更新事件再推', () => {
  const form = new FakeForm()
  const seen: EditorConfig[] = []
  const stop = bindEditorConfig(form, (config) => { seen.push(config) })
  assert.deepEqual(seen, [], '还没读到 dsh 的值时不推，界面保持默认')
  form.publish({ wordWrap: false, followDshFont: true })
  form.publish({ wordWrap: false, followDshFont: false }, 2)
  stop()
  form.publish({ wordWrap: true, followDshFont: true }, 3)
  assert.deepEqual(seen, [{ wordWrap: false, followDshFont: true }, { wordWrap: false, followDshFont: false }])
})

test('界面部分：绑定时已就绪就立即推', () => {
  const form = new FakeForm()
  form.publish({ wordWrap: false, followDshFont: false })
  const seen: EditorConfig[] = []
  bindEditorConfig(form, (config) => { seen.push(config) })
  assert.deepEqual(seen, [{ wordWrap: false, followDshFont: false }])
})

test('表单：改动只暂存，保存时一次原子写入改过的字段并带上读到的版本', async () => {
  const form = new FakeForm()
  form.publish({ wordWrap: true, followDshFont: true }, 7)
  const draft = new SettingsDraft(form)
  draft.edit('wordWrap', false)
  assert.equal(form.writes.length, 0)
  assert.deepEqual(draft.getSnapshot().draft, { wordWrap: false, followDshFont: true })
  assert.equal(draft.getSnapshot().dirty, true)

  form.answer = async () => { form.publish({ wordWrap: false, followDshFont: true }, 8); return true }
  await draft.save()
  assert.deepEqual(form.writes, [{ ops: [{ op: 'set', path: ['wordWrap'], value: false }], revision: 7 }])
  const after = draft.getSnapshot()
  assert.equal(after.dirty, false)
  assert.equal(after.saving, false)
  assert.equal(after.failed, false)
  assert.deepEqual(after.value, { wordWrap: false, followDshFont: true })
})

test('表单：改回原值就不算未保存，保存不发请求', async () => {
  const form = new FakeForm()
  form.publish({ wordWrap: true, followDshFont: true })
  const draft = new SettingsDraft(form)
  draft.edit('followDshFont', false)
  draft.edit('followDshFont', true)
  assert.equal(draft.getSnapshot().dirty, false)
  await draft.save()
  assert.equal(form.writes.length, 0)
})

test('表单：被拒绝或传输失败时保留草稿并标记失败', async () => {
  const form = new FakeForm()
  form.publish({ wordWrap: true, followDshFont: true })
  const draft = new SettingsDraft(form)
  draft.edit('wordWrap', false)
  form.answer = async () => false
  await draft.save()
  assert.equal(draft.getSnapshot().failed, true)
  assert.equal(draft.getSnapshot().dirty, true)

  form.answer = async () => { throw new Error('socket closed') }
  await draft.save()
  assert.equal(draft.getSnapshot().failed, true)
  assert.deepEqual(draft.getSnapshot().draft, { wordWrap: false, followDshFont: true })
})

test('表单：离开页面丢弃草稿', () => {
  const form = new FakeForm()
  form.publish({ wordWrap: true, followDshFont: true })
  const draft = new SettingsDraft(form)
  draft.edit('wordWrap', false)
  draft.discard()
  assert.equal(draft.getSnapshot().dirty, false)
  assert.deepEqual(draft.getSnapshot().draft, { wordWrap: true, followDshFont: true })
})

test('表单：只读或未提供时不发写入', async () => {
  const form = new FakeForm()
  form.publish({ wordWrap: true, followDshFont: true }, 1, false)
  const draft = new SettingsDraft(form)
  draft.edit('wordWrap', false)
  await draft.save()
  assert.equal(form.writes.length, 0)
  assert.equal(draft.getSnapshot().writable, false)

  const absent = new FakeForm()
  absent.snapshot = { status: 'unavailable', value: undefined, writable: true, revision: undefined }
  const other = new SettingsDraft(absent)
  assert.equal(other.getSnapshot().status, 'unavailable')
  other.edit('wordWrap', false)
  await other.save()
  assert.equal(absent.writes.length, 0)
})

test('表单：dsh 那边的值变了，快照跟着变；退订后不再通知', () => {
  const form = new FakeForm()
  const draft = new SettingsDraft(form)
  let calls = 0
  draft.subscribe(() => { calls++ })
  form.publish({ wordWrap: false, followDshFont: true })
  assert.equal(calls, 1)
  assert.deepEqual(draft.getSnapshot().value, { wordWrap: false, followDshFont: true })
  draft.dispose()
  form.publish({ wordWrap: true, followDshFont: true }, 2)
  assert.equal(calls, 1)
})
