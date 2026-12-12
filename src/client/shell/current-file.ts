import { displayedRelative } from '../../shared/current-file.ts'
import { isMediaPath } from '../../shared/media.ts'
import { CURRENT_ENDPOINT, PROTOCOL } from '../../shared/protocol.ts'
import { relativeToRoot } from '../quote/reference.ts'
import type { ConnectionService, PlatformLogger } from '../types.ts'
import type { CurrentSession } from './current-session.ts'
import type { LayoutStore } from './layout.ts'
import { editorPlaceholder, type WorkbenchTabs } from './tabs.ts'

export interface CurrentFileWatchDeps {
  readonly layout: LayoutStore
  readonly tabs: WorkbenchTabs
  readonly session: CurrentSession
  readonly connection: ConnectionService
  readonly locale: () => string
  readonly logger: PlatformLogger
}

/** 相对工作目录；不在目录内则 `undefined`（不能靠工作区工具读）。 */
export function workspaceRelative(root: string | undefined, absolute: string): string | undefined {
  if (root === undefined || root === '') return undefined
  const relative = relativeToRoot(root, absolute)
  const target = absolute.replaceAll('\\', '/')
  if (relative === '' || relative === target) return undefined
  if (relative.startsWith('/') || relative.startsWith('\\\\') || /^[A-Za-z]:/u.test(relative)) return undefined
  return relative
}

async function currentCall(
  connection: ConnectionService,
  sessionId: string,
  relative: string,
  locale: string,
): Promise<void> {
  const result = await connection.rpc.call('/api', CURRENT_ENDPOINT, {
    args: { args: { protocol: PROTOCOL, sessionId, relative, locale } },
  })
  if (!result.ok) throw new Error(result.error.message)
}

/**
 * 把正在显示的文本文件相对路径报到后台；不满足条件则清空。
 * 输入框不出现标签。
 */
export function watchCurrentFile(deps: CurrentFileWatchDeps): () => void {
  let last: { readonly sessionId: string; readonly relative: string } | undefined
  const sync = (): void => {
    const tabs = deps.tabs.getSnapshot()
    const sessionId = tabs.sessionId ?? deps.session.getSnapshot() ?? last?.sessionId
    if (sessionId === undefined) return
    const active = tabs.tabs.find(tab => tab.key === tabs.active)
    const relative = displayedRelative({
      mode: deps.layout.getSnapshot().mode,
      placeholder: editorPlaceholder(tabs.active, tabs.blank),
      media: active !== undefined && isMediaPath(active.path),
      relative: active === undefined ? undefined : workspaceRelative(tabs.cwd, active.path),
    }) ?? ''
    if (last?.sessionId === sessionId && last.relative === relative) return
    last = { sessionId, relative }
    void currentCall(deps.connection, sessionId, relative, deps.locale()).catch((error: unknown) => {
      deps.logger.warn('dsh-cursor-edit-ui: current file: %s', error instanceof Error ? error.message : String(error))
    })
  }
  const stopLayout = deps.layout.subscribe(sync)
  const stopTabs = deps.tabs.subscribe(sync)
  const stopSession = deps.session.subscribe(sync)
  sync()
  return () => {
    stopLayout()
    stopTabs()
    stopSession()
    if (last === undefined || last.relative === '') return
    void currentCall(deps.connection, last.sessionId, '', deps.locale()).catch(() => {})
  }
}
