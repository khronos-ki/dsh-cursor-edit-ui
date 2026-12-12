export declare const MEDIA_PREFIX = "/dsh-cursor-edit-ui/media";
export type MediaKind = 'audio' | 'video';
export declare function mediaKind(path: string): MediaKind | undefined;
export declare function isMediaPath(path: string): boolean;
export declare function mediaContentType(path: string): string | undefined;
/** 工作台 `<video>` / `<audio>` 的同源地址；带会话与路径，由后台按段读盘。 */
export declare function mediaFileUrl(sessionId: string, path: string): string;
export interface MediaPlaybackState {
    readonly currentTime: number;
    readonly paused: boolean;
    readonly playbackRate: number;
}
export declare function saveMediaPlayback(path: string, state: MediaPlaybackState): void;
export declare function readMediaPlayback(path: string): MediaPlaybackState | undefined;
export declare function transferMediaPlayback(fromPath: string, toPath: string): void;
