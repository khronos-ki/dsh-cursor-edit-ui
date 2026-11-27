import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import type * as Monaco from 'monaco-editor'
import type { Translate, WorkspaceFilesRemote } from '../types.ts'
import type { QuoteFeature } from '../quote/feature.ts'
import { relativeToRoot } from '../quote/reference.ts'
import type { ReviewFeature } from '../review/feature.ts'
import type { CloseGuard } from '../shell/close-guard.ts'
import { editorPlaceholder, tabWheelDelta, visibleTabScrollLeft, type TabView, type WorkbenchTabs } from '../shell/tabs.ts'
import { fontFamilyForFile, type AppearanceStore } from './appearance.ts'
import type { Autosave } from './autosave.ts'
import { isMarkdownPath, isPreviewShortcut } from './markdown.ts'
import { MediaPane } from './MediaPane.tsx'
import { MarkdownPreview } from './MarkdownPreview.tsx'
import { isMediaPath } from '../../shared/media.ts'
import type { MonacoApi, MonacoRuntime } from './runtime.ts'
import { saveDocument, type SaveDeps } from './save.ts'

/** Monaco 上下文键：当前标签是 Markdown 时 Ctrl+Shift+V 才归预览切换，其它文件保持原样。 */
const MARKDOWN_CONTEXT = 'dshCursorEditUi.markdown'

export interface WorkbenchEditorDeps extends SaveDeps {
  readonly runtime: MonacoRuntime
  readonly tabs: WorkbenchTabs
  /** Markdown 预览里的本地图片仍从磁盘读。 */
  readonly files: Pick<WorkspaceFilesRemote, 'readBytes'>
  /** 点标签 ×：先写出再关。 */
  readonly guard: CloseGuard
  readonly autosave: Pick<Autosave, 'flush' | 'defer'>
  readonly t: Translate
  /** 必须在 `editor.create` 之前登记并返回主题 id，否则 Monaco 创建中途抛错。 */
  readonly applyTheme: (api: MonacoApi) => string
  /** 换行与字体：插件页设置或 dsh 字体变了就地 `updateOptions`，不重建编辑器。 */
  readonly appearance: AppearanceStore
  /** 冲突时「重新载入」：本地修改已丢弃，按绝对路径重读磁盘。 */
  readonly reopen: (sessionId: string, path: string) => void
  /** 添加到对话浮钮与快捷键、「打开后选中范围」、引用提示。 */
  readonly quote: Pick<QuoteFeature, 'attach' | 'reveal' | 'notice'>
  /** 审改动：块的显示与按钮、顶部计数条。 */
  readonly review: Pick<ReviewFeature, 'attach' | 'Bar'>
  /** 右键标签弹出菜单；dsh 没有菜单服务时缺省。 */
  readonly openTabMenu?: (key: string, point: { readonly x: number; readonly y: number }) => void
}

const QUOTE_NOTICE_MS = 4000

function MissingFileIcon(): ReactNode {
  return (
    <svg className="cui-editor-empty-icon" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
      <path fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"
        d="M9 5.5h9.5L23.5 11v15.5H9zM18.5 5.5V11H23.5" />
      <path fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" d="M13 16.5l6 6M19 16.5l-6 6" />
    </svg>
  )
}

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
    const colorize = useMemo(
      () => api === undefined ? undefined : (code: string, lang: string) => api.editor.colorize(code, lang, {}),
      [api],
    )
    const appearance = useSyncExternalStore(deps.appearance.subscribe, deps.appearance.getSnapshot, deps.appearance.getSnapshot)
    const revealRevision = useSyncExternalStore(deps.quote.reveal.subscribe, deps.quote.reveal.getSnapshot, deps.quote.reveal.getSnapshot)
    const quoteNotice = useSyncExternalStore(deps.quote.notice.subscribe, deps.quote.notice.getSnapshot, deps.quote.notice.getSnapshot)
    const placeholder = editorPlaceholder(active, snap.blank)
    const activeTab = placeholder === undefined ? snap.tabs.find(tab => tab.key === active) : undefined
    const markdown = activeTab !== undefined && isMarkdownPath(activeTab.path)
    const media = activeTab !== undefined && isMediaPath(activeTab.path)
    const previewing = markdown && activeTab.view === 'preview'
    const fontFamily = fontFamilyForFile(markdown, appearance)
    const tabsRef = useRef<HTMLDivElement | null>(null)
    const hostRef = useRef<HTMLDivElement | null>(null)
    const editorRef = useRef<Monaco.editor.IStandaloneCodeEditor | null>(null)
    const markdownKeyRef = useRef<Monaco.editor.IContextKey<boolean> | null>(null)
    const shownRef = useRef<string | undefined>(undefined)
    const activeRef = useRef(active)
    activeRef.current = active
    const previewingRef = useRef(previewing)
    previewingRef.current = previewing

    const setView = (view: TabView): void => {
      if (active === undefined) return
      if (view === 'preview') void deps.autosave.flush(active)
      tabs.setView(active, view)
    }

    useEffect(() => {
      if (runtime.getState().status === 'idle') void runtime.load().catch(() => {})
    }, [])

    useEffect(() => {
      const host = hostRef.current
      if (api === undefined || host === null || editorRef.current !== null) return undefined
      const editor = api.editor.create(host, {
        model: null,
        theme: deps.applyTheme(api),
        ...deps.appearance.getSnapshot(),
        fontFamily: fontFamilyForFile(markdown, deps.appearance.getSnapshot()),
        automaticLayout: true,
        minimap: { enabled: false },
        glyphMargin: false,
        overviewRulerLanes: 0,
        overviewRulerBorder: false,
        renderLineHighlight: 'all',
        scrollBeyondLastLine: false,
        fixedOverflowWidgets: true,
        unicodeHighlight: { ambiguousCharacters: false, invisibleCharacters: false },
        padding: { top: 12, bottom: 16 },
        ariaLabel: t('viewer.title'),
      })
      // addAction 的快捷键限定在本编辑器；addCommand 是全页共享的，会和别的 Monaco 实例抢 Ctrl+S。
      editor.addAction({
        id: 'dsh-cursor-edit-ui.save',
        label: t('editor.save'),
        keybindings: [api.KeyMod.CtrlCmd | api.KeyCode.KeyS],
        run: () => {
          const key = activeRef.current
          if (key !== undefined) void deps.autosave.flush(key)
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
          if (key !== undefined) {
            void deps.autosave.flush(key)
            tabs.setView(key, 'preview')
          }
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

    useEffect(() => { editorRef.current?.updateOptions({ ...appearance, fontFamily }) }, [api, appearance, fontFamily])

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
      if (model !== undefined && editor.getModel() === model) {
        shownRef.current = active
        return
      }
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
      const strip = tabsRef.current
      const el = strip?.querySelector('[data-active="true"]')
      if (!(strip instanceof HTMLElement) || !(el instanceof HTMLElement)) return
      const s = strip.getBoundingClientRect()
      const r = el.getBoundingClientRect()
      const tabLeft = r.left - s.left + strip.scrollLeft
      strip.scrollLeft = visibleTabScrollLeft(strip.scrollLeft, strip.clientWidth, tabLeft, r.width)
    }, [active, snap.tabs.length])

    useEffect(() => {
      if (quoteNotice === undefined) return undefined
      const timer = setTimeout(() => { deps.quote.notice.clear(quoteNotice.seq) }, QUOTE_NOTICE_MS)
      return () => { clearTimeout(timer) }
    }, [quoteNotice])

    const reload = (): void => {
      if (active === undefined || state === undefined) return
      documents.discardLocal(active)
      deps.reopen(state.sessionId, state.path)
    }

    const notice = placeholder !== undefined ? undefined : (snap.error ?? state?.message)
    const conflict = placeholder !== undefined ? undefined : state?.conflict
    return (
      <>
        <div className="cui-chrome">
          {snap.tabs.length === 0 ? null : (
            <div ref={tabsRef} className="cui-tabs" role="tablist" onWheel={(event) => {
              const strip = event.currentTarget
              const delta = tabWheelDelta(event, strip.clientWidth)
              if (delta !== 0 && strip.scrollWidth > strip.clientWidth) strip.scrollLeft += delta
            }}>
              {snap.tabs.map((tab) => (
                <div key={tab.key} className="cui-tab" role="tab" data-active={tab.key === active ? 'true' : 'false'}
                  aria-selected={tab.key === active} title={tab.path} onClick={() => { tabs.activate(tab.key) }}
                  onContextMenu={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    deps.openTabMenu?.(tab.key, { x: event.clientX, y: event.clientY })
                  }}>
                  <span className="cui-tab-title">{tab.title}</span>
                  <button type="button" className="cui-tab-close" aria-label={t('tabs.close')}
                    onClick={(event) => { event.stopPropagation(); void deps.guard.request(tab.key) }}>×</button>
                </div>
              ))}
            </div>
          )}
        </div>
        {activeTab === undefined ? null : (
          <div className="cui-md-bar" onKeyDown={(event) => {
            if (!markdown || !isPreviewShortcut(event)) return
            event.preventDefault()
            setView(previewing ? 'edit' : 'preview')
          }}>
            <span className="cui-md-path" title={activeTab.path}>{relativeToRoot(snap.cwd, activeTab.path)}</span>
            {previewing || media ? null : <deps.review.Bar active={active} />}
            {!markdown ? null : (
              <div className="cui-md-toggle" role="group">
                {(['preview', 'edit'] as const).map(view => (
                  <button key={view} type="button" className="cui-md-mode" data-mode={view}
                    data-active={(view === 'preview') === previewing ? 'true' : 'false'} aria-pressed={(view === 'preview') === previewing}
                    title="Ctrl+Shift+V" onClick={() => { setView(view) }}>
                    {t(view === 'edit' ? 'preview.edit' : 'preview.preview')}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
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
                onClick={() => {
                  if (active === undefined) return
                  documents.update(active, { conflict: undefined })
                  deps.autosave.defer(active)
                }}>
                {t('conflict.keepMine')}
              </button>
            )}
          </div>
        )}
        <div className="cui-editor-stage">
          <div className="cui-editor-host" ref={hostRef}
            style={{ visibility: placeholder !== undefined || previewing || media ? 'hidden' : 'visible' }} />
          {placeholder === undefined ? null : (
            <div className="cui-editor-empty">
              {placeholder === 'missing' ? <MissingFileIcon /> : null}
              {t(placeholder === 'missing' ? 'editor.missing' : placeholder === 'not-text' ? 'editor.notText' : 'editor.empty')}
            </div>
          )}
          {quoteNotice === undefined ? null : <div className="cui-quote-notice" role="status">{quoteNotice.text}</div>}
          {!previewing || activeTab === undefined ? null : (
            <MarkdownPreview key={activeTab.key} files={deps.files} sessionId={activeTab.sessionId} path={activeTab.path}
              text={model?.getValue() ?? ''} t={t} colorize={colorize}
              onExit={() => { setView('edit') }} />
          )}
          {!media || activeTab === undefined || placeholder !== undefined ? null : (
            <MediaPane sessionId={activeTab.sessionId} path={activeTab.path} t={t} />
          )}
        </div>
        {runtimeState.status === 'failed'
          ? <div className="cui-notice">{t('error.editorUnavailable', { message: runtimeState.message })}</div>
          : null}
      </>
    )
  }
}
