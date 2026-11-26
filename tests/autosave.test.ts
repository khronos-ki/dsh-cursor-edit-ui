import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Autosave, AUTOSAVE_MS } from '../src/client/editor/autosave.ts'
import type { Documents } from '../src/client/editor/documents.ts'

interface Doc {
  dirty: boolean
  saving: boolean
  conflict: { kind: 'stale' | 'external' } | undefined
}

function setup(t: { mock: { timers: { enable: (opts: { apis: string[] }) => void; tick: (ms: number) => void } } }) {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const states = new Map<string, Doc>()
  const applying = new Set<string>()
  const content: Array<(key: string) => void> = []
  const stateListeners: Array<() => void> = []
  const saves: string[] = []
  let fail = false
  const documents = {
    state: (key: string) => states.get(key),
    isApplyingDisk: (key: string) => applying.has(key),
    keys: () => [...states.keys()],
    onContent: (listener: (key: string) => void) => {
      content.push(listener)
      return () => {}
    },
    subscribe: (listener: () => void) => {
      stateListeners.push(listener)
      return () => {}
    },
  } as unknown as Documents
  const autosave = new Autosave({
    documents,
    save: async (key) => {
      saves.push(key)
      const doc = states.get(key)
      if (doc === undefined) return undefined
      if (fail) {
        fail = false
        return undefined
      }
      doc.dirty = false
      return 'v'
    },
  })
  autosave.watch()
  return {
    saves,
    states,
    applying,
    setFail: () => { fail = true },
    fireContent: (key: string) => { for (const listener of content) listener(key) },
    fireState: () => { for (const listener of stateListeners) listener() },
    autosave,
    tick: (ms: number) => { t.mock.timers.tick(ms) },
  }
}

test('打字后停手 AUTOSAVE_MS 才写盘；中途再改会重新计时', async (t) => {
  const env = setup(t)
  env.states.set('a', { dirty: true, saving: false, conflict: undefined })
  env.fireContent('a')
  env.tick(AUTOSAVE_MS - 1)
  assert.deepEqual(env.saves, [])
  env.fireContent('a')
  env.tick(AUTOSAVE_MS - 1)
  assert.deepEqual(env.saves, [])
  env.tick(1)
  await Promise.resolve()
  assert.deepEqual(env.saves, ['a'])
})

test('flush 立刻写并取消计时器', async (t) => {
  const env = setup(t)
  env.states.set('a', { dirty: true, saving: false, conflict: undefined })
  env.fireContent('a')
  await env.autosave.flush('a')
  env.tick(AUTOSAVE_MS)
  await Promise.resolve()
  assert.deepEqual(env.saves, ['a'])
})

test('有冲突或正在套磁盘内容时不自动写', async (t) => {
  const env = setup(t)
  env.states.set('a', { dirty: true, saving: false, conflict: { kind: 'stale' } })
  env.fireContent('a')
  env.applying.add('b')
  env.states.set('b', { dirty: true, saving: false, conflict: undefined })
  env.fireContent('b')
  env.tick(AUTOSAVE_MS)
  await Promise.resolve()
  assert.deepEqual(env.saves, [])
})

test('写出失败不会立刻重试；正文再变才再写', async (t) => {
  const env = setup(t)
  env.states.set('a', { dirty: true, saving: false, conflict: undefined })
  env.setFail()
  env.fireContent('a')
  env.tick(AUTOSAVE_MS)
  await Promise.resolve()
  assert.deepEqual(env.saves, ['a'])
  env.fireState()
  env.tick(AUTOSAVE_MS)
  await Promise.resolve()
  assert.deepEqual(env.saves, ['a'])
  env.fireContent('a')
  env.tick(AUTOSAVE_MS)
  await Promise.resolve()
  assert.deepEqual(env.saves, ['a', 'a'])
})
