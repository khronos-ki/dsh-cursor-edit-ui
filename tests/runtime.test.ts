import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { MonacoRuntime, monacoAmdConfig, monacoLocaleFor, monacoNlsUrl, type MonacoApi } from '../src/client/editor/runtime.ts'
import { monacoVsRoot } from '../src/routes/assets.ts'

test('Electron 里必须用 script 标签拉 HTTP 资源，不能走 Node 的 file://', () => {
  const config = monacoAmdConfig('/dsh-cursor-edit-ui/vs')
  assert.equal(config.preferScriptTags, true)
  assert.deepEqual(config.paths, { vs: '/dsh-cursor-edit-ui/vs' })
  assert.equal('config' in config, false)
  assert.equal('vs/nls' in config, false)
})

test('AMD 配置里不能有 vs/nls：nls.messages-loader 会去 require 语言包，而语言包没有 define()，编辑器会一直停在加载中', () => {
  const config = monacoAmdConfig('/dsh-cursor-edit-ui/vs')
  assert.equal('vs/nls' in config, false)
  assert.equal('config' in config, false)
})

test('语言包走 script 预加载，地址是 nls/lang/<locale>.js', () => {
  assert.equal(monacoNlsUrl('/dsh-cursor-edit-ui/vs', 'zh-cn'), '/dsh-cursor-edit-ui/vs/nls/lang/zh-cn.js')
  assert.equal(monacoNlsUrl('/dsh-cursor-edit-ui/vs', undefined), undefined)
})

test('dsh 的 zh-CN / zh 都换成 Monaco 的 zh-cn 包名', () => {
  assert.equal(monacoLocaleFor('zh-CN'), 'zh-cn')
  assert.equal(monacoLocaleFor('zh'), 'zh-cn')
  assert.equal(monacoLocaleFor('zh-Hant'), 'zh-tw')
  assert.equal(monacoLocaleFor('en'), undefined)
})

test('monaco 0.57 的 zh-cn 语言包只写全局变量、没有 define()', () => {
  const js = readFileSync(join(monacoVsRoot(import.meta.url), 'nls/lang/zh-cn.js'), 'utf8')
  assert.equal(/define\s*\(/u.test(js), false)
  assert.equal(js.includes('globalThis._VSCODE_NLS_MESSAGES'), true)
})

const SHARED = Symbol.for('dsh-cursor-edit-ui/monaco')
const fakeApi = { editor: {} } as MonacoApi

function runtimeWithFake(boot: () => Promise<MonacoApi> = async () => fakeApi): MonacoRuntime {
  return new MonacoRuntime('/vs', undefined, boot)
}

test('已经 ready 后再 load：不回到 loading、不重拉、不通知', async () => {
  const holder = globalThis as unknown as Record<symbol, unknown>
  const previous = holder[SHARED]
  holder[SHARED] = undefined
  let boots = 0
  try {
    const runtime = runtimeWithFake(async () => {
      boots += 1
      return fakeApi
    })
    await runtime.load()
    assert.equal(runtime.getState().status, 'ready')
    assert.equal(boots, 1)
    const statuses: string[] = []
    runtime.subscribe(() => { statuses.push(runtime.getState().status) })
    await runtime.load()
    assert.equal(runtime.getState().status, 'ready')
    assert.equal(boots, 1)
    assert.deepEqual(statuses, [])
  } finally {
    holder[SHARED] = previous
  }
})
