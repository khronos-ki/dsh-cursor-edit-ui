export declare const PLUGIN_NAME = "dsh-cursor-edit-ui";
/** 界面与后台各自构建、可能不同步刷新；版本不一致时拒绝请求，而不是按旧格式猜。 */
export declare const PROTOCOL = 1;
export declare const REMOTE_NAMESPACE = "dsh-cursor-edit-ui";
export declare const WRITE_ENDPOINT = "dsh-cursor-edit-ui/write";
export declare const CURRENT_ENDPOINT = "dsh-cursor-edit-ui/current";
/** Monaco `min/vs` 目录挂在这个前缀下，以 `/` 结尾。 */
export declare const ASSET_PREFIX = "/dsh-cursor-edit-ui/vs/";
export declare const MAX_WRITE_BYTES: number;
export interface WriteRequest {
    readonly protocol: typeof PROTOCOL;
    readonly sessionId: string;
    /** 宿主上的绝对路径，或相对会话工作目录的路径。 */
    readonly path: string;
    readonly text: string;
    /** 编辑器载入时的磁盘版本；磁盘版本已变则拒绝写入。 */
    readonly baseVersion: string;
}
export interface WriteResult {
    readonly version: string;
}
export type WriteFailureCode = 'bad-request' | 'sandbox' | 'stale-version' | 'not-found' | 'not-regular-file' | 'too-large' | 'write-failed';
/** `stale-version` 失败的 details：用户选「仍然覆盖」时以它为新的 baseVersion 重试。 */
export interface StaleVersionDetails {
    readonly currentVersion: string | undefined;
}
export type Parsed<T> = {
    readonly ok: true;
    readonly value: T;
} | {
    readonly ok: false;
    readonly message: string;
};
export declare const FS_ENDPOINT = "dsh-cursor-edit-ui/fs";
export declare const REVEAL_ENDPOINT = "dsh-cursor-edit-ui/reveal";
export type FsOp = 'create' | 'mkdir' | 'rename' | 'move' | 'delete';
/**
 * dsh 后台的文件服务没有回收站，Node 也没有：删除是永久的。
 * 界面不弹确认，直接删；以后后台能进回收站时改这里。
 */
export declare const FS_DELETE_TO_TRASH = false;
export interface FsRequest {
    readonly protocol: typeof PROTOCOL;
    readonly sessionId: string;
    readonly op: FsOp;
    /** 宿主上的绝对路径，或相对会话工作目录的路径。 */
    readonly path: string;
    /** `rename` / `move` 的目标完整路径，规则同 `path`。 */
    readonly to?: string;
}
export type FsFailureCode = 'bad-request' | 'exists' | 'sandbox' | 'not-found' | 'fs-failed';
export declare function parseFsRequest(value: unknown): Parsed<FsRequest>;
export interface RevealRequest {
    readonly protocol: typeof PROTOCOL;
    readonly sessionId: string;
    /** 宿主上的绝对路径，或相对会话工作目录的路径。 */
    readonly path: string;
}
export declare function parseRevealRequest(value: unknown): Parsed<RevealRequest>;
export interface CurrentRequest {
    readonly protocol: typeof PROTOCOL;
    readonly sessionId: string;
    /** 相对工作目录；空串表示该目录不再显示文本文件。 */
    readonly relative: string;
    /** 系统提示文案语言；清空时可为空。 */
    readonly locale: string;
}
export declare function parseCurrentRequest(value: unknown): Parsed<CurrentRequest>;
export declare function parseWriteRequest(value: unknown): Parsed<WriteRequest>;
