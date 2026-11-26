import { FS_ENDPOINT, PROTOCOL, REVEAL_ENDPOINT, type FsOp } from '../../shared/protocol.ts'
import type { ConnectionService, Translate } from '../types.ts'

export type FsOutcome =
  | { readonly ok: true }
  | { readonly ok: false; readonly code: string; readonly message: string }

export interface FsCall {
  readonly sessionId: string
  readonly op: FsOp
  /** 宿主绝对路径。 */
  readonly path: string
  readonly to?: string
}

/** 失败码 → 给人看的话。`name` 是出事的那一项：重名时是目标名，找不到时是原来那一项。 */
export function fsFailureText(t: Translate, code: string, name: string, message: string): string {
  if (code === 'exists') return t('fs.exists', { name })
  if (code === 'sandbox') return t('fs.sandbox')
  if (code === 'not-found') return t('fs.notFound', { name })
  return t('fs.failed', { message })
}

export async function fsCall(connection: ConnectionService, call: FsCall): Promise<FsOutcome> {
  return rpcVoid(connection, FS_ENDPOINT, { protocol: PROTOCOL, ...call })
}

export async function revealCall(connection: ConnectionService, sessionId: string, path: string): Promise<FsOutcome> {
  return rpcVoid(connection, REVEAL_ENDPOINT, { protocol: PROTOCOL, sessionId, path })
}

async function rpcVoid(connection: ConnectionService, endpoint: string, request: object): Promise<FsOutcome> {
  try {
    const result = await connection.rpc.call('/api', endpoint, { args: { args: request } })
    if (result.ok) return { ok: true }
    return { ok: false, code: result.error.code, message: result.error.message }
  } catch (error) {
    return { ok: false, code: 'transport', message: error instanceof Error ? error.message : String(error) }
  }
}
