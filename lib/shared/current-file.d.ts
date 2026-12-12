export type UiMode = 'creator' | 'dsh';
export type EditorPlaceholder = 'missing' | 'not-text' | 'idle';
export interface DisplayedFileInput {
    readonly mode: UiMode;
    readonly placeholder: EditorPlaceholder | undefined;
    /** 当前标签是音视频。 */
    readonly media: boolean;
    /** 相对工作目录的路径；目录外或没有文件时为 `undefined`。 */
    readonly relative: string | undefined;
}
/**
 * 工作台开着、且当前有一个文本文件处于显示状态时，返回相对路径；否则 `undefined`。
 * Markdown 预览算显示中；其它已打开标签不参与。
 */
export declare function displayedRelative(input: DisplayedFileInput): string | undefined;
/** 写入模型系统提示；空路径返回空串，组装时这段会被丢掉。 */
export declare function currentFilePrompt(relative: string | undefined, locale: string): string;
