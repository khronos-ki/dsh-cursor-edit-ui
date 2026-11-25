/** 编辑器区显示 Monaco 还是 Markdown 预览；关标签即忘，重开回到编辑。 */
export type TabView = 'edit' | 'preview'

export interface OpenTab {
  readonly key: string
  readonly sessionId: string
  /** 宿主上的绝对路径。 */
  readonly path: string
  readonly title: string
  readonly view: TabView
}

export interface TabsSnapshot {
  readonly sessionId: string | undefined
  readonly tabs: readonly OpenTab[]
  readonly active: string | undefined
  readonly error: string | undefined
}

interface SessionTabs {
  tabs: OpenTab[]
  active: string | undefined
}

export function tabKey(sessionId: string, path: string): string {
  return `${sessionId}\u0000${path}`
}

function titleOf(path: string): string {
  return path.replaceAll('\\', '/').split('/').pop() ?? path
}

const EMPTY: TabsSnapshot = { sessionId: undefined, tabs: [], active: undefined, error: undefined }

/** 工作台标签页，按会话分开；只有当前会话的标签进快照。 */
export class WorkbenchTabs {
  readonly #sessions = new Map<string, SessionTabs>()
  #sessionId: string | undefined
  #error: string | undefined
  #snapshot: TabsSnapshot = EMPTY
  readonly #listeners = new Set<() => void>()

  readonly getSnapshot = (): TabsSnapshot => this.#snapshot

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => { this.#listeners.delete(listener) }
  }

  setSession(sessionId: string | undefined): void {
    if (sessionId === this.#sessionId) return
    this.#sessionId = sessionId
    this.#error = undefined
    this.#emit()
  }

  /** @returns 标签 key */
  open(sessionId: string, path: string): string {
    const key = tabKey(sessionId, path)
    const entry = this.#entry(sessionId)
    if (!entry.tabs.some(tab => tab.key === key)) entry.tabs.push({ key, sessionId, path, title: titleOf(path), view: 'edit' })
    entry.active = key
    this.#error = undefined
    if (sessionId === this.#sessionId) this.#emit()
    return key
  }

  activate(key: string): void {
    const entry = this.#current()
    if (entry === undefined || !entry.tabs.some(tab => tab.key === key) || entry.active === key) return
    entry.active = key
    this.#emit()
  }

  /** 只改当前会话的标签。 */
  setView(key: string, view: TabView): void {
    const entry = this.#current()
    const index = entry?.tabs.findIndex(tab => tab.key === key) ?? -1
    const tab = entry?.tabs[index]
    if (entry === undefined || tab === undefined || tab.view === view) return
    entry.tabs[index] = { ...tab, view }
    this.#emit()
  }

  /**
   * 文件被改名 / 移走：标签留在原位、视图与「当前」不变，换到新路径。只改当前会话的标签。
   * @returns 新标签 key；没有这个标签时为 `undefined`。
   */
  retarget(key: string, path: string): string | undefined {
    const entry = this.#current()
    const index = entry?.tabs.findIndex(tab => tab.key === key) ?? -1
    const tab = entry?.tabs[index]
    if (entry === undefined || tab === undefined) return undefined
    const next = tabKey(tab.sessionId, path)
    if (next !== key && entry.tabs.some(other => other.key === next)) {
      this.close(key)
      return next
    }
    entry.tabs[index] = { ...tab, key: next, path, title: titleOf(path) }
    if (entry.active === key) entry.active = next
    this.#emit()
    return next
  }

  close(key: string): void {
    const entry = this.#current()
    if (entry === undefined) return
    const index = entry.tabs.findIndex(tab => tab.key === key)
    if (index < 0) return
    entry.tabs.splice(index, 1)
    if (entry.active === key) entry.active = (entry.tabs[index] ?? entry.tabs[index - 1])?.key
    this.#emit()
  }

  setError(message: string | undefined): void {
    if (message === this.#error) return
    this.#error = message
    this.#emit()
  }

  #entry(sessionId: string): SessionTabs {
    let entry = this.#sessions.get(sessionId)
    if (entry === undefined) {
      entry = { tabs: [], active: undefined }
      this.#sessions.set(sessionId, entry)
    }
    return entry
  }

  #current(): SessionTabs | undefined {
    return this.#sessionId === undefined ? undefined : this.#sessions.get(this.#sessionId)
  }

  #emit(): void {
    const entry = this.#current()
    this.#snapshot = {
      sessionId: this.#sessionId,
      tabs: entry === undefined ? [] : [...entry.tabs],
      active: entry?.active,
      error: this.#error,
    }
    for (const listener of this.#listeners) listener()
  }
}
