import { WRITE_ENDPOINT, type StaleVersionDetails, type WriteRequest, type WriteResult } from '../../shared/protocol.ts'
import type { ConnectionService, Translate, WorkspaceFilesRemote } from '../types.ts'

export type ReadOutcome =
  | { readonly ok: true; readonly text: string; readonly version: string; readonly absolutePath: string }
  | { readonly ok: false; readonly message: string; readonly code?: 'not-found' | 'not-text' }

const MISSING_CODES = new Set(['not-found', 'ENOENT', 'not_found', 'FileNotFound', 'file-not-found', 'ENTRY_NOT_FOUND'])
const MISSING_TEXT = /no entry at|enoent|no such file|nothing at|no file at|does not exist/iu

/** dsh 读盘失败里「路径上没有这个文件」：编辑区走缺失空状态，不当成普通读失败条。 */
export function isMissingRead(code: string | undefined, message: string): boolean {
  return (code !== undefined && MISSING_CODES.has(code)) || MISSING_TEXT.test(message)
}

export type WriteOutcome =
  | { readonly ok: true; readonly version: string }
  | { readonly ok: false; readonly code: 'stale-version'; readonly currentVersion: string | undefined }
  | { readonly ok: false; readonly code: string; readonly message: string }

export async function readText(
  files: WorkspaceFilesRemote,
  t: Translate,
  sessionId: string,
  path: string,
  signal: AbortSignal,
): Promise<ReadOutcome> {
  let result
  try {
    result = await files.readBytes(sessionId, path, {}, signal)
  } catch (error) {
    const raw = error instanceof Error ? error.message : String(error)
    return isMissingRead(undefined, raw)
      ? { ok: false, code: 'not-found', message: t('error.readFailed') }
      : { ok: false, message: t('error.readFailed') }
  }
  if (!result.ok) {
    const message = t('error.readFailed')
    return isMissingRead(result.error.code, result.error.message)
      ? { ok: false, code: 'not-found', message }
      : { ok: false, message }
  }
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(result.value.data)
    return { ok: true, text, version: result.value.version, absolutePath: result.value.absolutePath }
  } catch {
    return { ok: false, code: 'not-text', message: t('error.notText') }
  }
}

function currentVersionOf(details: unknown): string | undefined {
  if (typeof details !== 'object' || details === null) return undefined
  const { currentVersion } = details as Partial<StaleVersionDetails>
  return typeof currentVersion === 'string' ? currentVersion : undefined
}

export async function writeText(connection: ConnectionService, t: Translate, request: WriteRequest): Promise<WriteOutcome> {
  let result
  try {
    result = await connection.rpc.call('/api', WRITE_ENDPOINT, { args: { args: request } })
  } catch (error) {
    return { ok: false, code: 'transport', message: t('error.saveFailed', { message: error instanceof Error ? error.message : String(error) }) }
  }
  if (result.ok) return { ok: true, version: (result.value as WriteResult).version }
  const { code, message, details } = result.error
  if (code === 'stale-version') return { ok: false, code, currentVersion: currentVersionOf(details) }
  if (code === 'sandbox') return { ok: false, code, message: t('error.sandbox') }
  return { ok: false, code, message: t('error.saveFailed', { message }) }
}
