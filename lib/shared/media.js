import { PLUGIN_NAME } from "./protocol.js";
export const MEDIA_PREFIX = `/${PLUGIN_NAME}/media`;
const AUDIO_EXTENSIONS = ['mp3', 'wav', 'flac', 'aac', 'ogg', 'm4a', 'opus', 'weba'];
const VIDEO_EXTENSIONS = ['mp4', 'webm', 'mov', 'm4v', 'ogv'];
const CONTENT_TYPES = {
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    flac: 'audio/flac',
    aac: 'audio/aac',
    ogg: 'audio/ogg',
    m4a: 'audio/mp4',
    opus: 'audio/opus',
    weba: 'audio/webm',
    mp4: 'video/mp4',
    webm: 'video/webm',
    mov: 'video/quicktime',
    m4v: 'video/mp4',
    ogv: 'video/ogg',
};
function extensionOf(path) {
    const name = path.replaceAll('\\', '/').split('/').pop() ?? '';
    const dot = name.lastIndexOf('.');
    if (dot <= 0)
        return undefined;
    return name.slice(dot + 1).toLowerCase();
}
export function mediaKind(path) {
    const extension = extensionOf(path);
    if (extension === undefined)
        return undefined;
    if (AUDIO_EXTENSIONS.includes(extension))
        return 'audio';
    if (VIDEO_EXTENSIONS.includes(extension))
        return 'video';
    return undefined;
}
export function isMediaPath(path) {
    return mediaKind(path) !== undefined;
}
export function mediaContentType(path) {
    const extension = extensionOf(path);
    return extension === undefined ? undefined : CONTENT_TYPES[extension];
}
/** 工作台 `<video>` / `<audio>` 的同源地址；带会话与路径，由后台按段读盘。 */
export function mediaFileUrl(sessionId, path) {
    return `${MEDIA_PREFIX}?${new URLSearchParams({ sessionId, path }).toString()}`;
}
const mediaPlaybackByPath = new Map();
function playbackKey(path) {
    return path.replaceAll('\\', '/');
}
export function saveMediaPlayback(path, state) {
    mediaPlaybackByPath.set(playbackKey(path), state);
}
export function readMediaPlayback(path) {
    return mediaPlaybackByPath.get(playbackKey(path));
}
export function transferMediaPlayback(fromPath, toPath) {
    const fromKey = playbackKey(fromPath);
    const toKey = playbackKey(toPath);
    if (fromKey === toKey)
        return;
    const saved = mediaPlaybackByPath.get(fromKey);
    if (saved === undefined)
        return;
    mediaPlaybackByPath.delete(fromKey);
    mediaPlaybackByPath.set(toKey, saved);
}
