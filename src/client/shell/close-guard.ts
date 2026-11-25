import type { Documents } from '../editor/documents.ts'
import type { WorkbenchTabs } from './tabs.ts'

export interface CloseDialogState {
  readonly key: string
  /** 正在保存：按钮禁用，取消无效。 */
  readonly busy: boolean
  /** 保存失败的原因（已翻译）。 */
  readonly message: string | undefined
}

export interface CloseGuardDeps {
  /** @returns 写入后的磁盘版本；没写或失败时为 `undefined`。 */
  readonly save: (key: string) => Promise<string | undefined>
  readonly documents: Pick<Documents, 'state' | 'discardLocal' | 'dispose'>
  readonly tabs: Pick<WorkbenchTabs, 'close' | 'activate'>
}

/** 关闭标签前的「保存 / 不保存 / 取消」。同一时刻最多一个对话框。 */
export class CloseGuard {
  readonly #deps: CloseGuardDeps
  #dialog: CloseDialogState | undefined
  readonly #listeners = new Set<() => void>()

  constructor(deps: CloseGuardDeps) {
    this.#deps = deps
  }

  readonly getSnapshot = (): CloseDialogState | undefined => this.#dialog

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => { this.#listeners.delete(listener) }
  }

  request(key: string): void {
    if (this.#dialog?.busy === true) return
    if (this.#deps.documents.state(key)?.dirty !== true) {
      this.#close(key)
      return
    }
    this.#set({ key, busy: false, message: undefined })
  }

  async save(): Promise<void> {
    const dialog = this.#dialog
    if (dialog === undefined || dialog.busy) return
    this.#set({ ...dialog, busy: true, message: undefined })
    const version = await this.#deps.save(dialog.key)
    if (this.#dialog?.key !== dialog.key) return
    const state = this.#deps.documents.state(dialog.key)
    if (version !== undefined || state === undefined || (!state.dirty && !state.saving)) {
      this.#close(dialog.key)
    } else if (state.conflict?.kind === 'stale') {
      this.#set(undefined)
      this.#deps.tabs.activate(dialog.key)
    } else {
      this.#set({ ...dialog, busy: false, message: state.message })
    }
  }

  discard(): void {
    const dialog = this.#dialog
    if (dialog === undefined || dialog.busy) return
    this.#deps.documents.discardLocal(dialog.key)
    this.#close(dialog.key)
  }

  cancel(): void {
    if (this.#dialog === undefined || this.#dialog.busy) return
    this.#set(undefined)
  }

  /** 换会话时收起；进行中的保存照常完成，但不再替用户关标签。 */
  dismiss(): void {
    this.#set(undefined)
  }

  #close(key: string): void {
    this.#deps.tabs.close(key)
    this.#deps.documents.dispose(key)
    if (this.#dialog?.key === key) this.#set(undefined)
  }

  #set(next: CloseDialogState | undefined): void {
    if (next === this.#dialog) return
    this.#dialog = next
    for (const listener of this.#listeners) listener()
  }
}
