/**
 * 一条引用：选中的原文连同出处。编码进输入框标签的 `ref`，草稿随 dsh 持久化，
 * 刷新后不靠插件内存也能展开、能跳回。
 */
export interface QuoteRef {
  readonly session: string
  /** 宿主上的绝对路径。 */
  readonly path: string
  /** 相对会话工作目录、以 `/` 分隔；在工作目录外时是绝对路径。 */
  readonly relative: string
  readonly start: number
  readonly end: number
  readonly text: string
}

const VERSION = 1

/** FNV-1a 32 位，按 UTF-16 码元。只用来校验原文没被篡改，不防碰撞攻击。 */
export function hashText(text: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

export function encodeQuoteRef(ref: QuoteRef): string {
  return JSON.stringify({
    v: VERSION, s: ref.session, p: ref.path, r: ref.relative, a: ref.start, b: ref.end, h: hashText(ref.text), t: ref.text,
  })
}

function line(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1
}

export function decodeQuoteRef(id: string): QuoteRef | undefined {
  let raw: unknown
  try { raw = JSON.parse(id) } catch { return undefined }
  if (typeof raw !== 'object' || raw === null) return undefined
  const { v, s, p, r, a, b, h, t } = raw as Record<string, unknown>
  if (v !== VERSION || typeof s !== 'string' || typeof p !== 'string' || typeof r !== 'string' || typeof t !== 'string') return undefined
  if (!line(a) || !line(b) || b < a || h !== hashText(t)) return undefined
  return { session: s, path: p, relative: r, start: a, end: b, text: t }
}

function baseName(path: string): string {
  return path.replaceAll('\\', '/').split('/').pop() ?? path
}

export function quoteLabel(path: string, start: number, end: number): string {
  return `${baseName(path)}:${String(start)}-${String(end)}`
}

export interface SelectionLike {
  readonly startLineNumber: number
  readonly startColumn: number
  readonly endLineNumber: number
  readonly endColumn: number
}

/** 整行选中时选区止于下一行行首，那一行不算进引用。 */
export function quoteLines(selection: SelectionLike): { readonly start: number; readonly end: number } {
  const { startLineNumber: start, endLineNumber, endColumn } = selection
  return { start, end: endColumn === 1 && endLineNumber > start ? endLineNumber - 1 : endLineNumber }
}

function isWindowsPath(path: string): boolean {
  return /^[A-Za-z]:[\\/]/u.test(path) || path.startsWith('\\\\')
}

function isAbsolutePath(path: string): boolean {
  return path.startsWith('/') || isWindowsPath(path)
}

export function relativeToRoot(root: string | undefined, absolute: string): string {
  const target = absolute.replaceAll('\\', '/')
  if (root === undefined || root === '') return target
  const base = root.replaceAll('\\', '/').replace(/\/+$/u, '')
  const fold = isWindowsPath(root) ? (value: string): string => value.toLowerCase() : (value: string): string => value
  const prefix = `${base}/`
  return fold(target).startsWith(fold(prefix)) ? target.slice(prefix.length) : target
}

export function joinRoot(root: string | undefined, relative: string): string {
  if (root === undefined || root === '' || isAbsolutePath(relative)) return relative
  const separator = isWindowsPath(root) ? '\\' : '/'
  return `${root.replace(/[\\/]+$/u, '')}${separator}${relative.replaceAll('/', separator)}`
}
