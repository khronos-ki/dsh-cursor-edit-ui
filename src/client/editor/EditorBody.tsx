import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import type * as Monaco from 'monaco-editor'
import { PROTOCOL, type WriteRequest } from '../../shared/protocol.ts'
import type { DocumentBody, DocumentBodyProps, PlatformLogger, RendererContent, Translate } from '../types.ts'
import type { Documents } from './documents.ts'
import type { MonacoRuntime } from './runtime.ts'
import type { ReadOutcome, WriteOutcome } from './source.ts'

export interface EditorFace {
  readonly documents: Documents
  readonly runtime: MonacoRuntime
  readonly t: Translate
  readonly logger: PlatformLogger
  readonly read: (sessionId: string, path: string, signal: AbortSignal) => Promise<ReadOutcome>
  readonly write: (request: WriteRequest) => Promise<WriteOutcome>
  /** 必须在 `editor.create` 之前定好主题，否则 Monaco 创建中途抛错。 */
  readonly themeId: () => string
}

function rendererOf(content: DocumentBodyProps['content']): RendererContent | undefined {
  return content.kind === 'renderer' ? content : undefined
}

function navigationLine(params: unknown): number | undefined {
  if (typeof params !== 'object' || params === null) return undefined
  const { line } = params as { readonly line?: unknown }
  return typeof line === 'number' && Number.isInteger(line) && line > 0 ? line : undefined
}

/** @returns 写入后的磁盘版本；没写或失败时为 `undefined`。 */
async function saveTab(face: EditorFace, tabId: string, force: boolean): Promise<string | undefined> {
  const { documents } = face
  const state = documents.state(tabId)
  const model = documents.model(tabId)
  if (state === undefined || model === undefined || state.saving) return undefined
  if (!force && !state.dirty) return undefined
  const baseVersion = force ? state.conflict?.currentVersion ?? state.version : state.version
  if (baseVersion === undefined) return undefined
  const alternativeVersionId = model.getAlternativeVersionId()
  documents.update(tabId, { saving: true, message: undefined })
  const outcome = await face.write({
    protocol: PROTOCOL, sessionId: state.sessionId, path: state.path, text: model.getValue(), baseVersion,
  })
  if (outcome.ok) {
    documents.markSaved(tabId, outcome.version, alternativeVersionId)
    return outcome.version
  }
  if (outcome.code === 'stale-version' && 'currentVersion' in outcome) {
    documents.update(tabId, { saving: false, conflict: { kind: 'stale', currentVersion: outcome.currentVersion } })
  } else if ('message' in outcome) {
    face.logger.warn('dsh-cursor-edit-ui: 保存 %s 失败（%s）：%s', state.path, outcome.code, outcome.message)
    documents.update(tabId, { saving: false, message: outcome.message })
  }
  return undefined
}

function EditorBody(props: DocumentBodyProps & { readonly face: EditorFace }): ReactNode {
  const { face, content, sessionId, resourceAddress, wrap, useTabInfo, useResource } = props
  const { documents, runtime, t } = face
  const { tab } = useTabInfo()
  const meta = useResource(resourceAddress)
  const getState = useCallback(() => documents.state(tab.id), [documents, tab.id])
  const state = useSyncExternalStore(documents.subscribe, getState, getState)
  const runtimeState = useSyncExternalStore(runtime.subscribe, runtime.getState, runtime.getState)
  const api = runtimeState.status === 'ready' ? runtimeState.api : undefined
  const hostRef = useRef<HTMLDivElement | null>(null)
  const editorRef = useRef<Monaco.editor.IStandaloneCodeEditor | null>(null)
  const contentRef = useRef(content)
  contentRef.current = content
  const absolutePath = meta.value?.absolutePath
  const diskVersionRef = useRef(meta.value?.version)
  diskVersionRef.current = meta.value?.version
  const revision = rendererOf(content)?.revision ?? 0

  useEffect(() => {
    if (runtime.getState().status === 'idle') void runtime.load().catch(() => {})
  }, [runtime])

  useEffect(() => {
    const abort = (): void => {
      editorRef.current?.dispose()
      editorRef.current = null
      documents.dispose(tab.id)
    }
    if (tab.signal.aborted) {
      abort()
      return
    }
    tab.signal.addEventListener('abort', abort, { once: true })
    return () => { tab.signal.removeEventListener('abort', abort) }
  }, [documents, tab.id, tab.signal])

  useEffect(() => {
    if (absolutePath === undefined || api === undefined) return
    const current = documents.ensure(tab.id, sessionId, absolutePath)
    if (documents.loadedRevision(tab.id) === revision) return
    if (current.dirty) {
      documents.deferExternal(tab.id, revision, diskVersionRef.current)
      return
    }
    const controller = new AbortController()
    documents.beginLoad(tab.id)
    void face.read(sessionId, absolutePath, controller.signal).then((outcome) => {
      if (controller.signal.aborted) return
      const renderer = rendererOf(contentRef.current)
      if (!outcome.ok) {
        documents.loadFailed(tab.id, revision, outcome.message)
        renderer?.failed()
        return
      }
      documents.applyDiskText(tab.id, api, outcome.text, outcome.version, revision)
      renderer?.loaded(outcome.version)
    }, (error: unknown) => {
      if (controller.signal.aborted) return
      documents.loadFailed(tab.id, revision, t('error.readFailed', { message: error instanceof Error ? error.message : String(error) }))
      rendererOf(contentRef.current)?.failed()
    })
    return () => { controller.abort() }
  }, [absolutePath, api, documents, face, revision, sessionId, t, tab.id])

  const save = useCallback((force: boolean) => {
    void saveTab(face, tab.id, force).then((version) => {
      if (version !== undefined) rendererOf(contentRef.current)?.loaded(version)
    })
  }, [face, tab.id])
  const saveRef = useRef(save)
  saveRef.current = save

  const ready = state?.phase === 'ready'
  useEffect(() => {
    const host = hostRef.current
    const model = documents.model(tab.id)
    if (api === undefined || host === null || model === undefined || editorRef.current !== null) return
    const editor = api.editor.create(host, {
      model,
      theme: face.themeId(),
      wordWrap: wrap ? 'on' : 'off',
      automaticLayout: true,
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      fixedOverflowWidgets: true,
      unicodeHighlight: { ambiguousCharacters: false, invisibleCharacters: false },
      padding: { top: 8, bottom: 8 },
      ariaLabel: t('viewer.title'),
    })
    const viewState = documents.viewState(tab.id)
    if (viewState !== null) editor.restoreViewState(viewState)
    editor.addCommand(api.KeyMod.CtrlCmd | api.KeyCode.KeyS, () => { saveRef.current(false) })
    editorRef.current = editor
    return () => {
      // 标签页关闭时 abort 已先行销毁编辑器与 model。
      if (editorRef.current !== editor) return
      documents.saveViewState(tab.id, editor.saveViewState())
      editor.dispose()
      editorRef.current = null
    }
    // wrap 不进依赖：它由下面的 effect 同步，重建编辑器会丢掉视图状态。
  }, [api, documents, face, ready, t, tab.id])

  useEffect(() => {
    editorRef.current?.updateOptions({ wordWrap: wrap ? 'on' : 'off' })
  }, [wrap, ready])

  const answeredNavigation = useRef(-1)
  useEffect(() => {
    const editor = editorRef.current
    const line = navigationLine(tab.navigation.params)
    if (editor === null || line === undefined || answeredNavigation.current === tab.navigation.revision) return
    answeredNavigation.current = tab.navigation.revision
    editor.revealLineInCenter(line)
    editor.setPosition({ lineNumber: line, column: 1 })
    editor.focus()
  }, [ready, tab.navigation.params, tab.navigation.revision])

  const reloadFromDisk = (): void => {
    documents.discardLocal(tab.id)
    rendererOf(contentRef.current)?.reload()
  }

  const notice = state?.conflict !== undefined
    ? (
      <div className="dce-notice" data-tone="warn">
        <span>{t(state.conflict.kind === 'stale' ? 'conflict.stale' : 'conflict.external')}</span>
        <button type="button" className="dce-action" onClick={reloadFromDisk}>{t('conflict.reload')}</button>
        <button type="button" className="dce-action" onClick={() => { save(true) }}>{t('conflict.overwrite')}</button>
      </div>
    )
    : state?.message !== undefined && ready
      ? <div className="dce-notice" data-tone="error"><span>{state.message}</span></div>
      : null

  const overlayText = runtimeState.status === 'failed'
    ? t('error.editorUnavailable', { message: runtimeState.message })
    : meta.status === 'failed'
      ? t('error.readFailed', { message: meta.failure?.message ?? '' })
      : state?.phase === 'failed'
        ? state.message ?? ''
        : !ready
          ? t(api === undefined ? 'state.loadingEditor' : 'state.loading')
          : undefined
  const canRetry = runtimeState.status === 'failed' || meta.status === 'failed' || state?.phase === 'failed'
  const retry = (): void => {
    if (runtimeState.status === 'failed') void runtime.load().catch(() => {})
    else rendererOf(contentRef.current)?.reload()
  }

  return (
    <div className="dce-root">
      {notice}
      <div className="dce-host" ref={hostRef} />
      {overlayText === undefined
        ? null
        : (
          <div className="dce-overlay">
            <span>{overlayText}</span>
            {canRetry ? <button type="button" className="dce-action" onClick={retry}>{t('state.retry')}</button> : null}
          </div>
        )}
      <div className="dce-status" data-dirty={state?.dirty === true ? 'true' : 'false'}>
        <span className="dce-spacer" />
        <span data-dce-dirty>
          {state?.saving === true ? t('status.saving') : state?.dirty === true ? t('status.unsaved') : t('status.saved')}
        </span>
      </div>
    </div>
  )
}

/** 平台按插槽注册正文，只传自己的属性；插件能力经闭包带入，组件引用保持稳定以免切换时重挂。 */
export function createEditorBody(face: EditorFace): DocumentBody {
  return function CursorEditBody(props: DocumentBodyProps): ReactNode {
    return <EditorBody {...props} face={face} />
  }
}
