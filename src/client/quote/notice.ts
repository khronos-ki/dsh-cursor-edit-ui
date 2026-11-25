export interface QuoteNoticeState {
  readonly text: string
  readonly seq: number
}

/** 引用相关的短提示（对话正忙、原文找不到）；显示在编辑器上方，过一会儿自己消失。 */
export class QuoteNotice {
  #state: QuoteNoticeState | undefined
  #seq = 0
  readonly #listeners = new Set<() => void>()

  readonly getSnapshot = (): QuoteNoticeState | undefined => this.#state

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => { this.#listeners.delete(listener) }
  }

  show(text: string): void {
    this.#seq += 1
    this.#set({ text, seq: this.#seq })
  }

  /** 只清掉指定那一次，晚到的计时不会抹掉新提示。 */
  clear(seq: number): void {
    if (this.#state?.seq === seq) this.#set(undefined)
  }

  #set(state: QuoteNoticeState | undefined): void {
    this.#state = state
    for (const listener of this.#listeners) listener()
  }
}
