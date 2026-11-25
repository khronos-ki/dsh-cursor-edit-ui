import { useEffect, useRef, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import type * as Monaco from 'monaco-editor'
import type { Translate } from '../types.ts'
import type { WorkbenchTabs } from '../shell/tabs.ts'
import type { MonacoRuntime } from './runtime.ts'
import { saveDocument, type SaveDeps } from './save.ts'

export interface WorkbenchEditorDeps extends SaveDeps {
  readonly runtime: MonacoRuntime
  readonly tabs: WorkbenchTabs
  readonly t: Translate
  /** 必须在 `editor.create` 之前定好主题，否则 Monaco 创建中途抛错。 */
  readonly themeId: () => string
  readonly wrap: boolean
  /** 冲突时「重新载入」：本地修改已丢弃，按绝对路径重读磁盘。 */
  readonly reopen: (sessionId: string, path: string) => void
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
    const hostRef = useRef<HTMLDivElement | null>(null)
    const editorRef = useRef<Monaco.editor.IStandaloneCodeEditor | null>(null)
    const shownRef = useRef<string | undefined>(undefined)
    const activeRef = useRef(active)
    activeRef.current = active

    useEffect(() => {
      if (runtime.getState().status === 'idle') void runtime.load().catch(() => {})
    }, [])

    useEffect(() => {
      const host = hostRef.current
      if (api === undefined || host === null || editorRef.current !== null) return undefined
      const editor = api.editor.create(host, {
        model: null,
        theme: deps.themeId(),
        wordWrap: deps.wrap ? 'on' : 'off',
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
      editorRef.current = editor
      return () => {
        const shown = shownRef.current
        if (shown !== undefined) documents.saveViewState(shown, editor.saveViewState())
        editor.dispose()
        editorRef.current = null
        shownRef.current = undefined
      }
    }, [api])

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
        editor.focus()
      }
      shownRef.current = active
    }, [active, model, api])

    const closeTab = (key: string): void => {
      tabs.close(key)
      documents.dispose(key)
    }

    const reload = (): void => {
      if (active === undefined || state === undefined) return
      documents.discardLocal(active)
      deps.reopen(state.sessionId, state.path)
    }

    const notice = snap.error ?? state?.message
    return (
      <>
        {snap.tabs.length === 0 ? null : (
          <div className="cui-tabs" role="tablist">
            {snap.tabs.map((tab) => {
              const dirty = documents.state(tab.key)?.dirty === true
              return (
                <div key={tab.key} className="cui-tab" role="tab" data-active={tab.key === active ? 'true' : 'false'}
                  aria-selected={tab.key === active} title={tab.path} onClick={() => { tabs.activate(tab.key) }}>
                  <span className="cui-tab-title">{tab.title}</span>
                  <button type="button" className="cui-tab-close" aria-label={t('tabs.close')}
                    onClick={(event) => { event.stopPropagation(); closeTab(tab.key) }}>
                    {dirty ? '●' : '×'}
                  </button>
                </div>
              )
            })}
          </div>
        )}
        {notice === undefined ? null : <div className="cui-notice">{notice}</div>}
        {state?.conflict === undefined ? null : (
          <div className="dce-notice" data-tone="warn">
            <span>{t(state.conflict.kind === 'stale' ? 'conflict.stale' : 'conflict.external')}</span>
            <button type="button" className="dce-action" onClick={reload}>{t('conflict.reload')}</button>
            <button type="button" className="dce-action"
              onClick={() => { if (active !== undefined) void saveDocument(deps, active, true) }}>
              {t('conflict.overwrite')}
            </button>
          </div>
        )}
        <div className="cui-editor-host" ref={hostRef} style={{ visibility: active === undefined ? 'hidden' : 'visible' }} />
        {runtimeState.status === 'failed'
          ? <div className="cui-notice">{t('error.editorUnavailable', { message: runtimeState.message })}</div>
          : null}
      </>
    )
  }
}
