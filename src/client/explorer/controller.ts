import type { PlatformLogger, Translate, WorkspaceFilesRemote } from '../types.ts'
import type { FsFollow } from '../shell/follow-fs.ts'
import { TreeDirWatch } from './dir-watch.ts'
import { fsFailureText, type FsCall, type FsOutcome } from './fs-client.ts'
import { clickSelection, contextSelection, EMPTY_SELECTION, opensOnClick, type ClickModifiers } from './selection.ts'
import { joinPath, listPath, TreeModel, type TreeRow, type TreeSnapshot } from './tree.ts'
import { baseName, canDropInto, clipboardPaths, keyFolder, nameProblem, parentKey, relativeKey, topLevel } from './tree-paths.ts'

export type EditState =
  | { readonly kind: 'create'; readonly entry: 'file' | 'directory'; readonly dir: string }
  | { readonly kind: 'rename'; readonly key: string }

export interface ExplorerView {
  readonly edit: EditState | undefined
  readonly notice: { readonly seq: number; readonly text: string } | undefined
  /** 拖拽悬停的目标文件夹；根为空串。 */
  readonly dropTarget: string | undefined
  /** 「在文件栏中定位」触发的滚入目标。 */
  readonly revealed: { readonly seq: number; readonly key: string } | undefined
  readonly busy: boolean
}

/** 右键菜单捕获的目标：按下右键那一刻的选择。 */
export interface MenuTarget {
  readonly sessionId: string
  /** 右键点中的项；点在空白处为 `null`。 */
  readonly key: string | null
  readonly keys: readonly string[]
  /** 新建落在哪个文件夹。 */
  readonly dir: string
}

export interface ExplorerDeps {
  readonly list: WorkspaceFilesRemote['list']
  readonly fs: (call: FsCall) => Promise<FsOutcome>
  readonly follow: Pick<FsFollow, 'unsavedKeys' | 'closeUnder' | 'moved'> & Partial<Pick<FsFollow, 'pauseUnder' | 'resume'>>
  /** 改名 / 移动前先把未写出的标签写盘；全部干净才继续。 */
  readonly flush: (keys: readonly string[]) => Promise<boolean>
  /** `path` 是绝对路径。 */
  readonly open: (sessionId: string, path: string) => void
  readonly clipboard: { writeText(text: string): Promise<void> }
  readonly reveal: (sessionId: string, path: string) => Promise<FsOutcome>
  readonly t: Translate
  readonly changes?: WorkspaceFilesRemote['changes']
  readonly logger?: Pick<PlatformLogger, 'info' | 'warn'>
}

const IDLE: ExplorerView = { edit: undefined, notice: undefined, dropTarget: undefined, revealed: undefined, busy: false }

/** 文件栏的状态与文件操作；界面只管画和转发事件。 */
export class ExplorerController {
  readonly tree = new TreeModel()
  readonly #deps: ExplorerDeps
  readonly #stash = new Map<string, TreeSnapshot>()
  #sessionId: string | undefined
  #root: string | undefined
  #abort: AbortController | undefined
  #view: ExplorerView = IDLE
  #dragging: readonly string[] = []
  #seq = 0
  #locateSeq = 0
  readonly #listeners = new Set<() => void>()
  readonly #watch: TreeDirWatch
  readonly #dirty = new Set<string>()
  readonly #reading = new Map<string, Promise<void>>()

  constructor(deps: ExplorerDeps) {
    this.#deps = deps
    this.#watch = new TreeDirWatch({
      changes: (sessionId, path, signal) => {
        const follow = this.#deps.changes
        if (follow === undefined) return (async function* () {})()
        return follow(sessionId, path, signal)
      },
      onInvalidate: dir => { this.#invalidate(dir) },
      onAbsent: dir => { this.#dirGone(dir) },
      ...(deps.logger === undefined ? {} : { logger: deps.logger }),
    })
  }

  readonly getSnapshot = (): ExplorerView => this.#view

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => { this.#listeners.delete(listener) }
  }

  get sessionId(): string | undefined {
    return this.#sessionId
  }

  /** 换项目换一份树；同一项目只换会话 id，展开状态留下。 */
  bind(sessionId: string | undefined, root: string | undefined): void {
    const nextRoot = root === '' ? undefined : root
    if (sessionId === this.#sessionId && nextRoot === this.#root) return
    if (nextRoot === this.#root && nextRoot !== undefined) {
      this.#sessionId = sessionId
      this.#dragging = []
      this.#patch({ dropTarget: undefined, edit: undefined })
      this.#syncWatches()
      return
    }
    this.#stashCurrent()
    this.#abort?.abort()
    this.#abort = undefined
    this.#sessionId = sessionId
    this.#root = nextRoot
    this.#dragging = []
    this.#set(IDLE)
    if (this.#sessionId === undefined || this.#root === undefined) {
      this.tree.reset()
      this.#syncWatches()
      return
    }
    const saved = this.#stash.get(this.#root)
    this.#abort = new AbortController()
    if (saved !== undefined) {
      this.tree.restore(saved)
      this.#syncWatches()
      void this.#refresh(this.tree.loadedDirs())
      return
    }
    this.tree.reset()
    void this.load('')
  }

  #stashCurrent(): void {
    if (this.#root === undefined) return
    this.#stash.set(this.#root, this.tree.take())
  }

  unbind(): void {
    this.bind(undefined, undefined)
  }

  /** `quiet`：文件操作后的重读，旧子项留着直到新结果到，不闪「正在读取」。 */
  async load(dir: string, quiet = false): Promise<void> {
    const sessionId = this.#sessionId
    const root = this.#root
    const signal = this.#abort?.signal
    if (sessionId === undefined || root === undefined || signal === undefined) return
    if (!quiet || this.tree.children(dir) === undefined) this.tree.setChildren(dir, { status: 'loading' })
    this.#syncWatches()
    const failed = (message: string): void => {
      this.tree.setChildren(dir, { status: 'failed', message: this.#deps.t('explorer.loadFailed', { message }) })
    }
    try {
      const result = await this.#deps.list(sessionId, listPath(root, dir), signal)
      // 换会话后旧请求的结果不能落进新树。
      if (signal.aborted) return
      if (result.ok) this.tree.setChildren(dir, { status: 'ready', entries: result.value.entries, truncated: result.value.truncated })
      else failed(result.error.message)
    } catch (error) {
      if (signal.aborted) return
      failed(error instanceof Error ? error.message : String(error))
    }
    if (!signal.aborted) this.#syncWatches()
  }

  async #refresh(dirs: Iterable<string>): Promise<void> {
    const loaded = new Set(this.tree.loadedDirs())
    await Promise.all([...new Set(dirs)].filter(dir => loaded.has(dir) || this.tree.isExpanded(dir)).map(dir => this.load(dir, true)))
  }

  async refresh(): Promise<void> {
    await this.#refresh(['', ...this.tree.loadedDirs()])
  }

  #abs(key: string): string {
    return listPath(this.#root ?? '', key)
  }

  click(row: TreeRow, mods: ClickModifiers, order: readonly string[]): void {
    this.tree.setSelection(clickSelection(this.tree.selection(), order, row.path, mods))
    if (!opensOnClick(mods) || this.#sessionId === undefined) return
    if (row.type === 'directory') {
      const open = this.tree.toggle(row.path)
      this.#syncWatches()
      if (open) void this.load(row.path, this.tree.children(row.path) !== undefined)
    } else if (row.type === 'file') {
      this.#deps.open(this.#sessionId, this.#abs(row.path))
    }
  }

  clearSelection(): void {
    this.tree.setSelection(EMPTY_SELECTION)
  }

  /**
   * 切到标签或从对话打开文件时，展开祖先文件夹、列出并选中该文件，好滚入视野。
   * `absolute` 是宿主绝对路径。
   */
  async locate(absolute: string): Promise<string | undefined> {
    const sessionId = this.#sessionId
    const root = this.#root
    if (sessionId === undefined || root === undefined) return undefined
    const key = relativeKey(root, absolute)
    if (key === undefined || key === '') return undefined
    const seq = ++this.#locateSeq
    const fold = keyFolder(root)
    const parts = key.split('/')
    let dir = ''
    for (let i = 0; i < parts.length - 1; i++) {
      if (seq !== this.#locateSeq || this.#sessionId !== sessionId) return undefined
      if (this.tree.children(dir)?.status !== 'ready') {
        await this.load(dir, this.tree.children(dir) !== undefined)
        if (seq !== this.#locateSeq || this.#sessionId !== sessionId) return undefined
      }
      const node = this.tree.children(dir)
      const segment = parts[i]
      if (segment === undefined) return undefined
      const name = node?.status === 'ready'
        ? (node.entries.find(entry => fold(entry.name) === fold(segment))?.name ?? segment)
        : segment
      dir = joinPath(dir, name)
      this.tree.expand(dir)
      this.#syncWatches()
    }
    if (dir !== '' && this.tree.children(dir)?.status !== 'ready') {
      if (seq !== this.#locateSeq || this.#sessionId !== sessionId) return undefined
      await this.load(dir, this.tree.children(dir) !== undefined)
      if (seq !== this.#locateSeq || this.#sessionId !== sessionId) return undefined
    }
    const last = parts.at(-1)
    if (last === undefined) return undefined
    const node = this.tree.children(dir)
    const exact = node?.status === 'ready'
      ? (node.entries.find(entry => fold(entry.name) === fold(last))?.name ?? last)
      : last
    const target = joinPath(dir, exact)
    this.tree.setSelection({ items: [target], anchor: target })
    return target
  }

  /** 标签右键「在文件栏中定位」：展开祖先文件夹、单选该文件并通知视图滚到中间。 */
  async revealInTree(absolute: string): Promise<void> {
    const key = await this.locate(absolute)
    if (key === undefined) return
    this.#seq += 1
    this.#patch({ revealed: { seq: this.#seq, key } })
  }

  /** 右键：先按规则改选择，再给出菜单目标。 */
  menuTarget(row: TreeRow | undefined): MenuTarget | undefined {
    if (this.#sessionId === undefined) return undefined
    if (row === undefined) {
      this.clearSelection()
      return { sessionId: this.#sessionId, key: null, keys: [], dir: '' }
    }
    const selection = contextSelection(this.tree.selection(), row.path)
    this.tree.setSelection(selection)
    const dir = row.type === 'directory' ? row.path : parentKey(row.path)
    return { sessionId: this.#sessionId, key: row.path, keys: selection.items, dir }
  }

  beginCreate(dir: string, entry: 'file' | 'directory'): void {
    if (dir !== '') {
      this.tree.expand(dir)
      this.#syncWatches()
      if (this.tree.children(dir) === undefined) void this.load(dir)
    }
    this.#patch({ edit: { kind: 'create', entry, dir } })
  }

  async beginRename(key: string): Promise<void> {
    if (!(await this.#ensureClean([key]))) return
    this.#patch({ edit: { kind: 'rename', key } })
  }

  cancelEdit(): void {
    if (this.#view.edit !== undefined) this.#patch({ edit: undefined })
  }

  /** @returns 编辑是否结束（失败时留着输入框让人改）。 */
  async commitEdit(name: string): Promise<boolean> {
    const edit = this.#view.edit
    const sessionId = this.#sessionId
    if (edit === undefined || sessionId === undefined || this.#view.busy) return true
    const trimmed = name.trim()
    const problem = nameProblem(trimmed)
    const unchanged = edit.kind === 'rename' && trimmed === baseName(edit.key)
    if (problem === 'empty' || unchanged) {
      this.cancelEdit()
      return true
    }
    if (problem === 'invalid') {
      this.#notify(this.#deps.t('fs.badName', { name: trimmed }))
      return false
    }
    const dir = edit.kind === 'create' ? edit.dir : parentKey(edit.key)
    const key = joinPath(dir, trimmed)
    const snapshot = edit.kind === 'rename' ? this.tree.take() : undefined
    if (edit.kind === 'rename') {
      this.#pauseWatchesUnder([edit.key])
      this.tree.remap(edit.key, key)
      this.tree.setSelection({ items: [key], anchor: key })
      this.#patch({ busy: true, edit: undefined })
    } else {
      this.#patch({ busy: true })
    }
    const outcome = edit.kind === 'create'
      ? await this.#deps.fs({ sessionId, op: edit.entry === 'file' ? 'create' : 'mkdir', path: this.#abs(key) })
      : await this.#deps.fs({ sessionId, op: 'rename', path: this.#abs(edit.key), to: this.#abs(key) })
    if (sessionId !== this.#sessionId) return true
    if (!outcome.ok) {
      if (snapshot !== undefined) this.tree.restore(snapshot)
      this.#patch({ busy: false, edit })
      if (edit.kind === 'rename') this.#resumeWatches()
      this.#fail(outcome, edit.kind === 'rename' && outcome.code === 'not-found' ? baseName(edit.key) : trimmed)
      if (outcome.code === 'not-found') void this.#refresh([dir])
      return false
    }
    this.#patch({ busy: false, edit: undefined })
    if (edit.kind === 'rename') {
      await this.#deps.follow.moved(this.#root ?? '', edit.key, key)
      this.#resumeWatches()
    }
    await this.#refresh([dir])
    this.tree.setSelection({ items: [key], anchor: key })
    if (edit.kind === 'create' && edit.entry === 'file') this.#deps.open(sessionId, this.#abs(key))
    return true
  }

  async copyPaths(keys: readonly string[], kind: 'absolute' | 'relative'): Promise<void> {
    if (keys.length === 0 || this.#root === undefined) return
    try {
      await this.#deps.clipboard.writeText(clipboardPaths(this.#root, keys, kind))
    } catch (error) {
      this.#notify(this.#deps.t('fs.failed', { message: error instanceof Error ? error.message : String(error) }))
    }
  }

  async reveal(key: string): Promise<void> {
    const sessionId = this.#sessionId
    if (sessionId === undefined || this.#root === undefined) return
    const outcome = await this.#deps.reveal(sessionId, this.#abs(key))
    if (sessionId !== this.#sessionId) return
    if (!outcome.ok) this.#fail(outcome, baseName(key))
  }

  /** 立刻删，不确认。 */
  async requestDelete(keys: readonly string[]): Promise<void> {
    const top = topLevel(keys)
    const sessionId = this.#sessionId
    if (top.length === 0 || sessionId === undefined || this.#view.busy) return
    this.#patch({ busy: true })
    this.#pauseWatchesUnder(top)
    let failure: { outcome: FsOutcome & { ok: false }; key: string } | undefined
    for (const key of top) {
      const outcome = await this.#deps.fs({ sessionId, op: 'delete', path: this.#abs(key) })
      if (sessionId !== this.#sessionId) return
      if (outcome.ok || outcome.code === 'not-found') {
        this.tree.forget(key)
        this.#deps.follow.closeUnder(this.#root ?? '', [key])
      }
      if (!outcome.ok) failure ??= { outcome, key }
    }
    this.#patch({ busy: false })
    this.#resumeWatches()
    if (failure !== undefined) this.#fail(failure.outcome, baseName(failure.key))
    await this.#refresh(top.map(parentKey))
  }

  /** @returns 拖走哪些项：拖的是选中项就拖全部选中项，否则只拖这一项并选中它。 */
  startDrag(key: string): readonly string[] {
    const selection = contextSelection(this.tree.selection(), key)
    this.tree.setSelection(selection)
    this.#dragging = topLevel(selection.items)
    return this.#dragging
  }

  /** 正在拖的是不是本文件栏里的项（外面拖进来的文件不管）。 */
  isDragging(): boolean {
    return this.#dragging.length > 0
  }

  /** @returns 能不能放进 `dir`。 */
  dragOver(dir: string): boolean {
    const ok = canDropInto(this.#dragging, dir)
    const target = ok ? dir : undefined
    if (target !== this.#view.dropTarget) this.#patch({ dropTarget: target })
    return ok
  }

  dragLeave(): void {
    if (this.#view.dropTarget !== undefined) this.#patch({ dropTarget: undefined })
  }

  endDrag(): void {
    this.#dragging = []
    this.dragLeave()
  }

  async drop(dir: string): Promise<void> {
    const sources = this.#dragging.filter(source => parentKey(source) !== dir)
    const valid = canDropInto(this.#dragging, dir)
    this.endDrag()
    const sessionId = this.#sessionId
    if (!valid || sessionId === undefined || this.#view.busy || !(await this.#ensureClean(sources))) return
    this.#patch({ busy: true })
    this.#pauseWatchesUnder(sources)
    const touched = new Set<string>([dir])
    for (const source of sources) {
      const to = joinPath(dir, baseName(source))
      const outcome = await this.#deps.fs({ sessionId, op: 'move', path: this.#abs(source), to: this.#abs(to) })
      if (sessionId !== this.#sessionId) return
      touched.add(parentKey(source))
      if (!outcome.ok) {
        this.#fail(outcome, outcome.code === 'exists' ? baseName(to) : baseName(source))
        continue
      }
      this.tree.remap(source, to)
      await this.#deps.follow.moved(this.#root ?? '', source, to)
    }
    this.#patch({ busy: false })
    if (dir !== '') {
      this.tree.expand(dir)
    }
    this.#resumeWatches()
    await this.#refresh(touched)
  }

  dismissNotice(seq: number): void {
    if (this.#view.notice?.seq === seq) this.#patch({ notice: undefined })
  }

  /** 改名、移动前先写出还在编辑器里的字。 */
  async #ensureClean(keys: readonly string[]): Promise<boolean> {
    const unsaved = this.#deps.follow.unsavedKeys(this.#root ?? '', keys)
    if (unsaved.length === 0) return true
    return await this.#deps.flush(unsaved)
  }

  #syncWatches(): void {
    if (this.#deps.changes === undefined || this.#sessionId === undefined || this.#root === undefined) {
      this.#watch.sync(undefined)
      return
    }
    this.#watch.sync({ sessionId: this.#sessionId, root: this.#root, dirs: this.tree.loadedDirs() })
  }

  /** 改名 / 移动 / 删除前先退订该文件夹与子文件夹、以及其下已打开标签的监听。 */
  #pauseWatchesUnder(keys: readonly string[]): void {
    if (this.#root === undefined) return
    const fold = keyFolder(this.#root)
    const folded = keys.map(fold)
    const under = (dir: string): boolean => {
      const mine = fold(dir)
      return folded.some(base => mine === base || mine.startsWith(`${base}/`))
    }
    if (this.#deps.changes !== undefined && this.#sessionId !== undefined) {
      this.#watch.sync({
        sessionId: this.#sessionId,
        root: this.#root,
        dirs: this.tree.loadedDirs().filter(dir => !under(dir)),
      })
    }
    this.#deps.follow.pauseUnder?.(this.#root, keys)
  }

  #resumeWatches(): void {
    this.#syncWatches()
    this.#deps.follow.resume?.()
  }

  #invalidate(dir: string): void {
    if (this.#sessionId === undefined || this.#root === undefined) return
    this.#dirty.add(dir)
    if (this.#reading.has(dir)) return
    const run = this.#drain(dir)
    this.#reading.set(dir, run)
  }

  async #drain(dir: string): Promise<void> {
    try {
      while (this.#dirty.has(dir) && this.#sessionId !== undefined) {
        this.#dirty.delete(dir)
        await this.load(dir, true)
      }
    } finally {
      this.#reading.delete(dir)
    }
  }

  #dirGone(dir: string): void {
    if (dir === '') {
      this.#invalidate('')
      return
    }
    this.tree.forget(dir)
    this.#syncWatches()
    this.#invalidate(parentKey(dir))
  }

  #fail(outcome: FsOutcome & { ok: false }, name: string): void {
    this.#notify(fsFailureText(this.#deps.t, outcome.code, name, outcome.message))
  }

  #notify(text: string): void {
    this.#seq += 1
    this.#patch({ notice: { seq: this.#seq, text } })
  }

  #patch(patch: Partial<ExplorerView>): void {
    this.#set({ ...this.#view, ...patch })
  }

  #set(view: ExplorerView): void {
    if (view === this.#view) return
    this.#view = view
    for (const listener of this.#listeners) listener()
  }
}
