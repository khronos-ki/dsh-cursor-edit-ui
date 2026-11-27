import type * as Monaco from 'monaco-editor'
import type { MonacoApi } from './runtime.ts'
import { minimalEdit } from './text-diff.ts'

export interface Conflict {
  /** `stale`：保存时发现磁盘已变；`external`：有未保存修改时平台通知磁盘已变。 */
  readonly kind: 'stale' | 'external'
  readonly currentVersion: string | undefined
}

export interface DocumentState {
  readonly sessionId: string
  readonly path: string
  readonly phase: 'idle' | 'loading' | 'ready' | 'failed'
  /** 编辑器「已保存」基线对应的磁盘版本。 */
  readonly version: string | undefined
  readonly dirty: boolean
  readonly saving: boolean
  readonly conflict: Conflict | undefined
  readonly message: string | undefined
}

interface Entry {
  key: string
  state: DocumentState
  model: Monaco.editor.ITextModel | undefined
  savedAlternativeVersionId: number
  /** 已处理过的平台内容代数；-1 表示还没读过。 */
  loadedRevision: number
  viewState: Monaco.editor.ICodeEditorViewState | null
}

/** 只把变了的一段以一次编辑替换进去，用户可以撤销回原来的版本。 */
export function applyText(model: Monaco.editor.ITextModel, text: string): void {
  const edit = minimalEdit(model.getValue(), text)
  if (edit === undefined) return
  const start = model.getPositionAt(edit.start)
  const end = model.getPositionAt(edit.end)
  const range = { startLineNumber: start.lineNumber, startColumn: start.column, endLineNumber: end.lineNumber, endColumn: end.column }
  model.pushEditOperations([], [{ range, text: edit.text }], () => null)
}

function languageFor(api: MonacoApi, path: string): string {
  const name = path.replaceAll('\\', '/').split('/').pop()?.toLowerCase() ?? ''
  for (const language of api.languages.getLanguages()) {
    if (language.filenames?.some(filename => filename.toLowerCase() === name)) return language.id
    if (language.extensions?.some(extension => name.endsWith(extension.toLowerCase()))) return language.id
  }
  return 'plaintext'
}

/**
 * 按标签页 id 保存文档状态与 Monaco model。
 *
 * 正文组件切走（换标签、切到 Markdown 预览）会卸载，model 留在这里，
 * 撤销历史、光标与滚动位置因此保留；标签页关闭时才释放。
 */
export class Documents {
  readonly #entries = new Map<string, Entry>()
  readonly #listeners = new Set<() => void>()
  readonly #content = new Set<(tabId: string) => void>()
  #applyingDisk: string | undefined

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => { this.#listeners.delete(listener) }
  }

  /** 正文变了（含已是 dirty 时继续打字），不经过 React 订阅。 */
  readonly onContent = (listener: (tabId: string) => void): (() => void) => {
    this.#content.add(listener)
    return () => { this.#content.delete(listener) }
  }

  keys(): string[] {
    return [...this.#entries.keys()]
  }

  state(tabId: string): DocumentState | undefined {
    return this.#entries.get(tabId)?.state
  }

  model(tabId: string): Monaco.editor.ITextModel | undefined {
    return this.#entries.get(tabId)?.model
  }

  /** 内容变化是不是正在载入磁盘内容（不是用户打字）。 */
  isApplyingDisk(tabId: string): boolean {
    return this.#applyingDisk === tabId
  }

  loadedRevision(tabId: string): number {
    return this.#entries.get(tabId)?.loadedRevision ?? -1
  }

  ensure(tabId: string, sessionId: string, path: string): DocumentState {
    const existing = this.#entries.get(tabId)
    if (existing !== undefined) return existing.state
    const state: DocumentState = {
      sessionId, path, phase: 'idle', version: undefined, dirty: false, saving: false, conflict: undefined, message: undefined,
    }
    this.#entries.set(tabId, { key: tabId, state, model: undefined, savedAlternativeVersionId: 0, loadedRevision: -1, viewState: null })
    this.#emit()
    return state
  }

  update(tabId: string, patch: Partial<DocumentState>): void {
    const entry = this.#entries.get(tabId)
    if (entry === undefined) return
    entry.state = { ...entry.state, ...patch }
    this.#emit()
  }

  beginLoad(tabId: string): void {
    const entry = this.#entries.get(tabId)
    if (entry === undefined || entry.model !== undefined) return
    this.update(tabId, { phase: 'loading', message: undefined })
  }

  loadFailed(tabId: string, revision: number, message: string): void {
    const entry = this.#entries.get(tabId)
    if (entry === undefined) return
    entry.loadedRevision = revision
    this.update(tabId, entry.model === undefined ? { phase: 'failed', message } : { message })
  }

  /** 平台要求重读、但本地有未保存修改：不覆盖，只记下冲突。 */
  deferExternal(tabId: string, revision: number, currentVersion: string | undefined): void {
    const entry = this.#entries.get(tabId)
    if (entry === undefined) return
    entry.loadedRevision = revision
    this.update(tabId, { conflict: { kind: 'external', currentVersion } })
  }

  /** 首次读入建 model；之后只把变了的一段以一次编辑替换进去，用户可以撤销回自己的版本。 */
  applyDiskText(tabId: string, api: MonacoApi, text: string, version: string, revision: number): void {
    const entry = this.#entries.get(tabId)
    if (entry === undefined) return
    entry.loadedRevision = revision
    if (entry.model === undefined) {
      const uri = api.Uri.from({ scheme: 'dsh-cursor-edit-ui', path: `/${encodeURIComponent(tabId)}` })
      const model = api.editor.createModel(text, languageFor(api, entry.state.path), uri)
      model.onDidChangeContent(() => { this.#refreshDirty(entry.key) })
      entry.model = model
    } else {
      const model = entry.model
      this.#applyingDisk = tabId
      try {
        applyText(model, text)
      } finally {
        this.#applyingDisk = undefined
      }
    }
    entry.savedAlternativeVersionId = entry.model.getAlternativeVersionId()
    this.update(tabId, { phase: 'ready', version, dirty: false, conflict: undefined, message: undefined })
  }

  /** `alternativeVersionId` 取自发出保存请求的那一刻：保存期间继续打的字仍算未保存。 */
  markSaved(tabId: string, version: string, alternativeVersionId: number): void {
    const entry = this.#entries.get(tabId)
    if (entry?.model === undefined) return
    entry.savedAlternativeVersionId = alternativeVersionId
    this.update(tabId, {
      version,
      saving: false,
      conflict: undefined,
      message: undefined,
      dirty: entry.model.getAlternativeVersionId() !== alternativeVersionId,
    })
  }

  /** 放弃本地修改：下一次平台重读会直接覆盖 model。 */
  discardLocal(tabId: string): void {
    const entry = this.#entries.get(tabId)
    if (entry === undefined) return
    entry.loadedRevision = -1
    this.update(tabId, { dirty: false, conflict: undefined, message: undefined })
  }

  saveViewState(tabId: string, viewState: Monaco.editor.ICodeEditorViewState | null): void {
    const entry = this.#entries.get(tabId)
    if (entry !== undefined) entry.viewState = viewState
  }

  viewState(tabId: string): Monaco.editor.ICodeEditorViewState | null {
    return this.#entries.get(tabId)?.viewState ?? null
  }

  /** 文件改名 / 移走：原地把条目与 Monaco model 挪到新键，保留光标、滚动与撤销历史。 */
  retarget(fromKey: string, toKey: string, path: string, version?: string): boolean {
    const entry = this.#entries.get(fromKey)
    if (entry === undefined) return false
    if (fromKey !== toKey) {
      const existing = this.#entries.get(toKey)
      if (existing !== undefined) existing.model?.dispose()
      this.#entries.delete(fromKey)
      entry.key = toKey
      this.#entries.set(toKey, entry)
    }
    entry.state = {
      ...entry.state,
      path,
      ...(version === undefined ? {} : { version }),
    }
    this.#emit()
    return true
  }

  dispose(tabId: string): void {
    const entry = this.#entries.get(tabId)
    if (entry === undefined) return
    this.#entries.delete(tabId)
    entry.model?.dispose()
    this.#emit()
  }

  disposeAll(): void {
    for (const tabId of [...this.#entries.keys()]) this.dispose(tabId)
  }

  #refreshDirty(tabId: string): void {
    const entry = this.#entries.get(tabId)
    if (entry?.model === undefined) return
    const dirty = entry.model.getAlternativeVersionId() !== entry.savedAlternativeVersionId
    if (dirty !== entry.state.dirty) this.update(tabId, { dirty })
    for (const listener of this.#content) listener(tabId)
  }

  #emit(): void {
    for (const listener of this.#listeners) listener()
  }
}
