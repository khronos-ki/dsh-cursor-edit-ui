import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ExternalWatch } from '../src/client/editor/external-watch.ts'
import type { WorkspaceFileWatchFrame } from '../src/client/types.ts'

const flush = (): Promise<void> => new Promise(resolve => { setTimeout(resolve, 0) })

class Feed {
  readonly frames: WorkspaceFileWatchFrame[] = []
  signal: AbortSignal | undefined
  #wake: (() => void) | undefined

  push(frame: WorkspaceFileWatchFrame): void {
    this.frames.push(frame)
    this.#wake?.()
  }

  change(version: string): void {
    this.push({ kind: 'change', change: { absolutePath: '/a.md', version } })
  }

  async *iterate(signal: AbortSignal): AsyncIterable<WorkspaceFileWatchFrame> {
    this.signal = signal
    while (!signal.aborted) {
      const frame = this.frames.shift()
      if (frame !== undefined) {
        yield frame
        continue
      }
      await new Promise<void>((resolve) => {
        this.#wake = resolve
        signal.addEventListener('abort', () => { resolve() }, { once: true })
      })
    }
  }
}

interface FakeState {
  version: string | undefined
  dirty: boolean
  saving: boolean
  phase: 'ready'
  conflict: { kind: 'stale' | 'external'; currentVersion: string | undefined } | undefined
}

function setup(options: { disk?: { text: string; version: string }; dirty?: boolean; fail?: boolean } = {}) {
  const log: string[] = []
  const feeds = new Map<string, Feed>()
  const states = new Map<string, FakeState>()
  const listeners = new Set<() => void>()
  let disk = options.disk ?? { text: 'disk', version: 'v2' }
  const emit = (): void => { for (const listener of listeners) listener() }
  const watch = new ExternalWatch({
    changes: (sessionId, path, signal) => {
      if (options.fail === true) throw new Error('no watch')
      const feed = new Feed()
      feeds.set(`${sessionId} ${path}`, feed)
      return feed.iterate(signal)
    },
    read: async (_sessionId, path) => {
      log.push(`read ${path}`)
      return { ok: true, text: disk.text, version: disk.version, absolutePath: path }
    },
    load: async () => ({}) as never,
    documents: {
      state: key => states.get(key) as never,
      subscribe: (listener) => { listeners.add(listener); return () => { listeners.delete(listener) } },
      applyDiskText: (key, _api, text, version) => {
        log.push(`apply ${key} ${text} ${version}`)
        Object.assign(states.get(key)!, { version, dirty: false, conflict: undefined })
        emit()
      },
      deferExternal: (key, _revision, currentVersion) => {
        log.push(`defer ${key} ${String(currentVersion)}`)
        states.get(key)!.conflict = { kind: 'external', currentVersion }
        emit()
      },
    },
    logger: { info: () => {}, warn: (format: unknown) => { log.push(`warn ${String(format)}`) } },
    onAbsent: (tab) => { log.push(`absent ${tab.key}`) },
  })
  const open = (key: string): void => {
    states.set(key, { version: 'v1', dirty: options.dirty ?? false, saving: false, phase: 'ready', conflict: undefined })
  }
  const patch = (key: string, value: Partial<FakeState>): void => {
    Object.assign(states.get(key)!, value)
    emit()
  }
  return {
    watch, log, feeds, states, open, patch,
    setDisk: (value: { text: string; version: string }) => { disk = value },
    feed: (sessionId = 's1', path = '/a.md') => feeds.get(`${sessionId} ${path}`)!,
  }
}

const TAB = { key: 'k', sessionId: 's1', path: '/a.md' }

test('首次就绪时核对一次磁盘；版本没变什么都不做', async () => {
  const env = setup({ disk: { text: 'same', version: 'v1' } })
  env.open('k')
  env.watch.sync([TAB])
  env.feed().push({ kind: 'ready' })
  await flush()
  assert.deepEqual(env.log, ['read /a.md'])
})

test('干净的文档收到新版本：重读并静默载入', async () => {
  const env = setup()
  env.open('k')
  env.watch.sync([TAB])
  env.feed().change('v2')
  await flush()
  assert.deepEqual(env.log, ['read /a.md', 'apply k disk v2'])
})

test('有未保存改动：不覆盖，记为外部改动', async () => {
  const env = setup({ dirty: true })
  env.open('k')
  env.watch.sync([TAB])
  env.feed().change('v2')
  await flush()
  assert.deepEqual(env.log, ['read /a.md', 'defer k v2'])
})

test('通知的版本等于已保存的版本（自己刚保存）：不读盘', async () => {
  const env = setup()
  env.open('k')
  env.watch.sync([TAB])
  env.feed().change('v1')
  await flush()
  assert.deepEqual(env.log, [])
})

test('保存进行中收到通知：等保存结束再比；正是这次保存写的版本就忽略', async () => {
  const env = setup({ dirty: true, disk: { text: 'mine', version: 'v2' } })
  env.open('k')
  env.patch('k', { saving: true })
  env.watch.sync([TAB])
  env.feed().change('v2')
  await flush()
  assert.deepEqual(env.log, [])
  env.patch('k', { saving: false, dirty: false, version: 'v2' })
  await flush()
  assert.deepEqual(env.log, [])
})

test('保存进行中收到别人的版本：保存结束后照常处理', async () => {
  const env = setup({ dirty: true, disk: { text: 'theirs', version: 'v3' } })
  env.open('k')
  env.patch('k', { saving: true })
  env.watch.sync([TAB])
  env.feed().change('v3')
  await flush()
  env.patch('k', { saving: false })
  await flush()
  assert.deepEqual(env.log, ['read /a.md', 'defer k v3'])
})

test('点过「保留我的」后，同一磁盘版本不再提示；新版本再提示', async () => {
  const env = setup({ dirty: true })
  env.open('k')
  env.watch.sync([TAB])
  env.feed().change('v2')
  await flush()
  env.patch('k', { conflict: undefined })
  env.feed().change('v2')
  await flush()
  assert.deepEqual(env.log, ['read /a.md', 'defer k v2'])
  env.setDisk({ text: 'again', version: 'v3' })
  env.feed().change('v3')
  await flush()
  assert.deepEqual(env.log, ['read /a.md', 'defer k v2', 'read /a.md', 'defer k v3'])
})

test('干净的文档被删掉：通知上层收掉标签，不留上次正文', async () => {
  const env = setup()
  env.open('k')
  env.watch.sync([TAB])
  env.feed().push({ kind: 'change', change: { absolutePath: '/a.md', absent: true } })
  await flush()
  assert.deepEqual(env.log, ['absent k'])
})

test('有未保存改动时文件被删掉：不动正文', async () => {
  const env = setup({ dirty: true })
  env.open('k')
  env.watch.sync([TAB])
  env.feed().push({ kind: 'change', change: { absolutePath: '/a.md', absent: true } })
  await flush()
  assert.deepEqual(env.log, [])
})

test('标签关闭或换会话：中止订阅，之后的通知不再处理', async () => {
  const env = setup()
  env.open('k')
  env.watch.sync([TAB])
  const feed = env.feed()
  env.watch.sync([{ key: 'k2', sessionId: 's2', path: '/b.md' }])
  assert.equal(feed.signal?.aborted, true)
  assert.equal(env.feed('s2', '/b.md').signal?.aborted, false)
  env.watch.dispose()
  assert.equal(env.feed('s2', '/b.md').signal?.aborted, true)
})

test('同一组标签再次同步不重复订阅', () => {
  const env = setup()
  env.open('k')
  env.watch.sync([TAB])
  const feed = env.feed()
  env.watch.sync([TAB])
  assert.equal(env.feed(), feed)
  assert.equal(feed.signal?.aborted, false)
})

test('同一标签换到另一会话：停掉旧订阅，用新会话再订', () => {
  const env = setup()
  env.open('k')
  env.watch.sync([TAB])
  const old = env.feed()
  env.watch.sync([{ key: 'k', sessionId: 's2', path: '/a.md' }])
  assert.equal(old.signal?.aborted, true)
  assert.equal(env.feed('s2', '/a.md').signal?.aborted, false)
})

test('订阅失败只记日志', async () => {
  const env = setup({ fail: true })
  env.open('k')
  env.watch.sync([TAB])
  await flush()
  assert.equal(env.log.length, 1)
  assert.match(env.log[0]!, /^warn /)
})

test('drop 临时退订指定标签，sync 后按当前标签恢复订阅', () => {
  const env = setup()
  env.open('k')
  env.open('k2')
  const tab2 = { key: 'k2', sessionId: 's1', path: '/b.md' }
  env.watch.sync([TAB, tab2])
  const firstA = env.feed('s1', '/a.md')
  const firstB = env.feed('s1', '/b.md')
  env.watch.drop(['k'])
  assert.equal(firstA.signal?.aborted, true)
  assert.equal(firstB.signal?.aborted, false)
  env.watch.sync([TAB, tab2])
  assert.notEqual(env.feed('s1', '/a.md'), firstA)
  assert.equal(env.feed('s1', '/a.md').signal?.aborted, false)
  assert.equal(env.feed('s1', '/b.md'), firstB)
})
