import { lstat, mkdir, realpath, rename, rm, writeFile } from 'node:fs/promises'
import type { BigIntStats } from 'node:fs'
import { tmpdir } from 'node:os'
import * as nodePath from 'node:path'
import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'
import type { HostServices, SandboxExecutionPolicyLike } from '../host-types.ts'
import { containedPath } from '../shared/paths.ts'
import { parseFsRequest, type FsFailureCode } from '../shared/protocol.ts'
import { closeMediaStreamsUnder } from './media.ts'

declare module '@deepseek-ai/dsh-typert-protocol/types' {
  interface RemoteErrorDetailsMap {
    'exists': {}
    'fs-failed': {}
  }
}

export type FsOpsServices = Pick<HostServices, 'sessions' | 'sandboxPolicy' | 'logger'>

export interface FsOpsOptions {
  /** `workspace-write` 下与 dsh 一样放行的临时目录；测试里换掉，好验证工作目录之外被拒。 */
  readonly tempRoots?: readonly string[]
}

const CASE_INSENSITIVE = process.platform === 'win32'

function fail(code: FsFailureCode, message: string): RemoteError {
  return new RemoteError(code, message, {})
}

function errnoOf(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null || !('code' in error)) return undefined
  const { code } = error as { readonly code?: unknown }
  return typeof code === 'string' ? code : undefined
}

function comparable(path: string): string {
  const resolved = nodePath.resolve(path)
  return CASE_INSENSITIVE ? resolved.toLowerCase() : resolved
}

/** `path` 是 `root` 本身或在它下面。 */
export function isUnder(path: string, root: string): boolean {
  const target = comparable(path)
  const base = comparable(root)
  if (target === base) return true
  return target.startsWith(base.endsWith(nodePath.sep) ? base : base + nodePath.sep)
}

async function canonical(path: string): Promise<string> {
  try { return await realpath(path) } catch { return nodePath.resolve(path) }
}

/** 最近的已存在祖先换成真实路径再接上其余段；最后一段不跟随链接（删的是链接本身）。 */
async function physicalPath(absolute: string): Promise<string> {
  const rest = [nodePath.basename(absolute)]
  let dir = nodePath.dirname(absolute)
  for (;;) {
    try {
      return nodePath.join(await realpath(dir), ...rest)
    } catch {
      const up = nodePath.dirname(dir)
      if (up === dir) return absolute
      rest.unshift(nodePath.basename(dir))
      dir = up
    }
  }
}

/**
 * 与 dsh 文件服务写盘前的沙箱判断一致：只读模式全拒；完全访问全放；
 * 工作区写入只放行工作区根、额外可写目录与系统临时目录。
 */
export async function sandboxAllows(
  policy: SandboxExecutionPolicyLike,
  absolute: string,
  tempRoots: readonly string[] = ['/tmp', tmpdir()],
): Promise<boolean> {
  if (policy.mode === 'danger-full-access') return true
  if (policy.mode !== 'workspace-write') return false
  const roots = await Promise.all([policy.workspaceRoot, ...(policy.additionalWritableRoots ?? []), ...tempRoots].map(canonical))
  const physical = await physicalPath(absolute)
  return roots.some(root => isUnder(physical, root))
}

async function lstatIfPresent(path: string): Promise<BigIntStats | undefined> {
  try {
    return await lstat(path, { bigint: true })
  } catch (error) {
    if (errnoOf(error) === 'ENOENT') return undefined
    throw error
  }
}

function sameEntry(a: BigIntStats, b: BigIntStats, pathA: string, pathB: string): boolean {
  if (a.ino !== 0n && b.ino !== 0n) return a.ino === b.ino && a.dev === b.dev
  return comparable(pathA) === comparable(pathB)
}

const RETRY_CODES = new Set(['EPERM', 'EBUSY', 'EACCES'])
const RETRY_DELAY_MS = 30
const RETRY_TRIES = 6

/** Windows 下客户端刚退订 `changes` 时，后台 chokidar 关闭目录句柄是异步的；短暂重试等句柄释放。 */
async function retryTransient(fn: () => Promise<void>): Promise<void> {
  for (let i = 0; ; i++) {
    try {
      await fn()
      return
    } catch (error) {
      const code = errnoOf(error)
      if (i >= RETRY_TRIES || code === undefined || !RETRY_CODES.has(code)) throw error
      await new Promise<void>(resolve => { setTimeout(resolve, RETRY_DELAY_MS) })
    }
  }
}

async function moveEntry(source: string, target: string, op: 'rename' | 'move'): Promise<void> {
  if (op === 'rename' && comparable(nodePath.dirname(source)) !== comparable(nodePath.dirname(target))) {
    throw fail('bad-request', 'rename keeps the parent folder; use move')
  }
  const from = await lstatIfPresent(source)
  if (from === undefined) throw fail('not-found', `nothing at "${source}"`)
  const existing = await lstatIfPresent(target)
  // 只改大小写（Windows 上同一个文件）不算重名。
  const same = existing !== undefined && sameEntry(from, existing, source, target)
  if (existing !== undefined && !same) throw fail('exists', `"${target}" already exists`)
  if (!same && from.isDirectory() && isUnder(target, source)) throw fail('bad-request', 'cannot move a folder into itself')
  if (source === target) return
  await retryTransient(() => {
    closeMediaStreamsUnder(source)
    return rename(source, target)
  })
}

function failureOf(error: unknown): RemoteError {
  const errno = errnoOf(error)
  const message = error instanceof Error ? error.message : String(error)
  if (errno === 'ENOENT' || errno === 'ENOTDIR') return fail('not-found', message)
  if (errno === 'EEXIST' || errno === 'ENOTEMPTY') return fail('exists', message)
  return fail('fs-failed', message)
}

/**
 * 新建文件 / 文件夹、重命名、移动、删除。dsh 的文件服务只管普通文件、没有建目录，
 * 这里直接用 node:fs，路径校验与沙箱判断和写文件一致。删除是永久的（见 `FS_DELETE_TO_TRASH`）。
 */
export async function runFsOp(services: FsOpsServices, args: unknown, options: FsOpsOptions = {}): Promise<void> {
  const parsed = parseFsRequest(args)
  if (!parsed.ok) throw fail('bad-request', parsed.message)
  const { sessionId, op, path, to } = parsed.value
  const session = services.sessions.get(sessionId)
  const cwd = session?.header.cwd
  if (session === undefined || cwd === undefined) {
    throw fail('bad-request', `session "${sessionId}" is not live or has no working directory`)
  }
  const source = containedPath(cwd, path, nodePath)
  if (source === undefined) throw fail('sandbox', `"${path}" is outside the session working directory`)
  const target = to === undefined ? undefined : containedPath(cwd, to, nodePath)
  if (to !== undefined && target === undefined) throw fail('sandbox', `"${to}" is outside the session working directory`)
  const policy = services.sandboxPolicy.resolve({ session })
  for (const absolute of target === undefined ? [source] : [source, target]) {
    if (!await sandboxAllows(policy, absolute, options.tempRoots)) {
      throw fail('sandbox', `the session sandbox (${policy.mode}) does not allow changing "${absolute}"`)
    }
  }
  try {
    if (op === 'create') await writeFile(source, '', { flag: 'wx' })
    else if (op === 'mkdir') await mkdir(source)
    else if (op === 'delete') {
      if (await lstatIfPresent(source) === undefined) throw fail('not-found', `nothing at "${source}"`)
      await retryTransient(() => {
        closeMediaStreamsUnder(source)
        return rm(source, { recursive: true })
      })
    } else if (target !== undefined) await moveEntry(source, target, op)
  } catch (error) {
    if (error instanceof RemoteError) throw error
    const failure = failureOf(error)
    services.logger.warn('dsh-cursor-edit-ui: %s %s 失败（%s）：%s', op, source, failure.code, failure.message)
    throw failure
  }
}
