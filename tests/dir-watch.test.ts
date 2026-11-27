import assert from 'node:assert/strict'
import { test } from 'node:test'
import { TreeDirWatch } from '../src/client/explorer/dir-watch.ts'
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

function setup() {
  const feeds = new Map<string, Feed>()
  const invalidated: string[] = []
  const absents: string[] = []
  const log: string[] = []
  const watch = new TreeDirWatch({
    changes: (sessionId, path, signal) => {
      const key = `${sessionId} ${path}`
      const feed = new Feed()
      feeds.set(key, feed)
      return feed.iterate(signal)
    },
    onInvalidate: dir => { invalidated.push(dir) },
    onAbsent: dir => { absents.push(dir) },
    logger: {
      info: (format) => { log.push(`info ${String(format)}`) },
      warn: (format) => { log.push(`warn ${String(format)}`) },
    },
  })
  return { watch, feeds, invalidated, absents, log }
}

test('按相对键订阅绝对路径；同样的目录再 sync 不重开', async () => {
  const env = setup()
  env.watch.sync({ sessionId: 's1', root: '/book', dirs: ['', 'vol'] })
  await flush()
  assert.ok(env.feeds.has('s1 /book'))
  assert.ok(env.feeds.has('s1 /book/vol'))
  const rootSignal = env.feeds.get('s1 /book')!.signal
  env.watch.sync({ sessionId: 's1', root: '/book', dirs: ['', 'vol'] })
  await flush()
  assert.equal(env.feeds.get('s1 /book')!.signal, rootSignal)
  assert.equal(rootSignal?.aborted, false)
  env.watch.dispose()
})

test('收起目录就退订；换会话或换根全部重开', async () => {
  const env = setup()
  env.watch.sync({ sessionId: 's1', root: '/book', dirs: ['', 'vol'] })
  await flush()
  const volSignal = env.feeds.get('s1 /book/vol')!.signal
  env.watch.sync({ sessionId: 's1', root: '/book', dirs: [''] })
  await flush()
  assert.equal(volSignal?.aborted, true)
  assert.equal(env.feeds.has('s1 /book/vol') && env.feeds.get('s1 /book/vol')!.signal === volSignal, true)

  const rootSignal = env.feeds.get('s1 /book')!.signal
  env.watch.sync({ sessionId: 's2', root: '/book', dirs: [''] })
  await flush()
  assert.equal(rootSignal?.aborted, true)
  assert.ok(env.feeds.has('s2 /book'))
  env.watch.dispose()
})

test('ready 和 change 都通知重列，不按 version 跳过；absent 走另一路', async () => {
  const env = setup()
  env.watch.sync({ sessionId: 's1', root: '/book', dirs: ['', 'vol'] })
  await flush()
  env.feeds.get('s1 /book')!.push({ kind: 'ready' })
  env.feeds.get('s1 /book')!.push({ kind: 'change', change: { absolutePath: '/book', version: 'v1' } })
  env.feeds.get('s1 /book')!.push({ kind: 'change', change: { absolutePath: '/book', version: 'v1' } })
  env.feeds.get('s1 /book/vol')!.push({ kind: 'change', change: { absolutePath: '/book/vol', absent: true } })
  await flush()
  assert.deepEqual(env.invalidated, ['', '', ''])
  assert.deepEqual(env.absents, ['vol'])
  env.watch.dispose()
})

test('订阅失败只记日志、不自己打转', async () => {
  let attempts = 0
  const log: string[] = []
  const watch = new TreeDirWatch({
    changes: () => {
      attempts += 1
      throw new Error('watch-unsupported')
    },
    onInvalidate: () => {},
    onAbsent: () => {},
    logger: { info: () => {}, warn: (format) => { log.push(String(format)) } },
  })
  watch.sync({ sessionId: 's1', root: '/book', dirs: [''] })
  await flush()
  await flush()
  assert.equal(attempts, 1)
  assert.equal(log.length, 1)
  watch.dispose()
})
