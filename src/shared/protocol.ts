export const PLUGIN_NAME = 'dsh-cursor-edit-ui'

/** 界面与后台各自构建、可能不同步刷新；版本不一致时拒绝请求，而不是按旧格式猜。 */
export const PROTOCOL = 1

export const REMOTE_NAMESPACE = PLUGIN_NAME
export const WRITE_ENDPOINT = `${REMOTE_NAMESPACE}/write`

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
