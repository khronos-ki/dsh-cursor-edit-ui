import { WRITE_ENDPOINT, type StaleVersionDetails, type WriteRequest, type WriteResult } from '../../shared/protocol.ts'
import type { ConnectionService, Translate, WorkspaceFilesRemote } from '../types.ts'

export type ReadOutcome =
  | { readonly ok: true; readonly text: string; readonly version: string; readonly absolutePath: string }
  | { readonly ok: false; readonly message: string }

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
  const result = await files.readBytes(sessionId, path, {}, signal)
  if (!result.ok) return { ok: false, message: t('error.readFailed', { message: result.error.message }) }
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(result.value.data)
    return { ok: true, text, version: result.value.version, absolutePath: result.value.absolutePath }
  } catch {
    return { ok: false, message: t('error.notText') }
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
