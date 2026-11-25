import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyHostLayout, CREATOR_ATTR, WIDTH_VAR } from '../src/client/shell/host-dom.ts'
import { SHELL_STYLES } from '../src/client/shell/styles.ts'

function fakeDoc() {
  const attrs = new Map<string, string>()
  const vars = new Map<string, string>()
  const doc = {
    documentElement: {
      setAttribute: (name: string, value: string) => { attrs.set(name, value) },
      removeAttribute: (name: string) => { attrs.delete(name) },
      style: {
        setProperty: (name: string, value: string) => { vars.set(name, value) },
        removeProperty: (name: string) => { vars.delete(name); return '' },
      },
    },
  }
  return { doc, attrs, vars }
}

test('creator UI：标记 html、写宽度变量', () => {
  const { doc, attrs, vars } = fakeDoc()
  applyHostLayout(doc, 'creator', 800.4)
  assert.equal(attrs.get(CREATOR_ATTR), 'on')
  assert.equal(vars.get(WIDTH_VAR), '800px')
})

test('dsh UI：全部还原', () => {
  const { doc, attrs, vars } = fakeDoc()
  applyHostLayout(doc, 'creator', 800)
  applyHostLayout(doc, 'dsh', 800)
  assert.equal(attrs.has(CREATOR_ATTR), false)
  assert.equal(vars.has(WIDTH_VAR), false)
})

test('返回的还原函数撤掉本次写入', () => {
  const { doc, attrs, vars } = fakeDoc()
  const restore = applyHostLayout(doc, 'creator', 640)
  restore()
  assert.equal(attrs.has(CREATOR_ATTR), false)
  assert.equal(vars.has(WIDTH_VAR), false)
})

test('样式表把 dsh 壳层网格第三列换成工作台宽度，并隐藏原右栏', () => {
  assert.match(SHELL_STYLES, /html\[data-creator-ui="on"\] \[data-sidebar-right-panel\] \{ display: none !important; \}/)
  assert.match(SHELL_STYLES, /\[style\*="1fr\) minmax\(0px"\]/)
  assert.match(SHELL_STYLES, /minmax\(400px, 1fr\) var\(--cui-width\) !important/)
  assert.match(SHELL_STYLES, /--cui-width: min\(var\(--creator-ui-width\), calc\(100vw - var\(--dsh-windows-sidebar-width, 280px\) - 400px\)\)/)
})
