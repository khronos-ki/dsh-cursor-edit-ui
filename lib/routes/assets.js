import { existsSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve, sep } from 'node:path';
import { hasUnsafeSegment } from "../shared/paths.js";
import { ASSET_PREFIX } from "../shared/protocol.js";
const CONTENT_TYPES = {
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.ttf': 'font/ttf',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.svg': 'image/svg+xml',
};
const CACHE_SECONDS = 86400;
/** `pathname` 是去掉前缀后的部分；百分号转义只解码一次，解码后再做段校验。 */
export function resolveAssetPath(pathname) {
    const withoutQuery = pathname.split(/[?#]/u, 1)[0] ?? '';
    let decoded;
    try {
        decoded = decodeURIComponent(withoutQuery);
    }
    catch {
        return undefined;
    }
    if (decoded.includes('\\') || hasUnsafeSegment(decoded))
        return undefined;
    const segments = decoded.split('/');
    if (segments.some(segment => segment === ''))
        return undefined;
    const dot = decoded.lastIndexOf('.');
    const contentType = dot === -1 ? undefined : CONTENT_TYPES[decoded.slice(dot)];
    if (contentType === undefined)
        return undefined;
    return { relativePath: decoded, contentType };
}
/** 从 `monaco-editor` 的入口上溯到含 `min/vs/editor/editor.main.js` 的包根。 */
export function monacoVsRoot(fromUrl) {
    const entry = createRequire(fromUrl).resolve('monaco-editor');
    let current = dirname(entry);
    while (true) {
        const candidate = join(current, 'min', 'vs');
        if (existsSync(join(candidate, 'editor', 'editor.main.js')))
            return candidate;
        const parent = dirname(current);
        if (parent === current)
            throw new Error(`dsh-cursor-edit-ui: no min/vs directory above "${entry}"`);
        current = parent;
    }
}
function notFound(res) {
    res.writeHead(404, { 'cache-control': 'no-store' });
    res.end();
}
export function registerAssetRoute(services, vsRoot) {
    return services.webServer.register({
        kind: 'prefix',
        path: ASSET_PREFIX.slice(0, -1),
        handler: async (req, res) => {
            // min/vs 是 Monaco 的公开前端资源，不是用户文件。脚本标签 401 时 Electron
            // 既不 load 也不 error，编辑器会一直停在「正在加载」；路径已白名单且只读 vsRoot。
            if (req.method !== 'GET' && req.method !== 'HEAD') {
                res.writeHead(405, { allow: 'GET, HEAD', 'cache-control': 'no-store' });
                res.end();
                return;
            }
            const pathname = new URL(req.url ?? '/', 'http://dsh.invalid').pathname;
            const asset = pathname.startsWith(ASSET_PREFIX) ? resolveAssetPath(pathname.slice(ASSET_PREFIX.length)) : undefined;
            if (asset === undefined)
                return notFound(res);
            const absolute = resolve(vsRoot, ...asset.relativePath.split('/'));
            if (!absolute.startsWith(vsRoot + sep))
                return notFound(res);
            const info = await stat(absolute).catch(() => undefined);
            if (info === undefined || !info.isFile())
                return notFound(res);
            const etag = `W/"${String(info.size)}-${String(Math.trunc(info.mtimeMs))}"`;
            const cache = `public, max-age=${String(CACHE_SECONDS)}`;
            if (req.headers['if-none-match'] === etag) {
                res.writeHead(304, { etag, 'cache-control': cache });
                res.end();
                return;
            }
            const headers = {
                'content-type': asset.contentType,
                'content-length': info.size,
                'cache-control': cache,
                etag,
                'x-content-type-options': 'nosniff',
            };
            if (req.method === 'HEAD') {
                res.writeHead(200, headers);
                res.end();
                return;
            }
            try {
                const body = await readFile(absolute);
                res.writeHead(200, headers);
                res.end(body);
            }
            catch (error) {
                services.logger.warn('dsh-cursor-edit-ui: 读取资源 %s 失败：%s', asset.relativePath, error instanceof Error ? error.message : String(error));
                res.writeHead(500, { 'cache-control': 'no-store' });
                res.end();
            }
        },
    });
}
