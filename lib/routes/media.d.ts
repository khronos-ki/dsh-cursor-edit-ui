import type { HostServices, RequestLike, ResponseLike } from '../host-types.ts';
export type ByteRange = {
    readonly kind: 'suffix';
    readonly length: number;
} | {
    readonly kind: 'bounded';
    readonly start: number;
    readonly end?: number;
};
export declare function parseRangeHeader(header: string | undefined): ByteRange | undefined;
export declare function resolveByteSlice(size: number, range: ByteRange | undefined): {
    readonly start: number;
    readonly end: number;
    readonly partial: boolean;
} | undefined;
/** 改名 / 移动 / 删除前关闭该路径下仍在读盘的媒体流，释放 Windows 文件句柄。 */
export declare function closeMediaStreamsUnder(targetPath: string): void;
/**
 * 按段读工作目录里的音视频。不能走 dsh `readBytes`（有 32KB 上限）。
 * 只放行媒体后缀；路径必须在当前会话工作目录内。
 */
export declare function handleMediaRequest(services: Pick<HostServices, 'sessions' | 'connection' | 'logger'>, req: RequestLike, res: ResponseLike): Promise<void>;
export declare function registerMediaRoute(services: HostServices): () => void;
