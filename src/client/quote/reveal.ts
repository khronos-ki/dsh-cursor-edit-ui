import type { LineRange } from './locate.ts'

/** 「打开后选中范围」：打开流程放进来，编辑器换上该标签的 model 后取走。 */
export class RevealChannel {
  #pending: { readonly key: string; readonly range: LineRange } | undefined
  #revision = 0
  readonly #listeners = new Set<() => void>()

  readonly getSnapshot = (): number => this.#revision

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => { this.#listeners.delete(listener) }
  }

  request(key: string, range: LineRange): void {
    this.#pending = { key, range }
    this.#revision += 1
    for (const listener of this.#listeners) listener()
  }

  take(key: string): LineRange | undefined {
    if (this.#pending?.key !== key) return undefined
    const { range } = this.#pending
    this.#pending = undefined
    return range
  }
}
