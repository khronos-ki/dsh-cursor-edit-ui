import { useEffect, useMemo, useRef } from 'react'
import type { MouseEvent as ReactMouseEvent, ReactNode } from 'react'
import type { Translate, WorkspaceFilesRemote } from '../types.ts'
import {
  formatColorizedHtml, imageMime, isPreviewShortcut, renderMarkdown, splitFrontmatter, type Frontmatter,
} from './markdown.ts'

export interface MarkdownPreviewProps {
  readonly files: Pick<WorkspaceFilesRemote, 'readBytes'>
  readonly sessionId: string
  /** 宿主上的绝对路径，也是相对图片的基准文件。 */
  readonly path: string
  /** 编辑器当前正文（含未保存改动）。 */
  readonly text: string
  readonly t: Translate
  /** Monaco 词法着色；未就绪时退回纯文本等宽显示。 */
  readonly colorize?: ((text: string, lang: string) => Promise<string>) | undefined
  /** Ctrl+Shift+V：回到编辑。 */
  readonly onExit: () => void
}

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

/** 用编辑器当前正文排版；原文 HTML 已在 `renderMarkdown` 里转义，本地图片读盘后换成 Blob URL。 */
export function MarkdownPreview(props: MarkdownPreviewProps): ReactNode {
  const { files, sessionId, path, text, t, colorize } = props
  const rootRef = useRef<HTMLDivElement | null>(null)
  const bodyRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => { rootRef.current?.focus({ preventScroll: true }) }, [])

  const doc = useMemo(() => {
    const { frontmatter, body } = splitFrontmatter(text)
    return { frontmatter, html: renderMarkdown(body) }
  }, [text])

  // 只在正文 HTML 换了（旧 <img> 被替换）时重取图片，同样内容不闪。
  useEffect(() => {
    const body = bodyRef.current
    if (body === null) return undefined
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

  // 代码块经 Monaco 词法着色（.mtk* 颜色随明暗主题自动切换）。
  useEffect(() => {
    const body = bodyRef.current
    if (body === null || colorize === undefined) return undefined
    const controller = new AbortController()
    for (const block of body.querySelectorAll<HTMLElement>('code[data-lang]')) {
      const lang = block.dataset.lang
      const source = block.dataset.raw ?? block.textContent ?? ''
      block.dataset.raw = source
      if (lang === undefined || source === '') continue
      colorize(source, lang).then((html) => {
        if (controller.signal.aborted) return
        block.innerHTML = formatColorizedHtml(html)
      }, () => {})
    }
    return () => { controller.abort() }
  }, [doc, colorize])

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
      <article className="cui-md-doc">
        {doc.frontmatter === undefined ? null : <FrontmatterBlock frontmatter={doc.frontmatter} />}
        <div className="cui-md-body" ref={bodyRef} onClick={onClick} onAuxClick={onClick}
          dangerouslySetInnerHTML={{ __html: doc.html }} />
      </article>
    </div>
  )
}
