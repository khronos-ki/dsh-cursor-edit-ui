/** 树内相对键：根为空串，只用 `/` 分隔。 */

export function parentKey(key: string): string {
  const slash = key.lastIndexOf('/')
  return slash < 0 ? '' : key.slice(0, slash)
}

export function baseName(key: string): string {
  return key.slice(key.lastIndexOf('/') + 1)
}

/** 工作区顶栏标题：绝对路径最后一段。 */
export function workspaceLabel(root: string): string {
  return baseName(root.replaceAll('\\', '/').replace(/\/+$/u, ''))
}

/** `key` 是 `ancestor` 本身或在它下面；根包含一切。 */
export function isWithin(key: string, ancestor: string): boolean {
  return ancestor === '' || key === ancestor || key.startsWith(`${ancestor}/`)
}

/** `from` 改成 `to` 后，`key` 的新键；不受影响时原样返回。 */
export function remapKey(key: string, from: string, to: string): string {
  if (key === from) return to
  return key.startsWith(`${from}/`) ? `${to}${key.slice(from.length)}` : key
}

/** 去掉已被别的选中文件夹包含的项：拖拽、删除只对最外层动手。 */
export function topLevel(keys: readonly string[]): string[] {
  return keys.filter(key => !keys.some(other => other !== key && isWithin(key, other)))
}

/** 能不能把这些项拖进 `dir`：不能拖进自己或子目录；全都已在 `dir` 里也不算。 */
export function canDropInto(sources: readonly string[], dir: string): boolean {
  if (sources.length === 0) return false
  if (sources.some(source => dir !== '' && isWithin(dir, source))) return false
  return sources.some(source => parentKey(source) !== dir)
}

export function isHiddenName(name: string): boolean {
  return name.startsWith('.')
}

/** 路径分隔符、Windows 文件名禁用字符、控制字符。 */
const FORBIDDEN = /[\\/:*?"<>|\p{Cc}]/u

/** @returns 不能用的原因；能用时为 `undefined`。 */
export function nameProblem(name: string): 'empty' | 'invalid' | undefined {
  const trimmed = name.trim()
  if (trimmed === '') return 'empty'
  if (trimmed === '.' || trimmed === '..' || FORBIDDEN.test(trimmed)) return 'invalid'
  return undefined
}

function normalized(path: string): string {
  return path.replaceAll('\\', '/').replace(/\/+$/u, '')
}

/** Windows 盘符路径不分大小写。 */
export function caseInsensitiveRoot(root: string): boolean {
  return /^[a-z]:/iu.test(root)
}

/** 宿主绝对路径 → 树内相对键；不在根下时为 `undefined`。 */
export function relativeKey(root: string, absolute: string): string | undefined {
  const base = normalized(root)
  const path = normalized(absolute)
  const fold = caseInsensitiveRoot(root) ? (value: string): string => value.toLowerCase() : (value: string): string => value
  if (fold(path) === fold(base)) return ''
  if (!fold(path).startsWith(`${fold(base)}/`)) return undefined
  return path.slice(base.length + 1)
}

/** 比较两个键用的形式：Windows 根下折成小写。 */
export function keyFolder(root: string): (key: string) => string {
  return caseInsensitiveRoot(root) ? key => key.toLowerCase() : key => key
}

/** 剪贴板里的路径跟工作目录用同一套分隔符。 */
function pathSep(root: string): '/' | '\\' {
  return caseInsensitiveRoot(root) || root.includes('\\') ? '\\' : '/'
}

function withSep(key: string, sep: '/' | '\\'): string {
  return sep === '/' ? key : key.split('/').join('\\')
}

export function nativeAbsolute(root: string, key: string): string {
  const sep = pathSep(root)
  const base = root.replace(/[\\/]+$/u, '')
  if (key === '') return base === '' ? root : base
  return `${base}${sep}${withSep(key, sep)}`
}

export function nativeRelative(root: string, key: string): string {
  return key === '' ? '.' : withSep(key, pathSep(root))
}

export function clipboardPaths(root: string, keys: readonly string[], kind: 'absolute' | 'relative'): string {
  const line = kind === 'absolute'
    ? (key: string) => nativeAbsolute(root, key)
    : (key: string) => nativeRelative(root, key)
  return keys.map(line).join('\n')
}

export function tabClipboardPath(root: string | undefined, absolute: string, kind: 'absolute' | 'relative'): string {
  if (root === undefined || root === '') return absolute
  const key = relativeKey(root, absolute)
  if (key === undefined) return absolute
  return kind === 'absolute' ? nativeAbsolute(root, key) : nativeRelative(root, key)
}
