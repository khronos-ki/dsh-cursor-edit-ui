export const PLUGIN_NAME = 'dsh-cursor-edit-ui'

/** 界面与后台各自构建、可能不同步刷新；版本不一致时拒绝请求，而不是按旧格式猜。 */
export const PROTOCOL = 1

export const REMOTE_NAMESPACE = PLUGIN_NAME
export const WRITE_ENDPOINT = `${REMOTE_NAMESPACE}/write`
export const CURRENT_ENDPOINT = `${REMOTE_NAMESPACE}/current`

/** Monaco `min/vs` 目录挂在这个前缀下，以 `/` 结尾。 */
export const ASSET_PREFIX = `/${PLUGIN_NAME}/vs/`

export const MAX_WRITE_BYTES = 8 * 1024 * 1024

export interface WriteRequest {
  readonly protocol: typeof PROTOCOL
  readonly sessionId: string
  /** 宿主上的绝对路径，或相对会话工作目录的路径。 */
  readonly path: string
  readonly text: string
  /** 编辑器载入时的磁盘版本；磁盘版本已变则拒绝写入。 */
  readonly baseVersion: string
}

export interface WriteResult {
  readonly version: string
}

export type WriteFailureCode =
  | 'bad-request'
  | 'sandbox'
  | 'stale-version'
  | 'not-found'
  | 'not-regular-file'
  | 'too-large'
  | 'write-failed'

/** `stale-version` 失败的 details：用户选「仍然覆盖」时以它为新的 baseVersion 重试。 */
export interface StaleVersionDetails {
  readonly currentVersion: string | undefined
}

export type Parsed<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly message: string }

function nonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value !== ''
}

export const FS_ENDPOINT = `${REMOTE_NAMESPACE}/fs`
export const REVEAL_ENDPOINT = `${REMOTE_NAMESPACE}/reveal`

export type FsOp = 'create' | 'mkdir' | 'rename' | 'move' | 'delete'

const FS_OPS: readonly FsOp[] = ['create', 'mkdir', 'rename', 'move', 'delete']

/**
 * dsh 后台的文件服务没有回收站，Node 也没有：删除是永久的。
 * 界面不弹确认，直接删；以后后台能进回收站时改这里。
 */
export const FS_DELETE_TO_TRASH = false

export interface FsRequest {
  readonly protocol: typeof PROTOCOL
  readonly sessionId: string
  readonly op: FsOp
  /** 宿主上的绝对路径，或相对会话工作目录的路径。 */
  readonly path: string
  /** `rename` / `move` 的目标完整路径，规则同 `path`。 */
  readonly to?: string
}

export type FsFailureCode = 'bad-request' | 'exists' | 'sandbox' | 'not-found' | 'fs-failed'

export function parseFsRequest(value: unknown): Parsed<FsRequest> {
  if (typeof value !== 'object' || value === null) return { ok: false, message: 'request must be an object' }
  const { protocol, sessionId, op, path, to } = value as Record<string, unknown>
  if (protocol !== PROTOCOL) {
    return { ok: false, message: `protocol ${String(protocol)} is not supported (expected ${String(PROTOCOL)}); reload the page` }
  }
  if (!nonEmptyString(sessionId)) return { ok: false, message: 'sessionId must be a non-empty string' }
  if (!FS_OPS.includes(op as FsOp)) return { ok: false, message: `op must be one of ${FS_OPS.join(', ')}` }
  if (!nonEmptyString(path)) return { ok: false, message: 'path must be a non-empty string' }
  const fsOp = op as FsOp
  if (fsOp !== 'rename' && fsOp !== 'move') return { ok: true, value: { protocol, sessionId, op: fsOp, path } }
  if (!nonEmptyString(to)) return { ok: false, message: `${fsOp} needs a non-empty "to"` }
  return { ok: true, value: { protocol, sessionId, op: fsOp, path, to } }
}

export interface RevealRequest {
  readonly protocol: typeof PROTOCOL
  readonly sessionId: string
  /** 宿主上的绝对路径，或相对会话工作目录的路径。 */
  readonly path: string
}

export function parseRevealRequest(value: unknown): Parsed<RevealRequest> {
  if (typeof value !== 'object' || value === null) return { ok: false, message: 'request must be an object' }
  const { protocol, sessionId, path } = value as Record<string, unknown>
  if (protocol !== PROTOCOL) {
    return { ok: false, message: `protocol ${String(protocol)} is not supported (expected ${String(PROTOCOL)}); reload the page` }
  }
  if (!nonEmptyString(sessionId)) return { ok: false, message: 'sessionId must be a non-empty string' }
  if (!nonEmptyString(path)) return { ok: false, message: 'path must be a non-empty string' }
  return { ok: true, value: { protocol, sessionId, path } }
}

export interface CurrentRequest {
  readonly protocol: typeof PROTOCOL
  readonly sessionId: string
  /** 相对工作目录；空串表示该目录不再显示文本文件。 */
  readonly relative: string
  /** 系统提示文案语言；清空时可为空。 */
  readonly locale: string
}

export function parseCurrentRequest(value: unknown): Parsed<CurrentRequest> {
  if (typeof value !== 'object' || value === null) return { ok: false, message: 'request must be an object' }
  const { protocol, sessionId, relative, locale } = value as Record<string, unknown>
  if (protocol !== PROTOCOL) {
    return { ok: false, message: `protocol ${String(protocol)} is not supported (expected ${String(PROTOCOL)}); reload the page` }
  }
  if (!nonEmptyString(sessionId)) return { ok: false, message: 'sessionId must be a non-empty string' }
  if (relative !== undefined && typeof relative !== 'string') return { ok: false, message: 'relative must be a string' }
  if (locale !== undefined && typeof locale !== 'string') return { ok: false, message: 'locale must be a string' }
  return { ok: true, value: { protocol, sessionId, relative: relative ?? '', locale: locale ?? '' } }
}

export function parseWriteRequest(value: unknown): Parsed<WriteRequest> {
  if (typeof value !== 'object' || value === null) return { ok: false, message: 'request must be an object' }
  const { protocol, sessionId, path, text, baseVersion } = value as Record<string, unknown>
  if (protocol !== PROTOCOL) {
    return { ok: false, message: `protocol ${String(protocol)} is not supported (expected ${String(PROTOCOL)}); reload the page` }
  }
  if (!nonEmptyString(sessionId)) return { ok: false, message: 'sessionId must be a non-empty string' }
  if (!nonEmptyString(path)) return { ok: false, message: 'path must be a non-empty string' }
  if (typeof text !== 'string') return { ok: false, message: 'text must be a string' }
  if (!nonEmptyString(baseVersion)) return { ok: false, message: 'baseVersion must be a non-empty string' }
  return { ok: true, value: { protocol, sessionId, path, text, baseVersion } }
}
