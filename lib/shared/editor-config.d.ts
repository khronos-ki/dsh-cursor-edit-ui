/** 插件页设置：后台导出 `Config`，界面部分经 dsh 的 configForms 读写同一份值。 */
export interface EditorConfig {
    /** 默认自动换行。 */
    readonly wordWrap: boolean;
    /** 字体与字号跟随 dsh「外观」的正文设置；关掉时用插件的等宽字体、14px。 */
    readonly followDshFont: boolean;
}
export type EditorConfigField = keyof EditorConfig;
export declare const EDITOR_CONFIG_FIELDS: readonly EditorConfigField[];
export declare const DEFAULT_EDITOR_CONFIG: EditorConfig;
/** 键是 dsh 的界面语言 id；schema 的字段说明和插件页表单的提示共用这一份。 */
export declare const EDITOR_CONFIG_DESCRIPTIONS: Readonly<Record<'zh' | 'en', Readonly<Record<EditorConfigField, string>>>>;
export declare function decodeEditorConfig(value: unknown): EditorConfig;
export declare function sameEditorConfig(a: EditorConfig, b: EditorConfig): boolean;
