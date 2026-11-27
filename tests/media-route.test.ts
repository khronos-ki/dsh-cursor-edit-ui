import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { handleMediaRequest } from '../src/routes/media.ts'
import type { RequestLike, ResponseLike } from '../src/host-types.ts'

class FakeRes implements ResponseLike {
  status = 0
  headers: Record<string, string | number> = {}
  chunks: Buffer[] = []
  writeHead(status: number, headers?: Readonly<Record<string, string | number>>): void {
    this.status = status
    this.headers = { ...headers }
  }
  write(chunk: Uint8Array): boolean {
    this.chunks.push(Buffer.from(chunk))
    return true
  }
  end(body?: string | Uint8Array): void {
    if (body !== undefined) this.chunks.push(typeof body === 'string' ? Buffer.from(body) : Buffer.from(body))
  }
  body(): Buffer {
    return Buffer.concat(this.chunks)
  }
}

function services(cwd: string, rejection?: 401 | 403) {
  return {
    sessions: { get: (id: string) => id === 's1' ? { header: { cwd } } : undefined },
    connection: { requestRejection: () => rejection },
    logger: { info() {}, warn() {} },
  }
}

async function withClip<T>(run: (file: string, dir: string) => Promise<T>): Promise<T> {
  const dir = await mkdtemp(join(tmpdir(), 'cui-media-'))
  const file = join(dir, 'clip.mp4')
  await writeFile(file, Buffer.alloc(1000, 7))
  try {
    return await run(file, dir)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

test('未登录 401，会话外 400，工作目录外 403', async () => {
  await withClip(async (file, dir) => {
    const unauthorized = new FakeRes()
    await handleMediaRequest(services(dir, 401), {
      method: 'GET',
      url: `/dsh-cursor-edit-ui/media?sessionId=s1&path=${encodeURIComponent(file)}`,
      headers: {},
    }, unauthorized)
    assert.equal(unauthorized.status, 401)

    const noSession = new FakeRes()
    await handleMediaRequest(services(dir), {
      method: 'GET',
      url: `/dsh-cursor-edit-ui/media?sessionId=gone&path=${encodeURIComponent(file)}`,
      headers: {},
    }, noSession)
    assert.equal(noSession.status, 400)

    const outside = new FakeRes()
    await handleMediaRequest(services(dir), {
      method: 'GET',
      url: `/dsh-cursor-edit-ui/media?sessionId=s1&path=${encodeURIComponent(join(tmpdir(), 'other.mp4'))}`,
      headers: {},
    }, outside)
    assert.equal(outside.status, 403)
  })
})

test('非媒体后缀 404，不按段读盘', async () => {
  await withClip(async (_file, dir) => {
    const res = new FakeRes()
    await handleMediaRequest(services(dir), {
      method: 'GET',
      url: `/dsh-cursor-edit-ui/media?sessionId=s1&path=${encodeURIComponent(join(dir, 'secret.md'))}`,
      headers: {},
    }, res)
    assert.equal(res.status, 404)
  })
})

test('GET 按 Range 返回 206 分片', async () => {
  await withClip(async (file, dir) => {
    const res = new FakeRes()
    await handleMediaRequest(services(dir), {
      method: 'GET',
      url: `/dsh-cursor-edit-ui/media?sessionId=s1&path=${encodeURIComponent(file)}`,
      headers: { range: 'bytes=0-9' },
    }, res)
    assert.equal(res.status, 206)
    assert.equal(res.headers['content-type'], 'video/mp4')
    assert.equal(res.headers['content-range'], 'bytes 0-9/1000')
    assert.equal(res.body().length, 10)
    assert.equal(res.body()[0], 7)
  })
})

test('HEAD 只给头不给体', async () => {
  await withClip(async (file, dir) => {
    const res = new FakeRes()
    await handleMediaRequest(services(dir), {
      method: 'HEAD',
      url: `/dsh-cursor-edit-ui/media?sessionId=s1&path=${encodeURIComponent(file)}`,
      headers: {},
    } satisfies RequestLike, res)
    assert.equal(res.status, 200)
    assert.equal(res.headers['content-length'], 1000)
    assert.equal(res.body().length, 0)
  })
})
