/** 编辑器区显示 Monaco 还是 Markdown 预览；关标签即忘，重开回到编辑。 */
export type TabView = 'edit' | 'preview'

/** 编辑区中间占位：文件不在，或不是文本。 */
export type EditorBlank = 'missing' | 'not-text'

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
  /** 点开的文件已经不在、或不是文本：编辑区不显示上一个文件。 */
  readonly blank: EditorBlank | undefined
  /** 当前会话工作目录；用来把标签绝对路径收成相对路径。 */
  readonly cwd: string | undefined
  /** 点标签（含再点当前标签）递增，文件树用来再滚一次。 */
  readonly locateAt: number
}

/** 编辑区中间占位：缺失 / 非文本优先于「待选择文件」；有当前文件则不占位。 */
export function editorPlaceholder(
  active: string | undefined,
  blank: EditorBlank | undefined,
): EditorBlank | 'idle' | undefined {
  if (blank !== undefined) return blank
  if (active === undefined) return 'idle'
  return undefined
}

export const MAX_OPEN_TABS = 4
const WHEEL_LINE_PX = 16

/** 鼠标纵向滚轮转成标签栏横向位移；触控板已有横向分量时优先横向。 */
export function tabWheelDelta(
  event: { readonly deltaX: number; readonly deltaY: number; readonly deltaMode?: number },
  clientWidth = 0,
): number {
  const raw = Math.abs(event.deltaX) >= Math.abs(event.deltaY) ? event.deltaX : event.deltaY
  if (raw === 0) return 0
  const scale = event.deltaMode === 1 ? WHEEL_LINE_PX : event.deltaMode === 2 ? Math.max(1, clientWidth) : 1
  return raw * scale
}

/** 当前标签已在可视区则不动；被左/右裁切时贴边滚进可视区。 */
export function visibleTabScrollLeft(
  scrollLeft: number,
  clientWidth: number,
  tabLeft: number,
  tabWidth: number,
): number {
  const tabRight = tabLeft + tabWidth
  if (tabLeft < scrollLeft) return Math.max(0, tabLeft)
  if (tabRight > scrollLeft + clientWidth) return Math.max(0, tabRight - clientWidth)
  return scrollLeft
}

interface SessionTabs {
  tabs: OpenTab[]
  active: string | undefined
}

/** 标签键是绝对路径。同一项目里多段对话共用打开的文件，换会话不必换键。 */
export function tabKey(_sessionId: string, path: string): string {
  return path
}

function titleOf(path: string): string {
  return path.replaceAll('\\', '/').split('/').pop() ?? path
}

const EMPTY: TabsSnapshot = { sessionId: undefined, tabs: [], active: undefined, error: undefined, blank: undefined, cwd: undefined, locateAt: 0 }

/** 工作台标签页。有工作目录时按项目共用；没有则按会话分开。只有当前桶的标签进快照。 */
export class WorkbenchTabs {
  readonly #sessions = new Map<string, SessionTabs>()
  #sessionId: string | undefined
  #cwd: string | undefined
  #error: string | undefined
  #blank: EditorBlank | undefined
  #locateAt = 0
  #snapshot: TabsSnapshot = EMPTY
  readonly #listeners = new Set<() => void>()

  readonly getSnapshot = (): TabsSnapshot => this.#snapshot

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => { this.#listeners.delete(listener) }
  }

  /** `cwd` 相同的会话共用打开的文件；换项目换一份。 */
  setSession(sessionId: string | undefined, cwd?: string | undefined): void {
    const nextCwd = cwd === '' ? undefined : cwd
    const prevSession = this.#sessionId
    const prevCwd = this.#cwd
    if (sessionId === prevSession && nextCwd === prevCwd) return
    this.#sessionId = sessionId
    this.#cwd = nextCwd
    this.#error = undefined
    this.#blank = undefined
    // 工作目录刚出现：把按会话暂存的标签归到这个项目，不把 A 项目的文件搬去 B。
    if (prevCwd === undefined && nextCwd !== undefined && prevSession !== undefined) this.#move(prevSession, nextCwd)
    const nextStore = sessionId === undefined ? undefined : this.#storeKey(sessionId)
    if (nextStore !== undefined && sessionId !== undefined) this.#adopt(nextStore, sessionId)
    this.#emit()
  }

  /** @returns 标签 key */
  open(sessionId: string, path: string): string {
    const key = tabKey(sessionId, path)
    const entry = this.#entry(this.#storeKey(sessionId))
    if (!entry.tabs.some(tab => tab.key === key)) {
      const next: OpenTab = { key, sessionId, path, title: titleOf(path), view: 'edit' }
      if (entry.tabs.length >= MAX_OPEN_TABS) entry.tabs.splice(MAX_OPEN_TABS - 1, entry.tabs.length - (MAX_OPEN_TABS - 1), next)
      else entry.tabs.push(next)
    }
    entry.active = key
    this.#error = undefined
    this.#blank = undefined
    if (sessionId === this.#sessionId) {
      this.#locateAt += 1
      this.#emit()
    }
    return key
  }

  activate(key: string): void {
    const entry = this.#current()
    if (entry === undefined || !entry.tabs.some(tab => tab.key === key)) return
    entry.active = key
    this.#blank = undefined
    this.#locateAt += 1
    this.#emit()
  }

  /** 文件不在了：标签条可留着其它文件，编辑区不再显示上一个文件的正文。 */
  showMissing(): void {
    this.#showBlank('missing')
  }

  /** 不是文本：不打开标签、不读盘，编辑区只留一句提示。 */
  showNotText(): void {
    this.#showBlank('not-text')
  }

  #showBlank(kind: EditorBlank): void {
    const entry = this.#current()
    if (entry !== undefined) entry.active = undefined
    this.#error = undefined
    this.#blank = kind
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

  /**
   * 把来源会话的标签抄到空的目标会话：路径、编辑/预览、当前文件都保留，key 换成目标会话。
   * 目标已有标签、来源没有、或同一个会话，都不改。
   */
  inherit(fromId: string, toId: string): readonly OpenTab[] {
    if (fromId === toId) return []
    const from = this.#sessions.get(fromId)
    if (from === undefined || from.tabs.length === 0) return []
    const existing = this.#sessions.get(toId)
    if (existing !== undefined && existing.tabs.length > 0) return []
    const tabs = from.tabs.map(tab => ({ ...tab, key: tabKey(toId, tab.path), sessionId: toId }))
    const activePath = from.tabs.find(tab => tab.key === from.active)?.path
    this.#sessions.set(toId, {
      tabs,
      active: activePath === undefined ? tabs[0]?.key : tabKey(toId, activePath),
    })
    if (toId === this.#sessionId) this.#emit()
    return tabs
  }

  #storeKey(sessionId: string): string {
    return sessionId === this.#sessionId && this.#cwd !== undefined ? this.#cwd : sessionId
  }

  #move(from: string, to: string): void {
    const src = this.#sessions.get(from)
    if (src === undefined || src.tabs.length === 0) return
    const dst = this.#sessions.get(to)
    if (dst !== undefined && dst.tabs.length > 0) {
      this.#sessions.delete(from)
      return
    }
    this.#sessions.set(to, src)
    this.#sessions.delete(from)
  }

  #adopt(store: string, sessionId: string): void {
    const entry = this.#sessions.get(store)
    if (entry === undefined) return
    const activePath = entry.tabs.find(tab => tab.key === entry.active)?.path
    entry.tabs = entry.tabs.map(tab => ({ ...tab, sessionId, key: tabKey(sessionId, tab.path) }))
    entry.active = activePath === undefined ? entry.tabs[0]?.key : tabKey(sessionId, activePath)
  }

  #entry(store: string): SessionTabs {
    let entry = this.#sessions.get(store)
    if (entry === undefined) {
      entry = { tabs: [], active: undefined }
      this.#sessions.set(store, entry)
    }
    return entry
  }

  #current(): SessionTabs | undefined {
    return this.#sessionId === undefined ? undefined : this.#sessions.get(this.#storeKey(this.#sessionId))
  }

  #emit(): void {
    const entry = this.#current()
    this.#snapshot = {
      sessionId: this.#sessionId,
      tabs: entry === undefined ? [] : [...entry.tabs],
      active: entry?.active,
      error: this.#error,
      blank: this.#blank,
      cwd: this.#cwd,
      locateAt: this.#locateAt,
    }
    for (const listener of this.#listeners) listener()
  }
}
