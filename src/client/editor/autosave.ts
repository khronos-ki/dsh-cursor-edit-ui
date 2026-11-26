import type { Documents } from './documents.ts'
import type { WorkbenchTabs } from '../shell/tabs.ts'

export const AUTOSAVE_MS = 500

export interface AutosaveDeps {
  readonly documents: Pick<Documents, 'state' | 'isApplyingDisk' | 'keys' | 'onContent' | 'subscribe'>
  readonly save: (key: string) => Promise<string | undefined>
  readonly delay?: number
}

/** 人打字停手后写盘；冲突或刚失败的同一稿不自动重试。 */
export class Autosave {
  readonly #deps: AutosaveDeps
  readonly #delay: number
  readonly #timers = new Map<string, ReturnType<typeof setTimeout>>()
  readonly #blocked = new Set<string>()

  constructor(deps: AutosaveDeps) {
    this.#deps = deps
    this.#delay = deps.delay ?? AUTOSAVE_MS
  }

  watch(): () => void {
    const stopContent = this.#deps.documents.onContent((key) => {
      this.#blocked.delete(key)
      this.#schedule(key)
    })
    const stopState = this.#deps.documents.subscribe(() => {
      for (const key of this.#deps.documents.keys()) this.#schedule(key)
    })
    return () => { stopContent(); stopState(); this.#clear() }
  }

  /** 切到另一个标签或第 4 个标签被第 5 个替换时，把上一份还脏着的稿立刻写出。关标签由 CloseGuard 写。 */
  bindTabs(tabs: Pick<WorkbenchTabs, 'subscribe' | 'getSnapshot'>): () => void {
    let previous = tabs.getSnapshot().active
    return tabs.subscribe(() => {
      const snap = tabs.getSnapshot()
      const prev = previous
      previous = snap.active
      if (prev === undefined || prev === snap.active) return
      if (!snap.tabs.some(tab => tab.key === prev) && this.#deps.documents.state(prev)?.dirty !== true) return
      void this.flush(prev)
    })
  }

  /** 人选择保留本地稿、不覆盖磁盘：在下次改字之前不要自动写。 */
  defer(key: string): void {
    this.#cancel(key)
    this.#blocked.add(key)
  }

  async flush(key: string): Promise<string | undefined> {
    this.#cancel(key)
    const version = await this.#deps.save(key)
    const state = this.#deps.documents.state(key)
    if (version === undefined) {
      if (state?.dirty === true) this.#blocked.add(key)
      return undefined
    }
    this.#blocked.delete(key)
    if (state?.dirty === true && state.conflict === undefined) this.#schedule(key)
    return version
  }

  async flushAll(keys: readonly string[]): Promise<boolean> {
    for (const key of keys) await this.flush(key)
    return keys.every(key => this.#deps.documents.state(key)?.dirty !== true)
  }

  #schedule(key: string): void {
    if (this.#blocked.has(key) || this.#deps.documents.isApplyingDisk(key)) return
    const state = this.#deps.documents.state(key)
    if (state?.dirty !== true || state.conflict !== undefined || state.saving) return
    this.#cancel(key)
    this.#timers.set(key, setTimeout(() => { void this.flush(key) }, this.#delay))
  }

  #cancel(key: string): void {
    const timer = this.#timers.get(key)
    if (timer === undefined) return
    clearTimeout(timer)
    this.#timers.delete(key)
  }

  #clear(): void {
    for (const key of this.#timers.keys()) this.#cancel(key)
    this.#blocked.clear()
  }
}
