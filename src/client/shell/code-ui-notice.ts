/**
 * `dsh-code-ui` 同开提示。两者都在 `shell.overlay` 放整块右侧工作台，同开会叠在一起。
 *
 * 判断走 dsh 的插槽注册表（`slots.entries('shell.overlay')`），不碰 dsh 的 DOM：
 * code UI 只在自己启用时注册 `cdex-mode-tabs` / `cdex-workbench`，注册者是它的插件名。
 */

export const CODE_UI_PACKAGE = 'dsh-code-ui'

const CODE_UI_OVERLAY_IDS: ReadonlySet<string> = new Set(['cdex-mode-tabs', 'cdex-workbench'])

export interface OverlayEntryLike {
  readonly options: { readonly id?: unknown; readonly registrant?: unknown }
}

export function codeUiRegistered(entries: readonly OverlayEntryLike[]): boolean {
  return entries.some(({ options }) =>
    (typeof options.id === 'string' && CODE_UI_OVERLAY_IDS.has(options.id)) || options.registrant === CODE_UI_PACKAGE)
}

/** 只在 `check()` 时读一次注册表；关掉后本次会话不再显示，也不再读。 */
export class CodeUiNotice {
  readonly #probe: () => boolean
  #visible = false
  #dismissed = false
  readonly #listeners = new Set<() => void>()

  constructor(probe: () => boolean) {
    this.#probe = probe
  }

  readonly getSnapshot = (): boolean => this.#visible

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => { this.#listeners.delete(listener) }
  }

  check(): void {
    if (this.#dismissed) return
    this.#set(this.#probe())
  }

  dismiss(): void {
    this.#dismissed = true
    this.#set(false)
  }

  #set(visible: boolean): void {
    if (visible === this.#visible) return
    this.#visible = visible
    for (const listener of this.#listeners) listener()
  }
}
