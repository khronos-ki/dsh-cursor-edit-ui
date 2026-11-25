import { useEffect, useRef, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import type * as Monaco from 'monaco-editor'
import type { Translate, WorkspaceFilesRemote } from '../types.ts'
import type { QuoteFeature } from '../quote/feature.ts'
import type { ReviewFeature } from '../review/feature.ts'
import type { CloseGuard } from '../shell/close-guard.ts'
import { CloseDialog } from '../shell/CloseDialog.tsx'
import type { TabView, WorkbenchTabs } from '../shell/tabs.ts'
import type { AppearanceStore } from './appearance.ts'
import { isMarkdownPath, isPreviewShortcut } from './markdown.ts'
import { MarkdownPreview } from './MarkdownPreview.tsx'
import type { MonacoRuntime } from './runtime.ts'
import { saveDocument, type SaveDeps } from './save.ts'
import type { ReadOutcome } from './source.ts'

/** Monaco 上下文键：当前标签是 Markdown 时 Ctrl+Shift+V 才归预览切换，其它文件保持原样。 */
const MARKDOWN_CONTEXT = 'dshCursorEditUi.markdown'

export interface WorkbenchEditorDeps extends SaveDeps {
  readonly runtime: MonacoRuntime
  readonly tabs: WorkbenchTabs
  /** Markdown 预览读磁盘上已保存的正文与图片。 */
  readonly read: (sessionId: string, path: string, signal: AbortSignal) => Promise<ReadOutcome>
  readonly files: Pick<WorkspaceFilesRemote, 'readBytes'>
  /** 点标签 ×：有未保存修改时先问。 */
  readonly guard: CloseGuard
  readonly t: Translate
  /** 必须在 `editor.create` 之前定好主题，否则 Monaco 创建中途抛错。 */
  readonly themeId: () => string
  /** 换行与字体：插件页设置或 dsh 字体变了就地 `updateOptions`，不重建编辑器。 */
  readonly appearance: AppearanceStore
  /** 冲突时「重新载入」：本地修改已丢弃，按绝对路径重读磁盘。 */
  readonly reopen: (sessionId: string, path: string) => void
  /** Add to Chat 浮钮与快捷键、「打开后选中范围」、引用提示。 */
  readonly quote: Pick<QuoteFeature, 'attach' | 'reveal' | 'notice'>
  /** 审改动：块的显示与按钮、顶部计数条。 */
  readonly review: Pick<ReviewFeature, 'attach' | 'Bar'>
}

const QUOTE_NOTICE_MS = 4000

/** 只有一个 Monaco 实例：切标签换 model 并存取视图状态；model 归 `Documents` 管，卸载时不释放。 */
export function createWorkbenchEditor(deps: WorkbenchEditorDeps): () => ReactNode {
  const { documents, runtime, tabs, t } = deps
  return function CreatorEditor(): ReactNode {
    const snap = useSyncExternalStore(tabs.subscribe, tabs.getSnapshot, tabs.getSnapshot)
    const active = snap.active
    const readActive = (): ReturnType<typeof documents.state> => active === undefined ? undefined : documents.state(active)
    const state = useSyncExternalStore(documents.subscribe, readActive, readActive)
    const runtimeState = useSyncExternalStore(runtime.subscribe, runtime.getState, runtime.getState)
    const api = runtimeState.status === 'ready' ? runtimeState.api : undefined
    const appearance = useSyncExternalStore(deps.appearance.subscribe, deps.appearance.getSnapshot, deps.appearance.getSnapshot)
    const revealRevision = useSyncExternalStore(deps.quote.reveal.subscribe, deps.quote.reveal.getSnapshot, deps.quote.reveal.getSnapshot)
    const quoteNotice = useSyncExternalStore(deps.quote.notice.subscribe, deps.quote.notice.getSnapshot, deps.quote.notice.getSnapshot)
    const activeTab = snap.tabs.find(tab => tab.key === active)
    const markdown = activeTab !== undefined && isMarkdownPath(activeTab.path)
    const previewing = markdown && activeTab.view === 'preview'
    const hostRef = useRef<HTMLDivElement | null>(null)
    const editorRef = useRef<Monaco.editor.IStandaloneCodeEditor | null>(null)
    const markdownKeyRef = useRef<Monaco.editor.IContextKey<boolean> | null>(null)
    const shownRef = useRef<string | undefined>(undefined)
    const activeRef = useRef(active)
    activeRef.current = active
    const previewingRef = useRef(previewing)
    previewingRef.current = previewing

    const setView = (view: TabView): void => { if (active !== undefined) tabs.setView(active, view) }

    useEffect(() => {
      if (runtime.getState().status === 'idle') void runtime.load().catch(() => {})
    }, [])

    useEffect(() => {
      const host = hostRef.current
      if (api === undefined || host === null || editorRef.current !== null) return undefined
      const editor = api.editor.create(host, {
        model: null,
        theme: deps.themeId(),
        ...deps.appearance.getSnapshot(),
        automaticLayout: true,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        fixedOverflowWidgets: true,
        unicodeHighlight: { ambiguousCharacters: false, invisibleCharacters: false },
        padding: { top: 8, bottom: 8 },
        ariaLabel: t('viewer.title'),
      })
      // addAction 的快捷键限定在本编辑器；addCommand 是全页共享的，会和别的 Monaco 实例抢 Ctrl+S。
      editor.addAction({
        id: 'dsh-cursor-edit-ui.save',
        label: t('editor.save'),
        keybindings: [api.KeyMod.CtrlCmd | api.KeyCode.KeyS],
        run: () => {
          const key = activeRef.current
          if (key !== undefined) void saveDocument(deps, key, false)
        },
      })
      markdownKeyRef.current = editor.createContextKey(MARKDOWN_CONTEXT, false)
      editor.addAction({
        id: 'dsh-cursor-edit-ui.togglePreview',
        label: t('preview.preview'),
        keybindings: [api.KeyMod.CtrlCmd | api.KeyMod.Shift | api.KeyCode.KeyV],
        precondition: MARKDOWN_CONTEXT,
        run: () => {
          const key = activeRef.current
          if (key !== undefined) tabs.setView(key, 'preview')
        },
      })
      const detachQuote = deps.quote.attach(editor, api)
      const detachReview = deps.review.attach(editor, api)
      editorRef.current = editor
      return () => {
        detachReview()
        detachQuote()
        const shown = shownRef.current
        if (shown !== undefined) documents.saveViewState(shown, editor.saveViewState())
        editor.dispose()
        editorRef.current = null
        markdownKeyRef.current = null
        shownRef.current = undefined
      }
    }, [api])

    useEffect(() => { markdownKeyRef.current?.set(markdown) }, [api, markdown])

    useEffect(() => { editorRef.current?.updateOptions(appearance) }, [api, appearance])

    // 预览时 Monaco 只是隐藏：切回编辑把焦点还给它，撤销历史、光标、滚动都还在。
    const wasPreviewingRef = useRef(previewing)
    useEffect(() => {
      if (wasPreviewingRef.current && !previewing) editorRef.current?.focus()
      wasPreviewingRef.current = previewing
    }, [previewing])

    const model = active === undefined ? undefined : documents.model(active)
    useEffect(() => {
      const editor = editorRef.current
      if (editor === null) return
      if (shownRef.current === active && editor.getModel() === (model ?? null)) return
      const previous = shownRef.current
      if (previous !== undefined && previous !== active) documents.saveViewState(previous, editor.saveViewState())
      editor.setModel(model ?? null)
      if (active !== undefined) {
        const viewState = documents.viewState(active)
        if (viewState !== null) editor.restoreViewState(viewState)
        if (!previewingRef.current) editor.focus()
      }
      shownRef.current = active
    }, [active, model, api])

    // 排在换 model 之后：恢复的视图状态不会盖掉要选中的范围。
    useEffect(() => {
      const editor = editorRef.current
      if (editor === null || active === undefined || previewing || model === undefined || editor.getModel() !== model) return
      const range = deps.quote.reveal.take(active)
      if (range === undefined) return
      const selection = { startLineNumber: range.startLine, startColumn: range.startColumn, endLineNumber: range.endLine, endColumn: range.endColumn }
      editor.setSelection(selection)
      editor.revealRangeInCenterIfOutsideViewport(selection)
      editor.focus()
    }, [active, model, api, previewing, revealRevision])

    useEffect(() => {
      if (quoteNotice === undefined) return undefined
      const timer = setTimeout(() => { deps.quote.notice.clear(quoteNotice.seq) }, QUOTE_NOTICE_MS)
      return () => { clearTimeout(timer) }
    }, [quoteNotice])

    // 非当前标签的未保存状态也会变（外部改动、对话框里保存），按集合订阅才能及时重画圆点。
    const readDirty = (): string => snap.tabs.filter(tab => documents.state(tab.key)?.dirty === true).map(tab => tab.key).join('\n')
    const dirtyKeys = new Set(useSyncExternalStore(documents.subscribe, readDirty, readDirty).split('\n'))

    const reload = (): void => {
      if (active === undefined || state === undefined) return
      documents.discardLocal(active)
      deps.reopen(state.sessionId, state.path)
    }

    const notice = snap.error ?? state?.message
    const conflict = state?.conflict
    return (
      <>
        {snap.tabs.length === 0 ? null : (
          <div className="cui-tabs" role="tablist">
            {snap.tabs.map((tab) => {
              const dirty = dirtyKeys.has(tab.key)
              return (
                <div key={tab.key} className="cui-tab" role="tab" data-active={tab.key === active ? 'true' : 'false'}
                  aria-selected={tab.key === active} title={tab.path} onClick={() => { tabs.activate(tab.key) }}>
                  <span className="cui-tab-title">{tab.title}</span>
                  <button type="button" className="cui-tab-close" data-dirty={dirty ? 'true' : 'false'} aria-label={t('tabs.close')}
                    onClick={(event) => { event.stopPropagation(); deps.guard.request(tab.key) }}>
                    <span className="cui-tab-dot">●</span>
                    <span className="cui-tab-x">×</span>
                  </button>
                </div>
              )
            })}
          </div>
        )}
        {!markdown ? null : (
          <div className="cui-md-bar" onKeyDown={(event) => {
            if (!isPreviewShortcut(event)) return
            event.preventDefault()
            setView(previewing ? 'edit' : 'preview')
          }}>
            <div className="cui-md-toggle" role="group">
              {(['edit', 'preview'] as const).map(view => (
                <button key={view} type="button" className="cui-md-mode" data-mode={view}
                  data-active={(view === 'preview') === previewing ? 'true' : 'false'} aria-pressed={(view === 'preview') === previewing}
                  title="Ctrl+Shift+V" onClick={() => { setView(view) }}>
                  {t(view === 'edit' ? 'preview.edit' : 'preview.preview')}
                </button>
              ))}
            </div>
            {previewing && state?.dirty === true ? (
              <>
                <span className="cui-md-stale">{t('preview.stale')}</span>
                <button type="button" className="dce-action cui-md-save" disabled={state.saving}
                  onClick={() => { if (active !== undefined) void saveDocument(deps, active, false) }}>
                  {t(state.saving ? 'close.saving' : 'editor.save')}
                </button>
              </>
            ) : null}
          </div>
        )}
        {previewing ? null : <deps.review.Bar active={active} />}
        {notice === undefined ? null : <div className="cui-notice">{notice}</div>}
        {conflict === undefined ? null : (
          <div className="dce-notice cui-conflict" data-tone="warn" data-kind={conflict.kind}>
            <span>{t(conflict.kind === 'stale' ? 'conflict.stale' : 'conflict.external')}</span>
            <button type="button" className="dce-action cui-conflict-reload" onClick={reload}>{t('conflict.reload')}</button>
            {conflict.kind === 'stale' ? (
              <button type="button" className="dce-action cui-conflict-overwrite"
                onClick={() => { if (active !== undefined) void saveDocument(deps, active, true) }}>
                {t('conflict.overwrite')}
              </button>
            ) : (
              <button type="button" className="dce-action cui-conflict-keep"
                onClick={() => { if (active !== undefined) documents.update(active, { conflict: undefined }) }}>
                {t('conflict.keepMine')}
              </button>
            )}
          </div>
        )}
        <div className="cui-editor-stage">
          <div className="cui-editor-host" ref={hostRef} style={{ visibility: active === undefined || previewing ? 'hidden' : 'visible' }} />
          {quoteNotice === undefined ? null : <div className="cui-quote-notice" role="status">{quoteNotice.text}</div>}
          {!previewing || activeTab === undefined ? null : (
            <MarkdownPreview key={activeTab.key} files={deps.files} read={deps.read} sessionId={activeTab.sessionId} path={activeTab.path}
              refresh={`${state?.version ?? ''}\n${state?.conflict?.currentVersion ?? ''}`} t={t}
              onExit={() => { setView('edit') }} />
          )}
        </div>
        {runtimeState.status === 'failed'
          ? <div className="cui-notice">{t('error.editorUnavailable', { message: runtimeState.message })}</div>
          : null}
        <CloseDialog guard={deps.guard} t={t} title={key => snap.tabs.find(tab => tab.key === key)?.title} />
      </>
    )
  }
}
