import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resetEditorConfig, type ConfigFormLike } from '../src/client/settings/config-form.ts'
import { DEFAULT_EDITOR_CONFIG } from '../src/shared/editor-config.ts'

function form(value: unknown, writable = true): ConfigFormLike & { ops: unknown[] } {
  const ops: unknown[] = []
  return {
    ops,
    getSnapshot: () => ({ status: 'ready', value, writable, revision: 1 }),
    subscribe: () => () => {},
    mutate: async (next) => {
      ops.push(next)
      return true
    },
  }
}

test('已是默认设置不再写入', async () => {
  const ready = form({ wordWrap: true, followDshFont: true })
  assert.equal(await resetEditorConfig(ready), true)
  assert.equal(ready.ops.length, 0)
})

test('非默认设置写回默认换行和跟随字体', async () => {
  const ready = form({ wordWrap: false, followDshFont: false })
  assert.equal(await resetEditorConfig(ready), true)
  assert.deepEqual(ready.ops, [[
    { op: 'set', path: ['wordWrap'], value: DEFAULT_EDITOR_CONFIG.wordWrap },
    { op: 'set', path: ['followDshFont'], value: DEFAULT_EDITOR_CONFIG.followDshFont },
  ]])
})

test('表单未就绪或只读则不写', async () => {
  const loading: ConfigFormLike = {
    getSnapshot: () => ({ status: 'loading', value: undefined, writable: true, revision: undefined }),
    subscribe: () => () => {},
    mutate: async () => true,
  }
  assert.equal(await resetEditorConfig(loading), false)
  const locked = form({ wordWrap: false }, false)
  assert.equal(await resetEditorConfig(locked), false)
  assert.equal(locked.ops.length, 0)
})
