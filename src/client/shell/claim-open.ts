import { parseFileAddress } from './file-address.ts'
import { isTextPath } from './text-files.ts'

export interface CreatorOpenTarget {
  readonly sessionId: string
  readonly path: string
}

/**
 * creator UI 开着时，对话 / 文件树点开的文本文件只进工作台。
 * 图片、PDF、Office、非文件地址不截获，仍走 dsh 原预览。
 */
export function claimCreatorOpen(address: string, currentSessionId: string | undefined): CreatorOpenTarget | undefined {
  const parsed = parseFileAddress(address)
  if (parsed === undefined || !isTextPath(parsed.path)) return undefined
  if (parsed.scope === 'session') return { sessionId: parsed.sessionId, path: parsed.path }
  if (currentSessionId === undefined) return undefined
  return { sessionId: currentSessionId, path: parsed.path }
}
