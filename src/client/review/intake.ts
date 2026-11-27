import type { ReadOutcome } from '../editor/source.ts'
import { joinRoot } from '../quote/reference.ts'
import type { PlatformLogger } from '../types.ts'
import { restoreBaseline } from './baseline.ts'
import { diffUrl, isChangesSummary, isFileDiff, summaryUrl } from './changes-api.ts'
import { sameLines, toLines } from './line-diff.ts'
import type { PendingReviews } from './pending.ts'

/** 一轮最多取这么多个文件的对比；写作场景一轮改的文件很少，防的是整仓库格式化这类轮次。 */
const MAX_FILES = 50

export interface TurnIntakeDeps {
  readonly getJson: (url: string) => Promise<unknown>
  readonly read: (sessionId: string, path: string, signal: AbortSignal) => Promise<ReadOutcome>
  readonly cwd: (sessionId: string) => string | undefined
  readonly pending: Pick<PendingReviews, 'offer'>
  readonly logger: PlatformLogger
}

/** 一条 `workspace/changes`：会话、事件序号、事件时间（毫秒）。 */
export interface TurnChanges {
  readonly sessionId: string
  readonly seq: number
  readonly time: number
}

/**
 * 每轮结束时把本轮改过的文本文件记成待审：取 dsh 的逐文件 hunk，从磁盘上的轮末内容反向还原基线。
 * 只收插件启动之后结束的轮次：更早的轮次（刷新、重启前）按产品定义视为已接受。
 * 同一会话的轮次按序处理，多轮合并时最早那轮的基线先落下。
 */
export class TurnIntake {
  readonly #deps: TurnIntakeDeps
  readonly #since: number
  readonly #seen = new Set<string>()
  readonly #queues = new Map<string, Promise<void>>()

  constructor(deps: TurnIntakeDeps, since: number) {
    this.#deps = deps
    this.#since = since
  }

  /** @returns 处理完成的 Promise；旧轮次或已处理过的轮次为 `undefined`。 */
  report(changes: TurnChanges): Promise<void> | undefined {
    const key = `${changes.sessionId}\u0000${String(changes.seq)}`
    if (changes.time < this.#since || this.#seen.has(key)) return undefined
    this.#seen.add(key)
    const previous = this.#queues.get(changes.sessionId) ?? Promise.resolve()
    const task = previous.then(() => this.#take(changes)).catch((error: unknown) => {
      this.#deps.logger.warn('dsh-cursor-edit-ui: 读取第 %s 号轮次改动失败：%s', changes.seq,
        error instanceof Error ? error.message : String(error))
    })
    this.#queues.set(changes.sessionId, task)
    return task
  }

  async #take({ sessionId, seq }: TurnChanges): Promise<void> {
    const deps = this.#deps
    const summary = await deps.getJson(summaryUrl(sessionId, seq))
    if (!isChangesSummary(summary)) return
    const cwd = deps.cwd(sessionId)
    const files = summary.files.slice(0, MAX_FILES)
    for (const [index, file] of files.entries()) {
      if (file.binary === true || file.oversized === true) continue
      const diff = await deps.getJson(diffUrl(sessionId, seq, index))
      if (!isFileDiff(diff) || diff.kind !== 'text' || !diff.after || diff.hunks.length === 0) continue
      const outcome = await deps.read(sessionId, joinRoot(cwd, file.path), new AbortController().signal)
      if (!outcome.ok) continue
      const base = restoreBaseline(outcome.text, diff.hunks)
      if (base === undefined) {
        deps.logger.info('dsh-cursor-edit-ui: %s 已在轮次结束后再次改动，跳过审改动', outcome.absolutePath)
        continue
      }
      const current = toLines(outcome.text)
      if (!sameLines(base, current)) {
        deps.pending.offer(sessionId, outcome.absolutePath, base, {
          current,
          version: outcome.version,
          eol: outcome.text.includes('\r\n') ? '\r\n' : '\n',
        })
      }
    }
  }
}
