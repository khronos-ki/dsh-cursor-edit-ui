/**
 * 各会话输入框的 `inputActions`，由会话作用域插槽里的哨兵按会话 id 上报。
 * creator UI 在 root 作用域，拿不到插槽属性，靠这里转交。
 */
export class SessionInputs<Actions> {
  readonly #byId = new Map<string, Actions>()

  get(sessionId: string): Actions | undefined {
    return this.#byId.get(sessionId)
  }

  /** @returns 撤销；只删自己放进去的那一份。 */
  set(sessionId: string, actions: Actions): () => void {
    this.#byId.set(sessionId, actions)
    return () => {
      if (this.#byId.get(sessionId) === actions) this.#byId.delete(sessionId)
    }
  }
}
