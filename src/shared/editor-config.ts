/** 插件页设置：后台导出 `Config`，界面部分经 dsh 的 configForms 读写同一份值。 */

export interface EditorConfig {
  /** 默认自动换行。 */
  readonly wordWrap: boolean
  /** 字体与字号跟随 dsh「外观」的正文设置；关掉时用插件的等宽字体、14px。 */
  readonly followDshFont: boolean
}

export type EditorConfigField = keyof EditorConfig

export const EDITOR_CONFIG_FIELDS: readonly EditorConfigField[] = ['wordWrap', 'followDshFont']

export const DEFAULT_EDITOR_CONFIG: EditorConfig = { wordWrap: true, followDshFont: true }

/** 键是 dsh 的界面语言 id；schema 的字段说明和插件页表单的提示共用这一份。 */
export const EDITOR_CONFIG_DESCRIPTIONS: Readonly<Record<'zh' | 'en', Readonly<Record<EditorConfigField, string>>>> = {
  zh: {
    wordWrap: '长行在编辑器宽度处自动折行，不出现横向滚动。',
    followDshFont: '使用 dsh「外观」里的正文字体与字号；关闭后改用等宽字体、14px。',
  },
  en: {
    wordWrap: 'Long lines wrap at the editor width instead of scrolling sideways.',
    followDshFont: 'Use the text font and size from dsh Appearance; when off, use a monospace font at 14px.',
  },
}

export function decodeEditorConfig(value: unknown): EditorConfig {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return DEFAULT_EDITOR_CONFIG
  const { wordWrap, followDshFont } = value as Record<string, unknown>
  return {
    wordWrap: typeof wordWrap === 'boolean' ? wordWrap : DEFAULT_EDITOR_CONFIG.wordWrap,
    followDshFont: typeof followDshFont === 'boolean' ? followDshFont : DEFAULT_EDITOR_CONFIG.followDshFont,
  }
}

export function sameEditorConfig(a: EditorConfig, b: EditorConfig): boolean {
  return EDITOR_CONFIG_FIELDS.every(field => a[field] === b[field])
}
