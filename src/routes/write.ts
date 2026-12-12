import * as nodePath from 'node:path'
import { bindTypertRemote, Remote, RemoteError } from '@deepseek-ai/dsh-typert-protocol'
import { applyCurrentFile, CurrentFileStore } from '../current-file.ts'
import type { FsTargetLike, HostServices } from '../host-types.ts'
import { containedPath } from '../shared/paths.ts'
import { runFsOp } from './fs-ops.ts'
import { runReveal } from './reveal.ts'
import {
  MAX_WRITE_BYTES,
  parseWriteRequest,
  REMOTE_NAMESPACE,
  type StaleVersionDetails,
  type WriteFailureCode,
  type WriteResult,
} from '../shared/protocol.ts'

// dsh 客户端只接受对象 details（`undefined` 会被当成坏响应，界面只拿到 transport 错误）。
declare module '@deepseek-ai/dsh-typert-protocol/types' {
  interface RemoteErrorDetailsMap {
    'bad-request': {}
    'sandbox': {}
    'stale-version': StaleVersionDetails
    'not-found': {}
    'not-regular-file': {}
    'too-large': {}
    'write-failed': {}
  }
}

const FAILURE_BY_FS_CODE: Readonly<Record<string, WriteFailureCode>> = {
  FS_STALE_VERSION: 'stale-version',
  FS_NOT_FOUND: 'not-found',
  FS_NOT_REGULAR_FILE: 'not-regular-file',
  FS_TOO_LARGE: 'too-large',
  FS_PERMISSION_DENIED: 'sandbox',
  FS_SANDBOX_DENIED: 'sandbox',
}

function fsCodeOf(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null || !('code' in error)) return undefined
  const { code } = error as { readonly code?: unknown }
  return typeof code === 'string' ? code : undefined
}

function fail(code: Exclude<WriteFailureCode, 'stale-version'>, message: string): RemoteError {
  return new RemoteError(code, message, {})
}

/**
 * 经 dsh 的 `/api` 通道暴露给本插件界面部分的服务。
 *
 * 第三方插件没有 Typert 生成步骤，Gateway 按方法源码推断参数名作为 wire 字段，
 * 所以每个方法只收一个名为 `args` 的对象，界面以 `{ args: { args: payload } }` 调用。
 */
export class EditRemoteService {
  readonly typertRemote = bindTypertRemote(this, REMOTE_NAMESPACE)
  readonly #services: HostServices
  readonly #currentFiles: CurrentFileStore

  constructor(services: HostServices, currentFiles: CurrentFileStore) {
    this.#services = services
    this.#currentFiles = currentFiles
  }

  @Remote('write')
  async write(args: unknown): Promise<WriteResult> {
    const parsed = parseWriteRequest(args)
    if (!parsed.ok) throw fail('bad-request', parsed.message)
    const { sessionId, path, text, baseVersion } = parsed.value
    if (Buffer.byteLength(text, 'utf8') > MAX_WRITE_BYTES) {
      throw fail('too-large', `text exceeds the ${String(MAX_WRITE_BYTES)} byte write limit`)
    }
    const { fs, sessions, sandboxPolicy, logger } = this.#services
    const session = sessions.get(sessionId)
    const cwd = session?.header.cwd
    if (session === undefined || cwd === undefined) {
      throw fail('bad-request', `session "${sessionId}" is not live or has no working directory`)
    }
    const absolute = containedPath(cwd, path, nodePath)
    if (absolute === undefined) throw fail('sandbox', `"${path}" is outside the session working directory`)
    const entry = await fs.lstat(absolute)
    if (entry === undefined) throw fail('not-found', `no file at "${absolute}"`)
    if (entry.type !== 'file') throw fail('not-regular-file', `"${absolute}" is a ${entry.type}, not a regular file`)

    let target: FsTargetLike | undefined
    try {
      target = await fs.resolve(absolute)
      const outcome = await fs.writeText(
        target,
        text,
        { kind: 'replaceIfVersion', version: baseVersion },
        undefined,
        sandboxPolicy.resolve({ session }),
      )
      return { version: outcome.version }
    } catch (error) {
      const fsCode = fsCodeOf(error)
      const code = (fsCode === undefined ? undefined : FAILURE_BY_FS_CODE[fsCode]) ?? 'write-failed'
      const message = error instanceof Error ? error.message : String(error)
      if (code !== 'stale-version') {
        logger.warn('dsh-cursor-edit-ui: 写入 %s 失败（%s）：%s', absolute, fsCode ?? 'unknown', message)
        throw fail(code, message)
      }
      const current = target === undefined ? undefined : await fs.stat(target).catch(() => undefined)
      const details: StaleVersionDetails = { currentVersion: current?.version }
      throw new RemoteError(code, message, details)
    }
  }

  @Remote('fs')
  async fs(args: unknown): Promise<void> {
    await runFsOp(this.#services, args)
  }

  @Remote('reveal')
  async reveal(args: unknown): Promise<void> {
    await runReveal(this.#services, args)
  }

  @Remote('current')
  async current(args: unknown): Promise<void> {
    await applyCurrentFile(this.#services, this.#currentFiles, args)
  }
}
