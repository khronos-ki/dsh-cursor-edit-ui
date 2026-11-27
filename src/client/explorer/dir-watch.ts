import type { PlatformLogger, WorkspaceFileWatchFrame } from '../types.ts'
import { listPath } from './tree.ts'

export interface TreeDirWatchDeps {
  readonly changes: (sessionId: string, path: string, signal: AbortSignal) => AsyncIterable<WorkspaceFileWatchFrame>
  readonly onInvalidate: (dir: string) => void
  readonly onAbsent: (dir: string) => void
  readonly logger?: Pick<PlatformLogger, 'info' | 'warn'>
}

interface Watch {
  readonly sessionId: string
  readonly root: string
  readonly path: string
  readonly controller: AbortController
}

/**
 * 根目录和已展开文件夹各订一路 `changes`。
 * 目录每帧都要重列（子项变化不一定改目录 version）；`absent` 单独通知。
 */
export class TreeDirWatch {
  readonly #deps: TreeDirWatchDeps
  readonly #watches = new Map<string, Watch>()

  constructor(deps: TreeDirWatchDeps) {
    this.#deps = deps
  }

  sync(input: { readonly sessionId: string; readonly root: string; readonly dirs: readonly string[] } | undefined): void {
    if (input === undefined) {
      this.#clear()
      return
    }
    const wanted = new Set(input.dirs)
    for (const [dir, watch] of this.#watches) {
      if (wanted.has(dir) && watch.sessionId === input.sessionId && watch.root === input.root) continue
      watch.controller.abort()
      this.#watches.delete(dir)
    }
    for (const dir of input.dirs) {
      if (this.#watches.has(dir)) continue
      const watch: Watch = {
        sessionId: input.sessionId,
        root: input.root,
        path: listPath(input.root, dir),
        controller: new AbortController(),
      }
      this.#watches.set(dir, watch)
      void this.#follow(dir, watch)
    }
  }

  dispose(): void {
    this.#clear()
  }

  #clear(): void {
    for (const watch of this.#watches.values()) watch.controller.abort()
    this.#watches.clear()
  }

  async #follow(dir: string, watch: Watch): Promise<void> {
    const { signal } = watch.controller
    try {
      for await (const frame of this.#deps.changes(watch.sessionId, watch.path, signal)) {
        if (signal.aborted) return
        if (frame.kind === 'change' && 'absent' in frame.change) this.#deps.onAbsent(dir)
        else this.#deps.onInvalidate(dir)
      }
    } catch (error) {
      if (signal.aborted) return
      this.#deps.logger?.warn('dsh-cursor-edit-ui: 订阅目录 %s 的磁盘变化失败：%s', watch.path,
        error instanceof Error ? error.message : String(error))
    } finally {
      if (this.#watches.get(dir) === watch) this.#watches.delete(dir)
    }
  }
}
