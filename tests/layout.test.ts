import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  clampSplit,
  clampWidth,
  creatorActive,
  DEFAULT_LAYOUT,
  LAYOUT_STORAGE_KEY,
  LayoutStore,
  parseLayout,
  whileCreator,
} from '../src/client/shell/layout.ts'

function memoryStorage(initial?: string) {
  const data = new Map<string, string>()
  if (initial !== undefined) data.set(LAYOUT_STORAGE_KEY, initial)
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value) },
    removeItem: (key: string) => { data.delete(key) },
  }
}

test('首次安装默认 dsh UI，两栏 0.737 / 0.263，工作台 918', () => {
  assert.equal(DEFAULT_LAYOUT.mode, 'dsh')
  assert.equal(DEFAULT_LAYOUT.split, 0.737)
  assert.equal(DEFAULT_LAYOUT.width, 918)
  assert.equal(DEFAULT_LAYOUT.bar, undefined)
})

test('坏缓存回到默认，好缓存逐项采用并夹取', () => {
  assert.deepEqual(parseLayout(undefined), DEFAULT_LAYOUT)
  assert.deepEqual(parseLayout('{'), DEFAULT_LAYOUT)
  assert.deepEqual(parseLayout({ mode: 'creator', width: 900, split: 0.95, bar: { x: 10, y: 20 } }),
    { mode: 'creator', width: 900, split: 0.8, bar: { x: 10, y: 20 } })
  assert.deepEqual(parseLayout(JSON.stringify({ mode: 'weird', width: 'x', split: 0.1 })),
    { ...DEFAULT_LAYOUT, split: 0.2 })
})

test('工作台宽度夹在 360 与「窗口宽 − 420」之间', () => {
  assert.equal(clampWidth(100, 1920), 360)
  assert.equal(clampWidth(5000, 1920), 1500)
  assert.equal(clampWidth(800, 1920), 800)
  assert.equal(clampWidth(800, 600), 360)
})

test('两栏比例夹在 0.2–0.8，保留三位小数', () => {
  assert.equal(clampSplit(0.05), 0.2)
  assert.equal(clampSplit(0.93), 0.8)
  assert.equal(clampSplit(0.66666), 0.667)
})

test('切模式写缓存并通知；同值不通知', () => {
  const storage = memoryStorage()
  const store = new LayoutStore(storage)
  let calls = 0
  store.subscribe(() => { calls += 1 })
  store.setMode('creator')
  store.setMode('creator')
  assert.equal(calls, 1)
  assert.equal(parseLayout(storage.data.get(LAYOUT_STORAGE_KEY)).mode, 'creator')
})

test('拖动中只更新不写缓存，松手才写', () => {
  const storage = memoryStorage()
  const store = new LayoutStore(storage)
  store.setSplit(0.5, false)
  assert.equal(store.getSnapshot().split, 0.5)
  assert.equal(storage.data.has(LAYOUT_STORAGE_KEY), false)
  store.setSplit(0.5)
  assert.equal(parseLayout(storage.data.get(LAYOUT_STORAGE_KEY)).split, 0.5)
})

test('启动时读回上次的选择', () => {
  const store = new LayoutStore(memoryStorage(JSON.stringify({ mode: 'creator', width: 800, split: 0.6 })))
  assert.equal(store.getSnapshot().mode, 'creator')
  assert.equal(store.getSnapshot().split, 0.6)
})

test('whileCreator：进 creator 启动一次，回 dsh 停一次，同模式重复设置不重启', () => {
  const store = new LayoutStore(memoryStorage())
  const log: string[] = []
  const stop = whileCreator(store, () => { log.push('start'); return () => { log.push('stop') } })
  store.setMode('creator')
  store.setWidth(800)
  store.setMode('creator')
  store.setMode('dsh')
  store.setMode('creator')
  stop()
  assert.deepEqual(log, ['start', 'stop', 'start', 'stop'])
})

test('工作台只在 creator 且有当前会话时出现；插件页没有会话则不算', () => {
  assert.equal(creatorActive('creator', 's1'), true)
  assert.equal(creatorActive('creator', undefined), false)
  assert.equal(creatorActive('dsh', 's1'), false)
  assert.equal(creatorActive('dsh', undefined), false)
})

test('forget 删掉缓存并把快照回到默认，通知一次', () => {
  const storage = memoryStorage(JSON.stringify({ mode: 'creator', width: 800, split: 0.6 }))
  const store = new LayoutStore(storage)
  let calls = 0
  store.subscribe(() => { calls += 1 })
  store.forget()
  assert.equal(calls, 1)
  assert.equal(storage.data.has(LAYOUT_STORAGE_KEY), false)
  assert.deepEqual(store.getSnapshot(), DEFAULT_LAYOUT)
})
