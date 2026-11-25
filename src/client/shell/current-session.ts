/**
 * 当前会话 id。root 作用域（`shell.overlay`）拿不到当前会话：`useSessions` 只有 `byId` / `values`，
 * 于是在会话作用域插槽里挂一个不渲染的哨兵，挂载时 `enter`、卸载时 `leave`，最近进入的为当前。
 */
export class CurrentSession {
  #stack: string[] = []
  readonly #listeners = new Set<() => void>()

  readonly getSnapshot = (): string | undefined => this.#stack.at(-1)

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => { this.#listeners.delete(listener) }
  }

  enter(sessionId: string): void {
    const before = this.getSnapshot()
    this.#stack = [...this.#stack.filter(id => id !== sessionId), sessionId]
    if (this.getSnapshot() !== before) this.#emit()
  }

  leave(sessionId: string): void {
    const index = this.#stack.lastIndexOf(sessionId)
    if (index < 0) return
    const before = this.getSnapshot()
    this.#stack = this.#stack.filter((_, i) => i !== index)
    if (this.getSnapshot() !== before) this.#emit()
  }

  #emit(): void {
    for (const listener of this.#listeners) listener()
  }
}
