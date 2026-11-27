import type * as Monaco from 'monaco-editor'
import { PROTOCOL, type WriteRequest } from '../../shared/protocol.ts'
import type { Documents } from '../editor/documents.ts'
import type { WriteOutcome } from '../editor/source.ts'
import { relativeToRoot } from '../quote/reference.ts'
import { tabKey, type WorkbenchTabs } from '../shell/tabs.ts'
import type { Translate } from '../types.ts'
import type { PendingReviews } from './pending.ts'

export function splitDisplayPath(cwd: string | undefined, path: string): {
  readonly name: string
  readonly dir: string
  readonly relative: string
} {
  const relative = relativeToRoot(cwd, path).replaceAll('\\', '/')
  const slash = relative.lastIndexOf('/')
  if (slash < 0) return { name: relative, dir: '', relative }
  return {
    name: relative.slice(slash + 1),
    dir: relative.slice(0, slash),
    relative,
  }
}

function samePath(a: string, b: string): boolean {
  const na = a.replaceAll('\\', '/')
  const nb = b.replaceAll('\\', '/')
  const win = /^[A-Za-z]:\//u.test(na) || na.startsWith('//')
  return win ? na.toLowerCase() === nb.toLowerCase() : na === nb
}

export interface ReviewActionsDeps {
  readonly pending: PendingReviews
  readonly documents: Pick<Documents, 'keys' | 'state' | 'model' | 'update' | 'discardLocal'>
  readonly tabs: Pick<WorkbenchTabs, 'setView'>
  readonly write: (request: WriteRequest) => Promise<WriteOutcome>
  readonly save: (key: string) => Promise<string | undefined>
  readonly writeModel?: (
    key: string,
    sessionId: string,
    path: string,
    model: Monaco.editor.ITextModel,
    lines: readonly string[],
  ) => Promise<void>
  readonly openFile: (sessionId: string, path: string) => Promise<unknown>
  readonly ensureCreator: () => void
  readonly goFirst: (key?: string) => void
  readonly t: Translate
}

/**
 * 会话级与单文件级的审改动动作：供输入框上方待审文件栏调用。
 * 已在编辑器打开的文件走 model 替换与保存，未打开的文件直接按记录的版本写回磁盘。
 */
export class ReviewActions {
  readonly #deps: ReviewActionsDeps

  constructor(deps: ReviewActionsDeps) {
    this.#deps = deps
  }

  acceptFile(sessionId: string, path: string): void {
    this.#deps.pending.drop(sessionId, path)
  }

  acceptSession(sessionId: string): void {
    this.#deps.pending.dropSession(sessionId)
  }

  async rejectFile(sessionId: string, path: string): Promise<void> {
    const item = this.#deps.pending.entry(sessionId, path)
    if (item === undefined) return
    const openKey = this.#findDocKey(item.path)
    const model = openKey === undefined ? undefined : this.#deps.documents.model(openKey)
    if (openKey !== undefined && model !== undefined && this.#deps.writeModel !== undefined) {
      await this.#deps.writeModel(openKey, sessionId, item.path, model, item.base)
      return
    }
    const outcome = await this.#deps.write({
      protocol: PROTOCOL,
      sessionId,
      path: item.path,
      text: item.base.join(item.eol),
      baseVersion: item.version,
    })
    if (outcome.ok) {
      this.#deps.pending.drop(sessionId, item.path)
      return
    }
    if (outcome.code === 'stale-version') {
      await this.#deps.openFile(sessionId, item.path)
      const key = this.#findDocKey(item.path) ?? tabKey(sessionId, item.path)
      this.#deps.documents.update(key, { message: this.#deps.t('review.conflict') })
    }
  }

  async rejectSession(sessionId: string): Promise<void> {
    const items = [...this.#deps.pending.listSession(sessionId)]
    for (const item of items) {
      await this.rejectFile(sessionId, item.path)
    }
  }

  async openForReview(sessionId: string, path: string): Promise<void> {
    this.#deps.ensureCreator()
    await this.#deps.openFile(sessionId, path)
    const key = this.#findDocKey(path) ?? tabKey(sessionId, path)
    this.#deps.tabs.setView(key, 'edit')
    this.#deps.goFirst(key)
  }

  #findDocKey(path: string): string | undefined {
    for (const key of this.#deps.documents.keys()) {
      const state = this.#deps.documents.state(key)
      if (state !== undefined && samePath(state.path, path)) return key
    }
    return undefined
  }
}
