import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, watch, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import type { SandboxExecutionPolicyLike } from '../src/host-types.ts'
import { isUnder, runFsOp, sandboxAllows, type FsOpsServices } from '../src/routes/fs-ops.ts'
import { parseFsRequest } from '../src/shared/protocol.ts'

const scratch = mkdtempSync(join(tmpdir(), 'cui-fs-'))
after(() => { rmSync(scratch, { recursive: true, force: true }) })

let counter = 0
function workspace(): string {
  const dir = join(scratch, `w${String(counter++)}`)
  mkdirSync(dir)
  return dir
}

function services(cwd: string, mode: SandboxExecutionPolicyLike['mode'] = 'workspace-write', workspaceRoot = cwd): FsOpsServices {
  return {
    sessions: { get: id => id === 's1' ? { header: { cwd } } : undefined },
    sandboxPolicy: { resolve: () => ({ mode, workspaceRoot }) },
    logger: { info: () => {}, warn: () => {} },
  }
}

const NO_TEMP = { tempRoots: [] }

async function codeOf(promise: Promise<unknown>): Promise<string | undefined> {
  try {
    await promise
    return undefined
  } catch (error) {
    return (error as { code?: string }).code
  }
}

const op = (cwd: string, body: Record<string, unknown>, svc = services(cwd)): Promise<void> =>
  runFsOp(svc, { protocol: 1, sessionId: 's1', ...body }, NO_TEMP)

test('请求校验：未知 op、rename 缺 to、协议不对都拒绝', () => {
  assert.equal(parseFsRequest({ protocol: 1, sessionId: 's', op: 'chmod', path: 'a' }).ok, false)
  assert.equal(parseFsRequest({ protocol: 1, sessionId: 's', op: 'rename', path: 'a' }).ok, false)
  assert.equal(parseFsRequest({ protocol: 2, sessionId: 's', op: 'create', path: 'a' }).ok, false)
  assert.deepEqual(parseFsRequest({ protocol: 1, sessionId: 's', op: 'delete', path: 'a', to: 'b' }),
    { ok: true, value: { protocol: 1, sessionId: 's', op: 'delete', path: 'a' } })
})

test('新建空文件与文件夹；已存在返回 exists', async () => {
  const cwd = workspace()
  await op(cwd, { op: 'create', path: 'a.md' })
  await op(cwd, { op: 'mkdir', path: 'docs' })
  assert.deepEqual(readdirSync(cwd).sort(), ['a.md', 'docs'])
  assert.equal(await codeOf(op(cwd, { op: 'create', path: 'a.md' })), 'exists')
  assert.equal(await codeOf(op(cwd, { op: 'mkdir', path: 'docs' })), 'exists')
  assert.equal(await codeOf(op(cwd, { op: 'create', path: 'docs' })), 'exists')
})

test('父目录不存在返回 not-found', async () => {
  const cwd = workspace()
  assert.equal(await codeOf(op(cwd, { op: 'create', path: 'nope/a.md' })), 'not-found')
  assert.equal(await codeOf(op(cwd, { op: 'delete', path: 'ghost.md' })), 'not-found')
  assert.equal(await codeOf(op(cwd, { op: 'rename', path: 'ghost.md', to: 'b.md' })), 'not-found')
})

test('重命名与移动；目标已存在返回 exists，原文件不动', async () => {
  const cwd = workspace()
  writeFileSync(join(cwd, 'a.md'), 'A')
  writeFileSync(join(cwd, 'b.md'), 'B')
  mkdirSync(join(cwd, 'docs'))
  assert.equal(await codeOf(op(cwd, { op: 'rename', path: 'a.md', to: 'b.md' })), 'exists')
  await op(cwd, { op: 'rename', path: 'a.md', to: 'c.md' })
  await op(cwd, { op: 'move', path: 'c.md', to: 'docs/c.md' })
  assert.deepEqual(readdirSync(cwd).sort(), ['b.md', 'docs'])
  assert.deepEqual(readdirSync(join(cwd, 'docs')), ['c.md'])
  assert.equal(await codeOf(op(cwd, { op: 'rename', path: 'b.md', to: 'docs/b.md' })), 'bad-request')
})

test('只改大小写不算重名', async () => {
  const cwd = workspace()
  writeFileSync(join(cwd, 'note.md'), 'x')
  await op(cwd, { op: 'rename', path: 'note.md', to: 'Note.md' })
  assert.deepEqual(readdirSync(cwd), ['Note.md'])
})

test('文件夹不能移进自己或子目录', async () => {
  const cwd = workspace()
  mkdirSync(join(cwd, 'vol', 'inner'), { recursive: true })
  assert.equal(await codeOf(op(cwd, { op: 'move', path: 'vol', to: 'vol/inner/vol' })), 'bad-request')
  assert.equal(await codeOf(op(cwd, { op: 'move', path: 'vol', to: 'vol/vol' })), 'bad-request')
  assert.ok(existsSync(join(cwd, 'vol', 'inner')))
})

test('删除文件夹连同内容', async () => {
  const cwd = workspace()
  mkdirSync(join(cwd, 'vol', 'inner'), { recursive: true })
  writeFileSync(join(cwd, 'vol', 'inner', 'a.md'), 'x')
  await op(cwd, { op: 'delete', path: 'vol' })
  assert.deepEqual(readdirSync(cwd), [])
})

test('工作目录外、工作目录本身、点段一律 sandbox', async () => {
  const cwd = workspace()
  assert.equal(await codeOf(op(cwd, { op: 'create', path: join(scratch, 'outside.md') })), 'sandbox')
  assert.equal(await codeOf(op(cwd, { op: 'delete', path: cwd })), 'sandbox')
  assert.equal(await codeOf(op(cwd, { op: 'create', path: '../x.md' })), 'sandbox')
  writeFileSync(join(cwd, 'a.md'), 'x')
  assert.equal(await codeOf(op(cwd, { op: 'move', path: 'a.md', to: join(scratch, 'a.md') })), 'sandbox')
  assert.ok(existsSync(join(cwd, 'a.md')))
})

test('会话沙箱：只读全拒；工作区写入只认工作区根；完全访问放行', async () => {
  const cwd = workspace()
  assert.equal(await codeOf(op(cwd, { op: 'create', path: 'a.md' }, services(cwd, 'read-only'))), 'sandbox')
  const other = workspace()
  assert.equal(await codeOf(op(cwd, { op: 'mkdir', path: 'd' }, services(cwd, 'workspace-write', other))), 'sandbox')
  await op(cwd, { op: 'mkdir', path: 'd' }, services(cwd, 'danger-full-access', other))
  assert.deepEqual(readdirSync(cwd), ['d'])
})

test('沙箱判断：额外可写目录与临时目录放行，前缀相同的兄弟目录不算', async () => {
  const root = workspace()
  const extra = workspace()
  const policy: SandboxExecutionPolicyLike = { mode: 'workspace-write', workspaceRoot: root, additionalWritableRoots: [extra] }
  assert.equal(await sandboxAllows(policy, join(root, 'new', 'a.md'), []), true)
  assert.equal(await sandboxAllows(policy, join(extra, 'a.md'), []), true)
  assert.equal(await sandboxAllows(policy, `${root}-sibling${join('/', 'a.md')}`, []), false)
  assert.equal(await sandboxAllows(policy, join(scratch, 'x.md'), [scratch]), true)
  assert.equal(isUnder(join(root, 'a'), root), true)
  assert.equal(isUnder(`${root}x`, root), false)
})

test('失败的 details 是对象：dsh 客户端拒收 undefined', async () => {
  const cwd = workspace()
  await assert.rejects(op(cwd, { op: 'delete', path: 'ghost.md' }), (error: { details?: unknown }) => {
    assert.deepEqual(error.details, {})
    return true
  })
})

test('没有这个会话返回 bad-request', async () => {
  const cwd = workspace()
  assert.equal(await codeOf(runFsOp(services(cwd), { protocol: 1, sessionId: 'nope', op: 'create', path: 'a.md' }, NO_TEMP)), 'bad-request')
})

test('子目录监听句柄正在异步释放时，重命名父文件夹会短暂重试直至成功', async () => {
  const cwd = workspace()
  const inner = join(cwd, 'vol', 'inner')
  mkdirSync(inner, { recursive: true })
  const watcher = watch(inner)
  setTimeout(() => { watcher.close() }, 30)
  try {
    await op(cwd, { op: 'rename', path: 'vol', to: '1.vol' })
    assert.ok(existsSync(join(cwd, '1.vol', 'inner')))
  } finally {
    watcher.close()
  }
})
