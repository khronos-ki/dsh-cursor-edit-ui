import { locateQuote, type LineRange } from './locate.ts'

export interface QuoteTarget {
  /** 绝对路径，或相对会话工作目录（交给打开流程解析）。 */
  readonly path: string
  readonly start: number
  readonly end: number
  readonly text: string
}

export interface OpenQuoteDeps {
  /** @returns 打开后的标签 key；读失败时 `undefined`（打开流程自己报错）。 */
  readonly openFile: (sessionId: string, path: string) => Promise<string | undefined>
  /** 标签当前正文（LF 换行）。 */
  readonly text: (key: string) => string | undefined
  /** 切到 creator UI、该标签切回编辑视图。 */
  readonly showEditor: (key: string) => void
  readonly reveal: (key: string, range: LineRange) => void
  readonly notify: (kind: 'not-found') => void
}

/** 打开引用出处并选中那几行；行号对不上按原文就近找，找不到只打开并提示。 */
export async function openQuote(deps: OpenQuoteDeps, sessionId: string, target: QuoteTarget): Promise<void> {
  const key = await deps.openFile(sessionId, target.path)
  if (key === undefined) return
  deps.showEditor(key)
  const range = locateQuote(deps.text(key) ?? '', target.text, target.start)
  if (range === undefined) deps.notify('not-found')
  else deps.reveal(key, range)
}
