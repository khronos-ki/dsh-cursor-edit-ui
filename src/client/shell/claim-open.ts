import type { ResourceSnapshot } from '../types.ts'
import { isMediaPath } from '../../shared/media.ts'
import { parseFileAddress } from './file-address.ts'
import { isTextPath } from './text-files.ts'

export interface CreatorOpenTarget {
  readonly sessionId: string
  readonly path: string
}

/**
 * creator UI 开着时，对话里点开的文本和音视频只进工作台。
 * 图片、PDF、Office、非文件地址不截获，仍走 dsh 原预览。
 */
export function claimCreatorOpen(address: string, currentSessionId: string | undefined): CreatorOpenTarget | undefined {
  const parsed = parseFileAddress(address)
  if (parsed === undefined) return undefined
  if (!isTextPath(parsed.path) && !isMediaPath(parsed.path)) return undefined
  if (parsed.scope === 'session') return { sessionId: parsed.sessionId, path: parsed.path }
  if (currentSessionId === undefined) return undefined
  return { sessionId: currentSessionId, path: parsed.path }
}

/**
 * 原右栏恢复出来的文档标签转交工作台后随即关掉自身，
 * 免得隐藏的原右栏一直占着该文件所在目录的 `changes` 监听句柄。
 */
export function forwardToWorkbench(
  input: {
    readonly sessionId: string
    readonly absolutePath: string | undefined
    readonly status: ResourceSnapshot['status']
  },
  deps: {
    readonly open: (sessionId: string, path: string) => void
    readonly missing: () => void
    readonly close?: (() => void) | undefined
  },
): void {
  if (input.absolutePath !== undefined) {
    deps.open(input.sessionId, input.absolutePath)
    deps.close?.()
  } else if (input.status === 'failed') {
    deps.missing()
    deps.close?.()
  }
}
