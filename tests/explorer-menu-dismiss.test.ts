import assert from 'node:assert/strict'
import { test } from 'node:test'
import { shouldCloseMenuOnPointer } from '../src/client/explorer/menu.ts'

test('左键点在菜单外要关', () => {
  assert.equal(shouldCloseMenuOnPointer({ button: 0, insideMenu: false }), true)
})

test('右键不关：留给本次打开和换目标', () => {
  assert.equal(shouldCloseMenuOnPointer({ button: 2, insideMenu: false }), false)
})

test('点在菜单里不关', () => {
  assert.equal(shouldCloseMenuOnPointer({ button: 0, insideMenu: true }), false)
})
