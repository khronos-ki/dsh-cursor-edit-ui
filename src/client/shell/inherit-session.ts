import { retargetFileAddress } from './file-address.ts'
import type { WorkbenchTabs } from './tabs.ts'

export interface SessionChange {
  readonly sessionId: string | undefined
  /** 工作区「新会话」那一行，dsh 会复用同一个 blank 会话。 */
  readonly blank: boolean
  /** `useSessions().byId[id]` 已经有这条；pending 时不要当成普通会话记住。 */
  readonly known: boolean
  /** 会话工作目录；不同项目互不影响，新会话只继承同一目录里的上一会话。 */
  readonly cwd?: string | undefined
}

export interface SidebarInherit {
  isExpanded(): boolean
  toggleExpanded(): void
  tabsIn(sessionId: string): readonly { readonly kind: string; readonly contentId: string }[]
  openResourceIn?(sessionId: string, address: string): void
}

export interface InheritDeps {
  readonly openFile: (sessionId: string, path: string) => void | Promise<unknown>
  readonly creator: boolean
  readonly sidebar?: SidebarInherit
}

/**
 * 同一工作目录里的对话共用工作台标签；点「新会话」时再把原右栏开合对齐一次（dsh UI 下抄文件标签）。
 * 不同项目（不同 cwd）互不继承。只在本次进程里记住。不包装 `openTab` / `split` / 关页。
 */
export class SessionInherit {
  /** 每个工作目录各自记住上一非 blank 会话。 */
  readonly #lastNonBlankByCwd = new Map<string, string>()
  readonly #expanded = new Map<string, boolean>()

  apply(change: SessionChange, tabs: WorkbenchTabs, deps: InheritDeps): void {
    const { sessionId, blank, known, cwd } = change
    const last = cwd === undefined ? undefined : this.#lastNonBlankByCwd.get(cwd)
    const from = blank && sessionId !== undefined && last !== undefined && last !== sessionId ? last : undefined
    tabs.setSession(sessionId, cwd)
    if (from !== undefined && sessionId !== undefined) this.#copy(from, sessionId, tabs, deps)
    if (known && sessionId !== undefined && !blank && cwd !== undefined) {
      this.#lastNonBlankByCwd.set(cwd, sessionId)
      if (deps.sidebar !== undefined) this.#expanded.set(sessionId, deps.sidebar.isExpanded())
    }
  }

  #copy(from: string, to: string, tabs: WorkbenchTabs, deps: InheritDeps): void {
    const inherited = tabs.inherit(from, to)
    const active = tabs.getSnapshot().active
    const reopened = inherited.map(tab => Promise.resolve(deps.openFile(to, tab.path)))
    if (reopened.length > 0) {
      void Promise.all(reopened).then(() => {
        if (active !== undefined && tabs.getSnapshot().sessionId === to) tabs.activate(active)
      })
    }
    const sidebar = deps.sidebar
    if (sidebar === undefined) return
    const want = this.#expanded.get(from)
    if (want !== undefined) {
      const align = (): void => {
        if (tabs.getSnapshot().sessionId !== to) return
        if (sidebar.isExpanded() !== want) sidebar.toggleExpanded()
      }
      align()
      setTimeout(align, 0)
    }
    if (deps.creator || sidebar.openResourceIn === undefined) return
    for (const tab of sidebar.tabsIn(from)) {
      const address = retargetFileAddress(tab.contentId, to)
      if (address !== undefined) sidebar.openResourceIn(to, address)
    }
  }
}
