import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  AppearanceStore, EDITOR_LINE_HEIGHT, MARKDOWN_EDITOR_FAMILY, PLUGIN_FONT, dshTextFont, fontFamilyForFile,
  lineHeightPx, resolveAppearance,
} from '../src/client/editor/appearance.ts'

test('dsh 正文字体为空时用 dsh 自己的正文字体栈', () => {
  assert.deepEqual(dshTextFont({ fontSizes: { text: 16 }, fontFamilies: { text: '' } }), { family: 'var(--dsw-font-family)', size: 16 })
})

test('dsh 设了正文字体时排在最前，后面仍跟 dsh 字体栈兜底', () => {
  assert.deepEqual(
    dshTextFont({ fontSizes: { text: 15 }, fontFamilies: { text: '"LXGW WenKai", serif' } }),
    { family: '"LXGW WenKai", serif, var(--dsw-font-family)', size: 15 },
  )
})

test('dsh 主题快照缺字号或字号越界时按 14px', () => {
  assert.equal(dshTextFont({}).size, 14)
  assert.equal(dshTextFont({ fontSizes: { text: 99 } }).size, 14)
  assert.equal(dshTextFont({ fontSizes: { text: 13.5 } }).size, 14)
})

test('跟随 dsh 时用 dsh 字体字号，关掉时用插件的等宽 14px；行高按 Cursor 默认 1.35 倍取整', () => {
  const dsh = { family: 'var(--dsw-font-family)', size: 17 }
  assert.equal(EDITOR_LINE_HEIGHT, 1.35)
  assert.equal(lineHeightPx(14), 19)
  assert.equal(lineHeightPx(17), 23)
  assert.deepEqual(resolveAppearance({ wordWrap: true, followDshFont: true }, dsh), {
    wordWrap: 'on', fontFamily: dsh.family, fontSize: 17, lineHeight: 23,
  })
  assert.deepEqual(resolveAppearance({ wordWrap: false, followDshFont: false }, dsh), {
    wordWrap: 'off', fontFamily: PLUGIN_FONT.family, fontSize: 14, lineHeight: 19,
  })
  assert.equal(PLUGIN_FONT.size, 14)
  assert.match(PLUGIN_FONT.family, /monospace$/)
})

test('配置或 dsh 字体变了才通知，快照引用在两次变化之间不变', () => {
  const store = new AppearanceStore({ wordWrap: true, followDshFont: true }, { family: 'a', size: 14 })
  let calls = 0
  store.subscribe(() => { calls++ })
  const first = store.getSnapshot()
  store.setConfig({ wordWrap: true, followDshFont: true })
  store.setDshFont({ family: 'a', size: 14 })
  assert.equal(calls, 0)
  assert.equal(store.getSnapshot(), first)

  store.setConfig({ wordWrap: false, followDshFont: true })
  assert.equal(calls, 1)
  assert.equal(store.getSnapshot().wordWrap, 'off')

  store.setDshFont({ family: 'b', size: 18 })
  assert.equal(calls, 2)
  assert.deepEqual(store.getSnapshot(), { wordWrap: 'off', fontFamily: 'b', fontSize: 18, lineHeight: lineHeightPx(18) })
})

test('不跟随 dsh 时 dsh 字体变化不触发重绘', () => {
  const store = new AppearanceStore({ wordWrap: true, followDshFont: false }, { family: 'a', size: 14 })
  let calls = 0
  store.subscribe(() => { calls++ })
  store.setDshFont({ family: 'b', size: 20 })
  assert.equal(calls, 0)
  store.setConfig({ wordWrap: true, followDshFont: true })
  assert.deepEqual(store.getSnapshot(), { wordWrap: 'on', fontFamily: 'b', fontSize: 20, lineHeight: lineHeightPx(20) })
})

test('默认 dsh 无衬线 14px 时 Markdown 编辑器用 Cursor 默认等宽，其它文件仍跟 dsh', () => {
  const appearance = resolveAppearance({ wordWrap: true, followDshFont: true }, dshTextFont({}))
  assert.equal(appearance.fontFamily, 'var(--dsw-font-family)')
  assert.equal(appearance.fontSize, 14)
  assert.equal(fontFamilyForFile(true, appearance), MARKDOWN_EDITOR_FAMILY)
  assert.match(MARKDOWN_EDITOR_FAMILY, /^Consolas/)
  assert.match(MARKDOWN_EDITOR_FAMILY, /微软雅黑/)
  assert.doesNotMatch(MARKDOWN_EDITOR_FAMILY, /Georgia|serif/)
  assert.equal(fontFamilyForFile(false, appearance), appearance.fontFamily)
})

test('用户改了 dsh 字体或字号，或关掉跟随，Markdown 不再换成 Cursor 默认等宽', () => {
  const custom = resolveAppearance(
    { wordWrap: true, followDshFont: true },
    dshTextFont({ fontSizes: { text: 14 }, fontFamilies: { text: '"LXGW WenKai"' } }),
  )
  assert.equal(fontFamilyForFile(true, custom), custom.fontFamily)
  const bigger = resolveAppearance({ wordWrap: true, followDshFont: true }, dshTextFont({ fontSizes: { text: 16 } }))
  assert.equal(fontFamilyForFile(true, bigger), bigger.fontFamily)
  const mono = resolveAppearance({ wordWrap: true, followDshFont: false }, dshTextFont({}))
  assert.equal(fontFamilyForFile(true, mono), PLUGIN_FONT.family)
})

test('退订后不再收到通知', () => {
  const store = new AppearanceStore({ wordWrap: true, followDshFont: true }, { family: 'a', size: 14 })
  let calls = 0
  const stop = store.subscribe(() => { calls++ })
  stop()
  store.setConfig({ wordWrap: false, followDshFont: true })
  assert.equal(calls, 0)
})
