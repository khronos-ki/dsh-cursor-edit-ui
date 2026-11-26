import type { Documents } from '../editor/documents.ts'
import type { WorkbenchTabs } from './tabs.ts'

export interface CloseGuardDeps {
  /** @returns 写入后的磁盘版本；没写或失败时为 `undefined`。 */
  readonly save: (key: string) => Promise<string | undefined>
  readonly documents: Pick<Documents, 'state' | 'dispose'>
  readonly tabs: Pick<WorkbenchTabs, 'close' | 'activate'>
}

/** 关标签先写出；失败或冲突则不关。不问「保存 / 不保存」。 */
export class CloseGuard {
  readonly #deps: CloseGuardDeps
  #generation = 0
  #busy = false

  constructor(deps: CloseGuardDeps) {
    this.#deps = deps
  }

  async request(key: string): Promise<void> {
    await this.requestMany([key])
  }

  async requestMany(keys: readonly string[]): Promise<void> {
    if (this.#busy || keys.length === 0) return
    this.#busy = true
    const generation = this.#generation
    try {
      for (const key of keys) {
        if (generation !== this.#generation) return
        const state = this.#deps.documents.state(key)
        if (state?.dirty === true) {
          const version = await this.#deps.save(key)
          if (generation !== this.#generation) return
          const now = this.#deps.documents.state(key)
          if (version === undefined && now !== undefined && (now.dirty || now.conflict !== undefined)) {
            if (now.conflict !== undefined) this.#deps.tabs.activate(key)
            return
          }
        }
        if (generation !== this.#generation) return
        this.#deps.tabs.close(key)
        this.#deps.documents.dispose(key)
      }
    } finally {
      this.#busy = false
    }
  }

  /** 换会话时丢掉进行中的关闭。 */
  dismiss(): void {
    this.#generation += 1
  }
}
