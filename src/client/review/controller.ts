import type * as Monaco from 'monaco-editor'
import { applyText, type Documents } from '../editor/documents.ts'
import type { MonacoApi } from '../editor/runtime.ts'
import type { WorkbenchTabs } from '../shell/tabs.ts'
import type { Translate } from '../types.ts'
import { anchorOf, BlockView } from './block-view.ts'
import { absorbEdit, acceptBlock, rejectBlock } from './blocks.ts'
import { diffBlocks, sameLines, type Block } from './line-diff.ts'
import type { PendingReviews } from './pending.ts'

export interface ReviewControllerDeps {
  readonly pending: PendingReviews
  readonly documents: Pick<Documents, 'model' | 'state' | 'update' | 'discardLocal' | 'isApplyingDisk'>
  readonly tabs: Pick<WorkbenchTabs, 'getSnapshot'>
  /** 带版本保存；返回新版本，没写成为 `undefined`。 */
  readonly save: (key: string) => Promise<string | undefined>
  /** 冲突后重读磁盘。 */
  readonly reload: (sessionId: string, path: string) => Promise<unknown>
  readonly t: Translate
}

export interface ReviewSnapshot {
  /** 编辑器当前显示的标签。 */
  readonly key: string | undefined
  readonly count: number
}

const EMPTY: ReviewSnapshot = { key: undefined, count: 0 }

/**
 * 当前标签的审改动：基线与正文做行级差异得到块，交给 `BlockView` 画；
 * 接受改基线，拒绝改正文并带版本保存，用户在块里改字等于接受。
 */
export class ReviewController {
  readonly #deps: ReviewControllerDeps
  readonly #listeners = new Set<() => void>()
  #snapshot: ReviewSnapshot = EMPTY
  #editor: Monaco.editor.IStandaloneCodeEditor | undefined
  #view: BlockView | undefined
  #key: string | undefined
  #model: Monaco.editor.ITextModel | undefined
  #lines: readonly string[] = []
  #blocks: readonly Block[] = []
  #pendingJumpKey: string | undefined
  #writing = false
  #saving: Promise<void> = Promise.resolve()

  constructor(deps: ReviewControllerDeps) {
    this.#deps = deps
  }

  readonly getSnapshot = (): ReviewSnapshot => this.#snapshot

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => { this.#listeners.delete(listener) }
  }

  readonly attach = (editor: Monaco.editor.IStandaloneCodeEditor, api: MonacoApi): (() => void) => {
    const { t } = this.#deps
    this.#editor = editor
    const view = new BlockView(editor, api, {
      acceptLabel: t('review.accept'),
      rejectLabel: t('review.reject'),
      onAccept: (index) => { this.accept(index) },
      onReject: (index) => { void this.reject(index) },
    })
    this.#view = view
    let content: Monaco.IDisposable | undefined
    const bind = (): void => {
      content?.dispose()
      const model = editor.getModel() ?? undefined
      this.#model = model
      this.#key = model === undefined ? undefined : this.#keyOf(model)
      content = model?.onDidChangeContent(() => { this.#onContent() })
      this.#refresh()
      if (this.#pendingJumpKey !== undefined && this.#key === this.#pendingJumpKey) {
        this.#pendingJumpKey = undefined
        this.#jumpFirst()
      }
    }
    const { EditorOption } = api.editor
    const disposables: Monaco.IDisposable[] = [
      editor.onDidChangeModel(bind),
      editor.onDidLayoutChange(() => { view.show(this.#blocks, true) }),
      editor.onDidChangeConfiguration((event) => {
        if (event.hasChanged(EditorOption.wordWrap) || event.hasChanged(EditorOption.fontInfo)) view.show(this.#blocks, true)
      }),
    ]
    const stopPending = this.#deps.pending.subscribe(() => { this.#refresh() })
    bind()
    return () => {
      stopPending()
      for (const disposable of disposables) disposable.dispose()
      content?.dispose()
      view.clear()
      this.#editor = undefined
      this.#view = undefined
      this.#model = undefined
      this.#key = undefined
      this.#blocks = []
      this.#publish(EMPTY)
    }
  }

  accept(index: number): void {
    const target = this.#target()
    const block = this.#blocks[index]
    if (target === undefined || block === undefined) return
    this.#setBase(target, acceptBlock(target.base, this.#lines, block))
  }

  acceptAll(): void {
    const target = this.#target()
    if (target !== undefined) this.#deps.pending.drop(target.sessionId, target.path)
  }

  reject(index: number): Promise<void> {
    const block = this.#blocks[index]
    return block === undefined ? Promise.resolve() : this.#write(rejectBlock(this.#lines, block))
  }

  rejectAll(): Promise<void> {
    const target = this.#target()
    return target === undefined ? Promise.resolve() : this.#write(target.base)
  }

  /** 跳到第一处改动（从待审文件列表点进文件时调用；若 model 尚未切入则等切入后立即跳）。 */
  goFirst(key?: string): void {
    if (key !== undefined && (this.#editor === undefined || this.#key !== key)) {
      this.#pendingJumpKey = key
      return
    }
    this.#pendingJumpKey = undefined
    this.#jumpFirst()
  }

  #jumpFirst(): void {
    const editor = this.#editor
    const model = this.#model
    const first = this.#blocks[0]
    if (editor === undefined || model === undefined || first === undefined) return
    const target = anchorOf(first, model.getLineCount()).lineNumber
    editor.setPosition({ lineNumber: target, column: 1 })
    editor.revealLineInCenter(target)
    editor.focus()
  }

  /** 跳到光标后（`step` 1）或光标前（-1）的一处改动，到头了绕回。 */
  go(step: 1 | -1): void {
    const editor = this.#editor
    const model = this.#model
    if (editor === undefined || model === undefined || this.#blocks.length === 0) return
    const lineCount = model.getLineCount()
    const lines = this.#blocks.map(block => anchorOf(block, lineCount).lineNumber)
    const cursor = editor.getPosition()?.lineNumber ?? 0
    const target = step > 0
      ? lines.find(line => line > cursor) ?? lines[0]
      : lines.findLast(line => line < cursor) ?? lines.at(-1)
    if (target === undefined) return
    editor.setPosition({ lineNumber: target, column: 1 })
    editor.revealLineInCenter(target)
    editor.focus()
  }

  #keyOf(model: Monaco.editor.ITextModel): string | undefined {
    const snapshot = this.#deps.tabs.getSnapshot()
    return snapshot.tabs.find(tab => this.#deps.documents.model(tab.key) === model)?.key
  }

  #target(): { readonly key: string; readonly sessionId: string; readonly path: string; readonly base: readonly string[] } | undefined {
    const key = this.#key
    const state = key === undefined ? undefined : this.#deps.documents.state(key)
    if (key === undefined || state === undefined) return undefined
    const base = this.#deps.pending.base(state.sessionId, state.path)
    return base === undefined ? undefined : { key, sessionId: state.sessionId, path: state.path, base }
  }

  #setBase(target: { readonly sessionId: string; readonly path: string }, base: readonly string[]): void {
    const current = this.#model?.getLinesContent() ?? []
    if (sameLines(base, current)) this.#deps.pending.drop(target.sessionId, target.path)
    else this.#deps.pending.set(target.sessionId, target.path, base, current)
  }

  #refresh(): void {
    const target = this.#target()
    const model = this.#model
    if (target === undefined || model === undefined) {
      this.#blocks = []
      this.#view?.clear()
      this.#publish(this.#key === undefined ? EMPTY : { key: this.#key, count: 0 })
      return
    }
    const lines = model.getLinesContent()
    const blocks = diffBlocks(target.base, lines)
    if (blocks.length === 0) {
      this.#deps.pending.drop(target.sessionId, target.path)
      return
    }
    this.#deps.pending.syncCurrent(target.sessionId, target.path, lines, this.#deps.documents.state(target.key)?.version)
    this.#lines = lines
    this.#blocks = blocks
    this.#view?.show(blocks)
    this.#publish({ key: target.key, count: blocks.length })
  }

  /** 载入磁盘内容、我们自己的拒绝只重算；用户的编辑先并进基线。 */
  #onContent(): void {
    const target = this.#target()
    const model = this.#model
    if (target === undefined || model === undefined) return
    if (this.#writing || this.#deps.documents.isApplyingDisk(target.key)) {
      this.#refresh()
      return
    }
    this.#setBase(target, absorbEdit(target.base, this.#lines, model.getLinesContent()))
  }

  /** 把已打开 model 的正文换成 `lines`（一步可撤销），再带版本保存；版本冲突时重读磁盘、重算块并提示。 */
  writeModel(
    key: string,
    sessionId: string,
    path: string,
    model: Monaco.editor.ITextModel,
    lines: readonly string[],
  ): Promise<void> {
    this.#writing = true
    try {
      model.pushStackElement()
      applyText(model, lines.join(model.getEOL()))
      model.pushStackElement()
    } finally {
      this.#writing = false
    }
    if (sameLines(this.#deps.pending.base(sessionId, path) ?? [], model.getLinesContent())) {
      this.#deps.pending.drop(sessionId, path)
    }
    const { documents, t } = this.#deps
    this.#saving = this.#saving.then(async () => {
      if (await this.#deps.save(key) !== undefined) return
      if (documents.state(key)?.conflict?.kind !== 'stale') return
      documents.discardLocal(key)
      await this.#deps.reload(sessionId, path)
      documents.update(key, { message: t('review.conflict') })
    }).catch(() => undefined)
    return this.#saving
  }

  /** 把正文换成 `lines`（一步可撤销），再带版本保存；版本冲突时重读磁盘、重算块并提示。 */
  #write(lines: readonly string[]): Promise<void> {
    const target = this.#target()
    const model = this.#model
    if (target === undefined || model === undefined) return Promise.resolve()
    return this.writeModel(target.key, target.sessionId, target.path, model, lines)
  }

  #publish(snapshot: ReviewSnapshot): void {
    if (snapshot.key === this.#snapshot.key && snapshot.count === this.#snapshot.count) return
    this.#snapshot = snapshot
    for (const listener of this.#listeners) listener()
  }
}
