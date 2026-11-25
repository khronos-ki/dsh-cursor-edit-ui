import { PROTOCOL, type WriteRequest } from '../../shared/protocol.ts'
import type { PlatformLogger } from '../types.ts'
import type { Documents } from './documents.ts'
import type { WriteOutcome } from './source.ts'

export interface SaveDeps {
  readonly documents: Documents
  readonly write: (request: WriteRequest) => Promise<WriteOutcome>
  readonly logger: PlatformLogger
}

/** @returns 写入后的磁盘版本；没写或失败时为 `undefined`。 */
export async function saveDocument(deps: SaveDeps, key: string, force: boolean): Promise<string | undefined> {
  const { documents } = deps
  const state = documents.state(key)
  const model = documents.model(key)
  if (state === undefined || model === undefined || state.saving) return undefined
  if (!force && !state.dirty) return undefined
  const baseVersion = force ? state.conflict?.currentVersion ?? state.version : state.version
  if (baseVersion === undefined) return undefined
  const alternativeVersionId = model.getAlternativeVersionId()
  documents.update(key, { saving: true, message: undefined })
  const outcome = await deps.write({
    protocol: PROTOCOL, sessionId: state.sessionId, path: state.path, text: model.getValue(), baseVersion,
  })
  if (outcome.ok) {
    documents.markSaved(key, outcome.version, alternativeVersionId)
    return outcome.version
  }
  if (outcome.code === 'stale-version' && 'currentVersion' in outcome) {
    documents.update(key, { saving: false, conflict: { kind: 'stale', currentVersion: outcome.currentVersion } })
  } else if ('message' in outcome) {
    deps.logger.warn('dsh-cursor-edit-ui: 保存 %s 失败（%s）：%s', state.path, outcome.code, outcome.message)
    documents.update(key, { saving: false, message: outcome.message })
  }
  return undefined
}
