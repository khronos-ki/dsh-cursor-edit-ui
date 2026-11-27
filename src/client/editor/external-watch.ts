import type { PlatformLogger, WorkspaceFileWatchFrame } from '../types.ts'
import type { DocumentState, Documents } from './documents.ts'
import type { MonacoApi } from './runtime.ts'
import type { ReadOutcome } from './source.ts'

export interface WatchedTab {
  readonly key: string
  readonly sessionId: string
  /** 宿主上的绝对路径。 */
  readonly path: string
}

export interface ExternalWatchDeps {
  readonly changes: (sessionId: string, path: string, signal: AbortSignal) => AsyncIterable<WorkspaceFileWatchFrame>
  readonly read: (sessionId: string, path: string, signal: AbortSignal) => Promise<ReadOutcome>
  readonly load: () => Promise<MonacoApi>
  readonly documents: Pick<Documents, 'state' | 'subscribe' | 'applyDiskText' | 'deferExternal'>
  readonly logger: PlatformLogger
  /** 磁盘上已经没有这个文件；干净的文档交给上层收标签，有未保存改动则仍留着。 */
  readonly onAbsent?: (tab: WatchedTab) => void
}

interface Watch extends WatchedTab {
  readonly controller: AbortController
  /** 只有最新一次读盘的结果能落地，晚到的旧结果丢弃。 */
  generation: number
  /** 用户已经知道（提示过或点了「保留我的」）的磁盘版本。 */
  noticed: string | undefined
  /** 通知到达时正在保存：等保存结束再判断；`null` 表示版本未知、需要读盘。 */
  pending: string | null | undefined
}

/** 磁盘版本是否已经反映在文档里：自己刚保存的、冲突里记着的、用户已经处理过的。 */
function isKnown(state: DocumentState, version: string, noticed: string | undefined): boolean {
  return version === state.version || version === state.conflict?.currentVersion || version === noticed
}

/**
 * 每个打开的标签订阅一路磁盘变化：干净的文档静默载入新内容，
 * 有未保存改动的只记外部改动、由编辑器上方的提示条交给用户。
 */
export class ExternalWatch {
  readonly #deps: ExternalWatchDeps
  readonly #watches = new Map<string, Watch>()
  readonly #unsubscribe: () => void

  constructor(deps: ExternalWatchDeps) {
    this.#deps = deps
    this.#unsubscribe = deps.documents.subscribe(() => { this.#resumePending() })
  }

  /** 与当前会话的标签对齐：新标签开始订阅，不在列表里的退订。 */
  sync(tabs: readonly WatchedTab[]): void {
    const wanted = new Set(tabs.map(tab => tab.key))
    for (const [key, watch] of this.#watches) {
      if (wanted.has(key)) continue
      watch.controller.abort()
      this.#watches.delete(key)
    }
    for (const tab of tabs) {
      const existing = this.#watches.get(tab.key)
      if (existing !== undefined) {
        if (existing.sessionId === tab.sessionId) continue
        existing.controller.abort()
        this.#watches.delete(tab.key)
      }
      const watch: Watch = { ...tab, controller: new AbortController(), generation: 0, noticed: undefined, pending: undefined }
      this.#watches.set(tab.key, watch)
      void this.#follow(watch)
    }
  }

  dispose(): void {
    this.#unsubscribe()
    this.sync([])
  }

  /** 改名 / 移动 / 删除前先退订受影响标签的监听，释放 Windows 目录句柄。 */
  drop(keys: readonly string[]): void {
    for (const key of keys) {
      const watch = this.#watches.get(key)
      if (watch === undefined) continue
      watch.controller.abort()
      this.#watches.delete(key)
    }
  }

  async #follow(watch: Watch): Promise<void> {
    const { signal } = watch.controller
    let ready = false
    try {
      for await (const frame of this.#deps.changes(watch.sessionId, watch.path, signal)) {
        if (signal.aborted) return
        if (frame.kind === 'ready') {
          // 首次就绪补一次核对：打开文件到监听生效之间、或换会话回来期间的改动。
          if (!ready) void this.#check(watch, null)
          ready = true
        } else if ('absent' in frame.change) {
          if (this.#deps.documents.state(watch.key)?.dirty !== true) this.#deps.onAbsent?.(watch)
        } else {
          void this.#check(watch, frame.change.version)
        }
      }
      if (!signal.aborted) this.#deps.logger.info('dsh-cursor-edit-ui: %s 的磁盘变化订阅已结束', watch.path)
    } catch (error) {
      if (signal.aborted) return
      this.#deps.logger.warn('dsh-cursor-edit-ui: 订阅 %s 的磁盘变化失败：%s', watch.path,
        error instanceof Error ? error.message : String(error))
    }
  }

  async #check(watch: Watch, version: string | null): Promise<void> {
    const { documents } = this.#deps
    const state = documents.state(watch.key)
    if (state === undefined || state.phase !== 'ready') return
    if (state.saving) {
      watch.pending = version
      return
    }
    if (version !== null && isKnown(state, version, watch.noticed)) return
    const generation = ++watch.generation
    const { signal } = watch.controller
    let api: MonacoApi
    let outcome: ReadOutcome
    try {
      [api, outcome] = await Promise.all([this.#deps.load(), this.#deps.read(watch.sessionId, watch.path, signal)])
    } catch (error) {
      if (!signal.aborted) this.#deps.logger.warn('dsh-cursor-edit-ui: 重读 %s 失败：%s', watch.path, String(error))
      return
    }
    if (signal.aborted || generation !== watch.generation) return
    if (!outcome.ok) {
      this.#deps.logger.warn('dsh-cursor-edit-ui: 重读 %s 失败：%s', watch.path, outcome.message)
      return
    }
    const now = documents.state(watch.key)
    if (now === undefined) return
    if (now.saving) {
      watch.pending = outcome.version
      return
    }
    if (isKnown(now, outcome.version, watch.noticed)) return
    if (now.dirty) {
      watch.noticed = outcome.version
      documents.deferExternal(watch.key, 0, outcome.version)
    } else {
      documents.applyDiskText(watch.key, api, outcome.text, outcome.version, 0)
    }
  }

  #resumePending(): void {
    for (const watch of this.#watches.values()) {
      if (watch.pending === undefined || this.#deps.documents.state(watch.key)?.saving === true) continue
      const version = watch.pending
      watch.pending = undefined
      void this.#check(watch, version)
    }
  }
}
