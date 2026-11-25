import type { EditorConfig } from '../../shared/editor-config.ts'

export interface EditorFont {
  /** CSS font-family 列表，可含 `var(...)`：Monaco 量字宽用挂在 body 下的 DOM，变量能解析。 */
  readonly family: string
  readonly size: number
}

/** 交给 `editor.create` / `editor.updateOptions` 的那几项。 */
export interface EditorAppearance {
  readonly wordWrap: 'on' | 'off'
  readonly fontFamily: string
  readonly fontSize: number
}

export const PLUGIN_FONT: EditorFont = { family: 'ui-monospace, Consolas, "Courier New", monospace', size: 14 }

/** dsh 主题快照里与字体有关的部分；`text` 是对话正文那一档。 */
export interface ThemeFontsLike {
  readonly fontSizes?: { readonly text?: number }
  readonly fontFamilies?: { readonly text?: string }
}

/** dsh 正文字号的可选范围（ui-theme 的 FONT_SIZE_SPECS.text）。 */
const TEXT_SIZE_MIN = 10
const TEXT_SIZE_MAX = 22
const DSH_TEXT_STACK = 'var(--dsw-font-family)'

export function dshTextFont(theme: ThemeFontsLike): EditorFont {
  const size = theme.fontSizes?.text
  const family = theme.fontFamilies?.text ?? ''
  return {
    // 字体串随用户字体变：Monaco 按字体串缓存字宽，串不变就不会重量。
    family: family === '' ? DSH_TEXT_STACK : `${family}, ${DSH_TEXT_STACK}`,
    size: typeof size === 'number' && Number.isInteger(size) && size >= TEXT_SIZE_MIN && size <= TEXT_SIZE_MAX ? size : PLUGIN_FONT.size,
  }
}

export function resolveAppearance(config: EditorConfig, dsh: EditorFont): EditorAppearance {
  const font = config.followDshFont ? dsh : PLUGIN_FONT
  return { wordWrap: config.wordWrap ? 'on' : 'off', fontFamily: font.family, fontSize: font.size }
}

function sameAppearance(a: EditorAppearance, b: EditorAppearance): boolean {
  return a.wordWrap === b.wordWrap && a.fontFamily === b.fontFamily && a.fontSize === b.fontSize
}

/** 插件页设置与 dsh 字体合成编辑器外观；结果不变时不通知，快照引用保持不变。 */
export class AppearanceStore {
  #config: EditorConfig
  #dsh: EditorFont
  #snapshot: EditorAppearance
  readonly #listeners = new Set<() => void>()

  constructor(config: EditorConfig, dsh: EditorFont) {
    this.#config = config
    this.#dsh = dsh
    this.#snapshot = resolveAppearance(config, dsh)
  }

  readonly getSnapshot = (): EditorAppearance => this.#snapshot

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => { this.#listeners.delete(listener) }
  }

  setConfig(config: EditorConfig): void {
    this.#config = config
    this.#publish()
  }

  setDshFont(font: EditorFont): void {
    this.#dsh = font
    this.#publish()
  }

  #publish(): void {
    const next = resolveAppearance(this.#config, this.#dsh)
    if (sameAppearance(next, this.#snapshot)) return
    this.#snapshot = next
    for (const listener of this.#listeners) listener()
  }
}
