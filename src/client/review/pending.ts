import { diffBlocks, diffStats, sameLines } from './line-diff.ts'

/** Windows 路径不分大小写、分隔符两种都有；dsh 摘要与读盘返回的写法未必一致。 */
function pathKey(path: string): string {
  const slashed = path.replaceAll('\\', '/')
  return /^[A-Za-z]:\//u.test(slashed) || slashed.startsWith('//') ? slashed.toLowerCase() : slashed
}

function entryKey(sessionId: string, path: string): string {
  return `${sessionId}\u0000${pathKey(path)}`
}

export interface PendingFileItem {
  readonly sessionId: string
  readonly path: string
  readonly base: readonly string[]
  readonly current: readonly string[]
  readonly version: string
  readonly eol: '\n' | '\r\n'
  readonly added: number
  readonly deleted: number
}

export interface OfferExtra {
  readonly current?: readonly string[]
  readonly version?: string
  readonly eol?: '\n' | '\r\n'
}

const EMPTY_LIST: readonly PendingFileItem[] = []

function buildItem(
  sessionId: string,
  path: string,
  base: readonly string[],
  current: readonly string[],
  version: string,
  eol: '\n' | '\r\n',
): PendingFileItem {
  const { added, deleted } = diffStats(diffBlocks(base, current))
  return { sessionId, path, base, current, version, eol, added, deleted }
}

/**
 * 待审文件的基线（改动前的内容）与当前内容，按会话与绝对路径存在内存里。
 * 刷新、重启即丢，按产品定义等于全部接受；正文不动。
 */
export class PendingReviews {
  readonly #entries = new Map<string, PendingFileItem>()
  readonly #sessionCache = new Map<string, readonly PendingFileItem[]>()
  readonly #listeners = new Set<() => void>()

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => { this.#listeners.delete(listener) }
  }

  base(sessionId: string, path: string): readonly string[] | undefined {
    return this.#entries.get(entryKey(sessionId, path))?.base
  }

  entry(sessionId: string, path: string): PendingFileItem | undefined {
    return this.#entries.get(entryKey(sessionId, path))
  }

  listSession(sessionId: string): readonly PendingFileItem[] {
    const cached = this.#sessionCache.get(sessionId)
    if (cached !== undefined) return cached
    const items: PendingFileItem[] = []
    for (const item of this.#entries.values()) {
      if (item.sessionId === sessionId) items.push(item)
    }
    const result = items.length === 0 ? EMPTY_LIST : items
    this.#sessionCache.set(sessionId, result)
    return result
  }

  /** 新一轮的基线。已有未审完的基线就保留原基线并更新当前内容：连续多轮合并，基线是最早那轮开始前的内容。 */
  offer(sessionId: string, path: string, base: readonly string[], extra?: OfferExtra): void {
    const key = entryKey(sessionId, path)
    const existing = this.#entries.get(key)
    const keptBase = existing?.base ?? base
    const current = extra?.current ?? existing?.current ?? keptBase
    if (extra?.current !== undefined && sameLines(keptBase, current)) {
      if (this.#entries.delete(key)) this.#emit()
      return
    }
    const version = extra?.version ?? existing?.version ?? ''
    const eol = extra?.eol ?? existing?.eol ?? '\n'
    const resolvedPath = existing?.path ?? path
    this.#entries.set(key, buildItem(sessionId, resolvedPath, keptBase, current, version, eol))
    this.#emit()
  }

  set(sessionId: string, path: string, base: readonly string[], current?: readonly string[]): void {
    const key = entryKey(sessionId, path)
    const existing = this.#entries.get(key)
    const nextCurrent = current ?? existing?.current ?? base
    if (current !== undefined && sameLines(base, nextCurrent)) {
      if (this.#entries.delete(key)) this.#emit()
      return
    }
    this.#entries.set(
      key,
      buildItem(sessionId, existing?.path ?? path, base, nextCurrent, existing?.version ?? '', existing?.eol ?? '\n'),
    )
    this.#emit()
  }

  syncCurrent(sessionId: string, path: string, current: readonly string[], version?: string): void {
    const key = entryKey(sessionId, path)
    const existing = this.#entries.get(key)
    if (existing === undefined) return
    const nextVersion = version ?? existing.version
    if (sameLines(existing.base, current)) {
      this.#entries.delete(key)
      this.#emit()
      return
    }
    if (sameLines(existing.current, current) && existing.version === nextVersion) return
    this.#entries.set(key, buildItem(sessionId, existing.path, existing.base, current, nextVersion, existing.eol))
    this.#emit()
  }

  drop(sessionId: string, path: string): void {
    if (this.#entries.delete(entryKey(sessionId, path))) this.#emit()
  }

  dropSession(sessionId: string): void {
    let changed = false
    for (const [key, entry] of this.#entries) {
      if (entry.sessionId !== sessionId) continue
      this.#entries.delete(key)
      changed = true
    }
    if (changed) this.#emit()
  }

  /** 会话没了：它的待审全部视为已接受。 */
  retainSessions(alive: (sessionId: string) => boolean): void {
    let changed = false
    for (const [key, entry] of this.#entries) {
      if (alive(entry.sessionId)) continue
      this.#entries.delete(key)
      changed = true
    }
    if (changed) this.#emit()
  }

  #emit(): void {
    this.#sessionCache.clear()
    for (const listener of this.#listeners) listener()
  }
}
