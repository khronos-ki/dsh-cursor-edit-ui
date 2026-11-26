export type UiMode = 'creator' | 'dsh'

/** 入口和工作台只在有当前会话时出现；插件页等非会话页不算。 */
export function creatorActive(mode: UiMode, sessionId: string | undefined): boolean {
  return mode === 'creator' && sessionId !== undefined
}

export interface BarPosition {
  readonly x: number
  readonly y: number
}

export interface Layout {
  readonly mode: UiMode
  /** 工作台宽度（px）。 */
  readonly width: number
  /** 编辑器栏占工作台的比例，文件树占剩下的。 */
  readonly split: number
  /** 切换条被拖过的位置；没拖过时居中贴顶。 */
  readonly bar: BarPosition | undefined
}

export const LAYOUT_STORAGE_KEY = 'dsh-cursor-edit-ui.layout.v1'

/** 编辑 672 + 分隔 6 + 文件夹 240；split = 672 / 912。 */
export const DEFAULT_LAYOUT: Layout = { mode: 'dsh', width: 918, split: 0.737, bar: undefined }

const MIN_WIDTH = 360
const CHAT_RESERVE = 420

export function clampWidth(width: number, viewport: number): number {
  const max = Math.max(MIN_WIDTH, viewport - CHAT_RESERVE)
  return Math.round(Math.min(max, Math.max(MIN_WIDTH, width)))
}

export function clampSplit(split: number): number {
  return Math.round(Math.min(0.8, Math.max(0.2, split)) * 1000) / 1000
}

function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function parseLayout(raw: unknown): Layout {
  let value: unknown = raw
  if (typeof raw === 'string') {
    try { value = JSON.parse(raw) } catch { return DEFAULT_LAYOUT }
  }
  if (typeof value !== 'object' || value === null) return DEFAULT_LAYOUT
  const { mode, width, split, bar } = value as Record<string, unknown>
  const barValue = typeof bar === 'object' && bar !== null ? bar as Record<string, unknown> : undefined
  return {
    mode: mode === 'creator' || mode === 'dsh' ? mode : DEFAULT_LAYOUT.mode,
    width: finite(width) && width > 0 ? Math.round(width) : DEFAULT_LAYOUT.width,
    split: finite(split) ? clampSplit(split) : DEFAULT_LAYOUT.split,
    bar: barValue !== undefined && finite(barValue.x) && finite(barValue.y) ? { x: barValue.x, y: barValue.y } : undefined,
  }
}

type LayoutStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

function defaultStorage(): LayoutStorage | undefined {
  return typeof globalThis.localStorage === 'undefined' ? undefined : globalThis.localStorage
}

export class LayoutStore {
  #layout: Layout
  readonly #storage: LayoutStorage | undefined
  readonly #listeners = new Set<() => void>()

  constructor(storage?: LayoutStorage) {
    this.#storage = storage ?? defaultStorage()
    let saved: string | null = null
    try { saved = this.#storage?.getItem(LAYOUT_STORAGE_KEY) ?? null } catch { /* 隐私模式 */ }
    this.#layout = saved === null ? DEFAULT_LAYOUT : parseLayout(saved)
  }

  readonly getSnapshot = (): Layout => this.#layout

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => { this.#listeners.delete(listener) }
  }

  setMode(mode: UiMode): void {
    this.#set({ mode }, true)
  }

  setWidth(width: number, persist = true): void {
    this.#set({ width: Math.round(width) }, persist)
  }

  setSplit(split: number, persist = true): void {
    this.#set({ split: clampSplit(split) }, persist)
  }

  setBar(bar: BarPosition): void {
    this.#set({ bar }, true)
  }

  /** 热停用 / 卸载时丢掉习惯，快照回到首次安装。 */
  forget(): void {
    this.#layout = DEFAULT_LAYOUT
    for (const listener of this.#listeners) listener()
    try { this.#storage?.removeItem(LAYOUT_STORAGE_KEY) } catch { /* 配额 / 隐私模式 */ }
  }

  #set(patch: Partial<Layout>, persist: boolean): void {
    const next = { ...this.#layout, ...patch }
    const changed = (Object.keys(patch) as (keyof Layout)[]).some(key => next[key] !== this.#layout[key])
    if (changed) {
      this.#layout = next
      for (const listener of this.#listeners) listener()
    }
    if (persist) {
      try { this.#storage?.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(this.#layout)) } catch { /* 配额 / 隐私模式 */ }
    }
  }
}

/** 只订阅插件自己的 store：进入 creator UI 时启动，离开时停掉。 */
export function whileCreator(store: LayoutStore, start: () => () => void): () => void {
  let stop: (() => void) | undefined
  const sync = (): void => {
    const on = store.getSnapshot().mode === 'creator'
    if (on && stop === undefined) stop = start()
    else if (!on && stop !== undefined) {
      stop()
      stop = undefined
    }
  }
  const unsubscribe = store.subscribe(sync)
  sync()
  return () => {
    unsubscribe()
    stop?.()
    stop = undefined
  }
}
