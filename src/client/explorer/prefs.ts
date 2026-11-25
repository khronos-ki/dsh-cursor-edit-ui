export const EXPLORER_STORAGE_KEY = 'dsh-cursor-edit-ui.explorer.v1'

type PrefsStorage = Pick<Storage, 'getItem' | 'setItem'>

function defaultStorage(): PrefsStorage | undefined {
  return typeof globalThis.localStorage === 'undefined' ? undefined : globalThis.localStorage
}

export function parseShowHidden(raw: string | null): boolean {
  if (raw === null) return false
  try {
    const value: unknown = JSON.parse(raw)
    return typeof value === 'object' && value !== null && (value as { showHidden?: unknown }).showHidden === true
  } catch {
    return false
  }
}

/** 文件栏偏好：是否显示点开头的隐藏文件；默认不显示。 */
export class ExplorerPrefs {
  #showHidden: boolean
  readonly #storage: PrefsStorage | undefined
  readonly #listeners = new Set<() => void>()

  constructor(storage?: PrefsStorage) {
    this.#storage = storage ?? defaultStorage()
    let saved: string | null = null
    try { saved = this.#storage?.getItem(EXPLORER_STORAGE_KEY) ?? null } catch { /* 隐私模式 */ }
    this.#showHidden = parseShowHidden(saved)
  }

  readonly getSnapshot = (): boolean => this.#showHidden

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => { this.#listeners.delete(listener) }
  }

  setShowHidden(showHidden: boolean): void {
    if (showHidden === this.#showHidden) return
    this.#showHidden = showHidden
    try { this.#storage?.setItem(EXPLORER_STORAGE_KEY, JSON.stringify({ showHidden })) } catch { /* 配额 / 隐私模式 */ }
    for (const listener of this.#listeners) listener()
  }
}
