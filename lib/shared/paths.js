/** 任一段是 `.`、`..`，或含 NUL，即不安全；两种分隔符都切，防止 `a\..\b` 混过 posix 校验。 */
export function hasUnsafeSegment(path) {
    if (path === '' || path.includes('\0'))
        return true;
    return path.split(/[\\/]/u).some(segment => segment === '.' || segment === '..');
}
/**
 * 把请求路径解析成绝对路径，且必须落在 root 之内（不含 root 本身）。
 * @returns 绝对路径；不安全或越界时为 `undefined`。
 */
export function containedPath(root, requested, api) {
    if (hasUnsafeSegment(requested))
        return undefined;
    const absolute = api.resolve(root, requested);
    const relative = api.relative(root, absolute);
    if (relative === '' || relative.startsWith('..') || api.isAbsolute(relative))
        return undefined;
    return absolute;
}
