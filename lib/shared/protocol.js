export const PLUGIN_NAME = 'dsh-cursor-edit-ui';
/** 界面与后台各自构建、可能不同步刷新；版本不一致时拒绝请求，而不是按旧格式猜。 */
export const PROTOCOL = 1;
export const REMOTE_NAMESPACE = PLUGIN_NAME;
export const WRITE_ENDPOINT = `${REMOTE_NAMESPACE}/write`;
export const CURRENT_ENDPOINT = `${REMOTE_NAMESPACE}/current`;
/** Monaco `min/vs` 目录挂在这个前缀下，以 `/` 结尾。 */
export const ASSET_PREFIX = `/${PLUGIN_NAME}/vs/`;
export const MAX_WRITE_BYTES = 8 * 1024 * 1024;
function nonEmptyString(value) {
    return typeof value === 'string' && value !== '';
}
export const FS_ENDPOINT = `${REMOTE_NAMESPACE}/fs`;
export const REVEAL_ENDPOINT = `${REMOTE_NAMESPACE}/reveal`;
const FS_OPS = ['create', 'mkdir', 'rename', 'move', 'delete'];
/**
 * dsh 后台的文件服务没有回收站，Node 也没有：删除是永久的。
 * 界面不弹确认，直接删；以后后台能进回收站时改这里。
 */
export const FS_DELETE_TO_TRASH = false;
export function parseFsRequest(value) {
    if (typeof value !== 'object' || value === null)
        return { ok: false, message: 'request must be an object' };
    const { protocol, sessionId, op, path, to } = value;
    if (protocol !== PROTOCOL) {
        return { ok: false, message: `protocol ${String(protocol)} is not supported (expected ${String(PROTOCOL)}); reload the page` };
    }
    if (!nonEmptyString(sessionId))
        return { ok: false, message: 'sessionId must be a non-empty string' };
    if (!FS_OPS.includes(op))
        return { ok: false, message: `op must be one of ${FS_OPS.join(', ')}` };
    if (!nonEmptyString(path))
        return { ok: false, message: 'path must be a non-empty string' };
    const fsOp = op;
    if (fsOp !== 'rename' && fsOp !== 'move')
        return { ok: true, value: { protocol, sessionId, op: fsOp, path } };
    if (!nonEmptyString(to))
        return { ok: false, message: `${fsOp} needs a non-empty "to"` };
    return { ok: true, value: { protocol, sessionId, op: fsOp, path, to } };
}
export function parseRevealRequest(value) {
    if (typeof value !== 'object' || value === null)
        return { ok: false, message: 'request must be an object' };
    const { protocol, sessionId, path } = value;
    if (protocol !== PROTOCOL) {
        return { ok: false, message: `protocol ${String(protocol)} is not supported (expected ${String(PROTOCOL)}); reload the page` };
    }
    if (!nonEmptyString(sessionId))
        return { ok: false, message: 'sessionId must be a non-empty string' };
    if (!nonEmptyString(path))
        return { ok: false, message: 'path must be a non-empty string' };
    return { ok: true, value: { protocol, sessionId, path } };
}
export function parseCurrentRequest(value) {
    if (typeof value !== 'object' || value === null)
        return { ok: false, message: 'request must be an object' };
    const { protocol, sessionId, relative, locale } = value;
    if (protocol !== PROTOCOL) {
        return { ok: false, message: `protocol ${String(protocol)} is not supported (expected ${String(PROTOCOL)}); reload the page` };
    }
    if (!nonEmptyString(sessionId))
        return { ok: false, message: 'sessionId must be a non-empty string' };
    if (relative !== undefined && typeof relative !== 'string')
        return { ok: false, message: 'relative must be a string' };
    if (locale !== undefined && typeof locale !== 'string')
        return { ok: false, message: 'locale must be a string' };
    return { ok: true, value: { protocol, sessionId, relative: relative ?? '', locale: locale ?? '' } };
}
export function parseWriteRequest(value) {
    if (typeof value !== 'object' || value === null)
        return { ok: false, message: 'request must be an object' };
    const { protocol, sessionId, path, text, baseVersion } = value;
    if (protocol !== PROTOCOL) {
        return { ok: false, message: `protocol ${String(protocol)} is not supported (expected ${String(PROTOCOL)}); reload the page` };
    }
    if (!nonEmptyString(sessionId))
        return { ok: false, message: 'sessionId must be a non-empty string' };
    if (!nonEmptyString(path))
        return { ok: false, message: 'path must be a non-empty string' };
    if (typeof text !== 'string')
        return { ok: false, message: 'text must be a string' };
    if (!nonEmptyString(baseVersion))
        return { ok: false, message: 'baseVersion must be a non-empty string' };
    return { ok: true, value: { protocol, sessionId, path, text, baseVersion } };
}
