import { useEffect, useMemo, useRef, useState } from 'react'
import type { MouseEvent as ReactMouseEvent, ReactNode } from 'react'
import type { Translate, WorkspaceFilesRemote } from '../types.ts'
import { imageMime, isPreviewShortcut, renderMarkdown, splitFrontmatter, type Frontmatter } from './markdown.ts'
import type { ReadOutcome } from './source.ts'

export interface MarkdownPreviewProps {
  readonly files: Pick<WorkspaceFilesRemote, 'readBytes'>
  readonly read: (sessionId: string, path: string, signal: AbortSignal) => Promise<ReadOutcome>
  readonly sessionId: string
  /** 宿主上的绝对路径，也是相对图片的基准文件。 */
  readonly path: string
  /** 磁盘版本的指纹：保存或外部改动后变化，预览随之重读。 */
  readonly refresh: string
  readonly t: Translate
  /** Ctrl+Shift+V：回到编辑。 */
  readonly onExit: () => void
}

type Loaded =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly text: string }
  | { readonly status: 'failed'; readonly message: string }

function FrontmatterBlock(props: { readonly frontmatter: Frontmatter }): ReactNode {
  const { entries, raw } = props.frontmatter
  if (entries === undefined) return <pre className="cui-md-frontmatter cui-md-fm-raw">{raw}</pre>
  if (entries.length === 0) return null
  return (
    <dl className="cui-md-frontmatter">
      {entries.map(([key, value], index) => (
        <div className="cui-md-fm-row" key={index}>
          <dt className="cui-md-fm-key">{key}</dt>
          <dd className="cui-md-fm-value">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** 读磁盘上已保存的内容来排版；原文 HTML 已在 `renderMarkdown` 里转义，本地图片读盘后换成 Blob URL。 */
export function MarkdownPreview(props: MarkdownPreviewProps): ReactNode {
  const { files, read, sessionId, path, refresh, t } = props
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' })
  const rootRef = useRef<HTMLDivElement | null>(null)
  const bodyRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => { rootRef.current?.focus({ preventScroll: true }) }, [])

  // 重读期间保留上一版内容，不闪成「正在读取」。
  useEffect(() => {
    const controller = new AbortController()
    read(sessionId, path, controller.signal).then((outcome) => {
      if (controller.signal.aborted) return
      setLoaded(outcome.ok ? { status: 'ready', text: outcome.text } : { status: 'failed', message: outcome.message })
    }, (error: unknown) => {
      if (controller.signal.aborted) return
      setLoaded({ status: 'failed', message: t('error.readFailed', { message: error instanceof Error ? error.message : String(error) }) })
    })
    return () => { controller.abort() }
  }, [sessionId, path, refresh])

  const text = loaded.status === 'ready' ? loaded.text : undefined
  const doc = useMemo(() => {
    if (text === undefined) return undefined
    const { frontmatter, body } = splitFrontmatter(text)
    return { frontmatter, html: renderMarkdown(body) }
  }, [text])

  // 只在正文 HTML 换了（旧 <img> 被替换）时重取图片，重读到同样内容不闪。
  useEffect(() => {
    const body = bodyRef.current
    if (body === null || doc === undefined) return undefined
    const controller = new AbortController()
    const urls: string[] = []
    for (const image of body.querySelectorAll<HTMLImageElement>('img[data-cui-local]')) {
      const local = image.dataset.cuiLocal
      if (local === undefined) continue
      files.readBytes(sessionId, local, { baseFile: path }, controller.signal).then((result) => {
        if (controller.signal.aborted) return
        if (!result.ok) {
          image.dataset.failed = 'true'
          image.title = t('preview.imageFailed', { path: local, message: result.error.message })
          return
        }
        const url = URL.createObjectURL(new Blob([result.value.data as Uint8Array<ArrayBuffer>], { type: imageMime(result.value.absolutePath) }))
        urls.push(url)
        image.src = url
      }, () => {})
    }
    return () => {
      controller.abort()
      for (const url of urls) URL.revokeObjectURL(url)
    }
  }, [doc])

  // 外链不在 dsh 窗口里跳转：交给 window.open（新窗口 / 系统浏览器由 dsh 决定）。
  const onClick = (event: ReactMouseEvent<HTMLDivElement>): void => {
    const anchor = (event.target as Element).closest('a')
    if (anchor === null || event.button > 1) return
    event.preventDefault()
    if (anchor.classList.contains('cui-md-link')) window.open(anchor.href, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="cui-md-preview" ref={rootRef} tabIndex={0} aria-label={t('preview.preview')}
      onKeyDown={(event) => {
        if (!isPreviewShortcut(event)) return
        event.preventDefault()
        event.stopPropagation()
        props.onExit()
      }}>
      {loaded.status === 'failed' ? <div className="cui-notice">{loaded.message}</div> : null}
      {loaded.status === 'loading' ? <div className="cui-md-loading">{t('preview.loading')}</div> : null}
      {doc === undefined ? null : (
        <article className="cui-md-doc">
          {doc.frontmatter === undefined ? null : <FrontmatterBlock frontmatter={doc.frontmatter} />}
          <div className="cui-md-body" ref={bodyRef} onClick={onClick} onAuxClick={onClick}
            dangerouslySetInnerHTML={{ __html: doc.html }} />
        </article>
      )}
    </div>
  )
}
