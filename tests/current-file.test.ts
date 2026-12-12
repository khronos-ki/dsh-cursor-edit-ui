import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CurrentFileStore, promptForAssembly } from '../src/current-file.ts'
import { CURRENT_ENDPOINT, PROTOCOL, parseCurrentRequest } from '../src/shared/protocol.ts'
import { currentFilePrompt, displayedRelative } from '../src/shared/current-file.ts'
import { CurrentSession } from '../src/client/shell/current-session.ts'
import { LayoutStore } from '../src/client/shell/layout.ts'
import { watchCurrentFile, workspaceRelative } from '../src/client/shell/current-file.ts'
import { WorkbenchTabs } from '../src/client/shell/tabs.ts'

test('工作台开着且正在显示文本文件时给出相对路径', () => {
  assert.equal(displayedRelative({
    mode: 'creator', placeholder: undefined, media: false, relative: 'novel/01.md',
  }), 'novel/01.md')
})

test('Markdown 预览也算显示中：相对路径照样给出', () => {
  assert.equal(displayedRelative({
    mode: 'creator', placeholder: undefined, media: false, relative: 'ch.md',
  }), 'ch.md')
})

test('收起工作台、空编辑区、缺失、非文本、音视频、目录外都不给出路径', () => {
  const shown = { placeholder: undefined, media: false, relative: 'a.md' } as const
  assert.equal(displayedRelative({ ...shown, mode: 'dsh' }), undefined)
  assert.equal(displayedRelative({ mode: 'creator', placeholder: 'idle', media: false, relative: 'a.md' }), undefined)
  assert.equal(displayedRelative({ mode: 'creator', placeholder: 'missing', media: false, relative: 'a.md' }), undefined)
  assert.equal(displayedRelative({ mode: 'creator', placeholder: 'not-text', media: false, relative: 'a.md' }), undefined)
  assert.equal(displayedRelative({ mode: 'creator', placeholder: undefined, media: true, relative: 'a.mp3' }), undefined)
  assert.equal(displayedRelative({ mode: 'creator', placeholder: undefined, media: false, relative: undefined }), undefined)
})

test('中文系统提示只含路径，写明用工作区工具读，并禁止声称打不开编辑器', () => {
  const text = currentFilePrompt('novel/01.md', 'zh-CN')
  assert.match(text, /novel\/01\.md/)
  assert.match(text, /工作区文件工具/)
  assert.match(text, /不要说打不开/)
  assert.equal(currentFilePrompt(undefined, 'zh-CN'), '')
  assert.equal(currentFilePrompt('', 'zh-CN'), '')
})

test('英文系统提示同样只含路径', () => {
  const text = currentFilePrompt('novel/01.md', 'en')
  assert.match(text, /novel\/01\.md/)
  assert.match(text, /workspace file tools/i)
  assert.equal(currentFilePrompt('novel/01.md', 'zh').startsWith('用户'), true)
})

test('上报请求：有相对路径记下，缺省或空串表示清空', () => {
  assert.deepEqual(parseCurrentRequest({ protocol: PROTOCOL, sessionId: 's1', relative: 'a.md', locale: 'zh-CN' }), {
    ok: true, value: { protocol: PROTOCOL, sessionId: 's1', relative: 'a.md', locale: 'zh-CN' },
  })
  assert.deepEqual(parseCurrentRequest({ protocol: PROTOCOL, sessionId: 's1' }), {
    ok: true, value: { protocol: PROTOCOL, sessionId: 's1', relative: '', locale: '' },
  })
  assert.deepEqual(parseCurrentRequest({ protocol: PROTOCOL, sessionId: 's1', relative: '' }), {
    ok: true, value: { protocol: PROTOCOL, sessionId: 's1', relative: '', locale: '' },
  })
  assert.equal(parseCurrentRequest({ protocol: 2, sessionId: 's1', relative: 'a.md' }).ok, false)
  assert.equal(parseCurrentRequest({ protocol: PROTOCOL, sessionId: '', relative: 'a.md' }).ok, false)
})

test('按工作目录记住正在显示的文件；清空后组装为空串', () => {
  const store = new CurrentFileStore()
  store.set('E:\\book', 'novel/01.md', 'zh-CN')
  assert.match(promptForAssembly(store, 'E:\\book'), /novel\/01\.md/)
  assert.equal(promptForAssembly(store, 'E:\\other'), '')
  store.clear('E:\\book')
  assert.equal(promptForAssembly(store, 'E:\\book'), '')
})

test('斜杠写法不同的工作目录当成同一份', () => {
  const store = new CurrentFileStore()
  store.set('E:\\book\\', 'a.md', 'en')
  assert.match(promptForAssembly(store, 'E:/book'), /a\.md/)
  assert.match(promptForAssembly(store, 'E:/book'), /workspace file tools/i)
})

test('工作目录内收成相对路径，目录外不要', () => {
  assert.equal(workspaceRelative('E:\\book', 'E:\\book\\novel\\01.md'), 'novel/01.md')
  assert.equal(workspaceRelative('E:\\book', 'E:\\other\\01.md'), undefined)
  assert.equal(workspaceRelative(undefined, 'E:\\book\\01.md'), undefined)
})

test('打开文本文件后上报相对路径；收起工作台后清空', async () => {
  const calls: { endpoint: string; relative: string }[] = []
  const memory = new Map<string, string>()
  const layout = new LayoutStore({
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => { memory.set(key, value) },
    removeItem: (key) => { memory.delete(key) },
  })
  const tabs = new WorkbenchTabs()
  const session = new CurrentSession()
  session.enter('s1')
  tabs.setSession('s1', 'E:\\book')
  const stop = watchCurrentFile({
    layout,
    tabs,
    session,
    locale: () => 'zh-CN',
    logger: { info() {}, warn() {} },
    connection: {
      rpc: {
        call: async (_route, endpoint, payload) => {
          const request = (payload.args as { args: { relative: string } }).args
          calls.push({ endpoint, relative: request.relative })
          return { ok: true, value: undefined }
        },
      },
    },
  })
  layout.setMode('creator')
  tabs.open('s1', 'E:\\book\\novel\\01.md')
  await Promise.resolve()
  assert.deepEqual(calls.at(-1), { endpoint: CURRENT_ENDPOINT, relative: 'novel/01.md' })
  layout.setMode('dsh')
  await Promise.resolve()
  assert.deepEqual(calls.at(-1), { endpoint: CURRENT_ENDPOINT, relative: '' })
  stop()
})
