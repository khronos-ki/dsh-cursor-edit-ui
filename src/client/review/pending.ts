/** Windows 路径不分大小写、分隔符两种都有；dsh 摘要与读盘返回的写法未必一致。 */
function pathKey(path: string): string {
  const slashed = path.replaceAll('\\', '/')
  return /^[A-Za-z]:\//u.test(slashed) || slashed.startsWith('//') ? slashed.toLowerCase() : slashed
}

function entryKey(sessionId: string, path: string): string {
  return `${sessionId}\u0000${pathKey(path)}`
}

interface Entry {
  readonly sessionId: string
  readonly base: readonly string[]
}

/**
 * 待审文件的基线（改动前的内容），按会话与绝对路径存在内存里。
 * 刷新、重启即丢，按产品定义等于全部接受；正文不动。
 */
export class PendingReviews {
  readonly #entries = new Map<string, Entry>()
  readonly #listeners = new Set<() => void>()

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => { this.#listeners.delete(listener) }
  }

  base(sessionId: string, path: string): readonly string[] | undefined {
    return this.#entries.get(entryKey(sessionId, path))?.base
  }

  /** 新一轮的基线。已有未审完的基线就保留：连续多轮合并，基线是最早那轮开始前的内容。 */
  offer(sessionId: string, path: string, base: readonly string[]): void {
    const key = entryKey(sessionId, path)
    if (this.#entries.has(key)) return
    this.#entries.set(key, { sessionId, base })
    this.#emit()
  }

  set(sessionId: string, path: string, base: readonly string[]): void {
    this.#entries.set(entryKey(sessionId, path), { sessionId, base })
    this.#emit()
  }

  drop(sessionId: string, path: string): void {
    if (this.#entries.delete(entryKey(sessionId, path))) this.#emit()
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
    for (const listener of this.#listeners) listener()
  }
}
