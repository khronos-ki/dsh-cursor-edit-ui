import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import * as nodePath from 'node:path';
import { isMediaPath, mediaContentType, MEDIA_PREFIX } from "../shared/media.js";
import { containedPath } from "../shared/paths.js";
import { isUnder } from "./fs-ops.js";
export function parseRangeHeader(header) {
    if (header === undefined || header === '')
        return undefined;
    const value = Array.isArray(header) ? header[0] : header;
    if (value === undefined)
        return undefined;
    const match = /^bytes=(?:(\d+)-(\d*)|-(\d+))$/u.exec(value.trim());
    if (match === null)
        return undefined;
    if (match[3] !== undefined)
        return { kind: 'suffix', length: Number(match[3]) };
    const start = Number(match[1]);
    const endRaw = match[2];
    if (endRaw === '')
        return { kind: 'bounded', start };
    return { kind: 'bounded', start, end: Number(endRaw) };
}
export function resolveByteSlice(size, range) {
    if (size <= 0)
        return { start: 0, end: -1, partial: false };
    if (range === undefined)
        return { start: 0, end: size - 1, partial: false };
    if (range.kind === 'suffix') {
        if (range.length <= 0)
            return undefined;
        const start = Math.max(0, size - range.length);
        return { start, end: size - 1, partial: true };
    }
    if (range.start >= size)
        return undefined;
    const end = range.end === undefined ? size - 1 : Math.min(range.end, size - 1);
    if (end < range.start)
        return undefined;
    return { start: range.start, end, partial: true };
}
function header(headers, name) {
    const value = headers[name] ?? headers[name.toLowerCase()];
    if (Array.isArray(value))
        return value[0];
    return value;
}
function send(res, status, headers) {
    res.writeHead(status, headers);
    res.end();
}
function parseMediaQuery(url) {
    let parsed;
    try {
        parsed = new URL(url ?? '/', 'http://dsh.invalid');
    }
    catch {
        return undefined;
    }
    if (parsed.pathname !== MEDIA_PREFIX)
        return undefined;
    const sessionId = parsed.searchParams.get('sessionId') ?? '';
    const path = parsed.searchParams.get('path') ?? '';
    if (sessionId === '' || path === '')
        return undefined;
    return { sessionId, path };
}
function writeChunk(res, chunk) {
    const { write } = res;
    if (write === undefined)
        throw new Error('response cannot stream');
    return write.call(res, chunk) !== false;
}
const activeMediaStreams = new Set();
/** 改名 / 移动 / 删除前关闭该路径下仍在读盘的媒体流，释放 Windows 文件句柄。 */
export function closeMediaStreamsUnder(targetPath) {
    for (const entry of activeMediaStreams) {
        if (isUnder(entry.absolute, targetPath)) {
            entry.stream.destroy();
        }
    }
}
async function streamRange(absolute, start, end, res) {
    const stream = createReadStream(absolute, { start, end });
    const active = { absolute, stream };
    activeMediaStreams.add(active);
    const closable = res;
    closable.on?.('close', () => { stream.destroy(); });
    await new Promise((resolve, reject) => {
        let ended = false;
        const finish = () => {
            if (ended)
                return;
            ended = true;
            try {
                res.end();
            }
            catch { }
        };
        stream.on('error', (err) => {
            activeMediaStreams.delete(active);
            reject(err);
        });
        stream.on('close', () => {
            activeMediaStreams.delete(active);
            finish();
            resolve();
        });
        const { write } = res;
        if (write === undefined) {
            const chunks = [];
            stream.on('data', (chunk) => {
                chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
            });
            stream.on('end', () => {
                ended = true;
                res.end(Buffer.concat(chunks));
                resolve();
            });
            return;
        }
        stream.on('data', (chunk) => {
            const ok = writeChunk(res, typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
            if (!ok && typeof closable.once === 'function') {
                stream.pause();
                closable.once('drain', () => { stream.resume(); });
            }
        });
        stream.on('end', () => {
            finish();
            resolve();
        });
    });
}
/**
 * 按段读工作目录里的音视频。不能走 dsh `readBytes`（有 32KB 上限）。
 * 只放行媒体后缀；路径必须在当前会话工作目录内。
 */
export async function handleMediaRequest(services, req, res) {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
        send(res, 405, { allow: 'GET, HEAD', 'cache-control': 'no-store' });
        return;
    }
    const rejected = services.connection.requestRejection(req);
    if (rejected !== undefined) {
        send(res, rejected, { 'cache-control': 'no-store' });
        return;
    }
    const query = parseMediaQuery(req.url);
    if (query === undefined || !isMediaPath(query.path)) {
        send(res, 404, { 'cache-control': 'no-store' });
        return;
    }
    const session = services.sessions.get(query.sessionId);
    const cwd = session?.header.cwd;
    if (session === undefined || cwd === undefined) {
        send(res, 400, { 'cache-control': 'no-store' });
        return;
    }
    const absolute = containedPath(cwd, query.path, nodePath);
    if (absolute === undefined) {
        send(res, 403, { 'cache-control': 'no-store' });
        return;
    }
    const type = mediaContentType(query.path);
    if (type === undefined) {
        send(res, 404, { 'cache-control': 'no-store' });
        return;
    }
    const info = await stat(absolute).catch(() => undefined);
    if (info === undefined || !info.isFile()) {
        send(res, 404, { 'cache-control': 'no-store' });
        return;
    }
    const range = parseRangeHeader(header(req.headers, 'range'));
    const slice = resolveByteSlice(info.size, range);
    if (slice === undefined) {
        send(res, 416, {
            'content-range': `bytes */${String(info.size)}`,
            'cache-control': 'private, no-store',
        });
        return;
    }
    const length = Math.max(0, slice.end - slice.start + 1);
    const headers = {
        'content-type': type,
        'content-length': length,
        'accept-ranges': 'bytes',
        'cache-control': 'private, no-store',
        'x-content-type-options': 'nosniff',
    };
    if (slice.partial) {
        headers['content-range'] = `bytes ${String(slice.start)}-${String(slice.end)}/${String(info.size)}`;
    }
    const status = slice.partial ? 206 : 200;
    if (req.method === 'HEAD' || length === 0) {
        send(res, status, headers);
        return;
    }
    try {
        res.writeHead(status, headers);
        await streamRange(absolute, slice.start, slice.end, res);
    }
    catch (error) {
        services.logger.warn('dsh-cursor-edit-ui: 读取媒体 %s 失败：%s', absolute, error instanceof Error ? error.message : String(error));
    }
}
export function registerMediaRoute(services) {
    return services.webServer.register({
        kind: 'prefix',
        path: MEDIA_PREFIX,
        handler: (req, res) => handleMediaRequest(services, req, res),
    });
}
