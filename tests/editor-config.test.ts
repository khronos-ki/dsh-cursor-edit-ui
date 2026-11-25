import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Config } from '../src/config.ts'
import { DEFAULT_EDITOR_CONFIG, EDITOR_CONFIG_DESCRIPTIONS, EDITOR_CONFIG_FIELDS, decodeEditorConfig } from '../src/shared/editor-config.ts'

test('默认换行、字体跟随 dsh', () => {
  assert.deepEqual(DEFAULT_EDITOR_CONFIG, { wordWrap: true, followDshFont: true })
})

test('解码只认布尔值，缺的或坏的字段回落默认', () => {
  assert.deepEqual(decodeEditorConfig({ wordWrap: false, followDshFont: false }), { wordWrap: false, followDshFont: false })
  assert.deepEqual(decodeEditorConfig({ wordWrap: 'no' }), DEFAULT_EDITOR_CONFIG)
  assert.deepEqual(decodeEditorConfig(undefined), DEFAULT_EDITOR_CONFIG)
  assert.deepEqual(decodeEditorConfig([false]), DEFAULT_EDITOR_CONFIG)
})

test('Config 每个字段都是 volatile 布尔，默认 true（设置服务只给 volatile 字段出表单）', () => {
  for (const field of EDITOR_CONFIG_FIELDS) {
    const node = Config.dict?.[field]
    assert.ok(node !== undefined, field)
    assert.equal(node.type, 'boolean')
    assert.equal(node.meta.volatile, true)
    assert.equal(node.meta.default, true)
  }
})

test('Config 字段说明按 schemastery i18n 写成 zh / en 两份', () => {
  for (const field of EDITOR_CONFIG_FIELDS) {
    const description = Config.dict?.[field]?.meta.description
    assert.deepEqual(description, {
      '': EDITOR_CONFIG_DESCRIPTIONS.en[field],
      zh: EDITOR_CONFIG_DESCRIPTIONS.zh[field],
      en: EDITOR_CONFIG_DESCRIPTIONS.en[field],
    })
  }
})
