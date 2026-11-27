import { quoteHeader, serializeQuote } from './codec.ts'
import { encodeQuoteRef, quoteLabel, type QuoteRef } from './reference.ts'

/** 输入触发源名，也是输入框里标签 DOM 的 `data-composer-chip` 值。 */
export const QUOTE_SOURCE = 'creator-quote'

/** dsh 输入框的编辑坐标（标签算 1 个字符）加草稿版本，版本对不上 dsh 拒绝插入。 */
export interface TokenSpan {
  readonly start: number
  readonly end: number
  readonly draftRev: number
}

export interface ReferenceInsert {
  readonly source: string
  readonly ref: string
  readonly label: string
  readonly appearance?: 'session' | 'file' | 'folder'
  readonly clipboardText: string
}

export interface QuoteSummary {
  readonly label: string
  readonly title: string
  readonly detail?: string
  readonly body: string
}

export interface InputStateLike {
  /** 剪贴板投影：标签按 `clipboardText` 展开。 */
  readonly draft: string
  readonly draftRev: number
  readonly occurrences: readonly { readonly length: number }[]
}

/** dsh `SessionInput` 门面里用到的部分（`conversation.input.for(会话作用域)`）。 */
export interface ChatInput {
  insertReference(insert: ReferenceInsert, span: TokenSpan): boolean
  insertQuote(text: string, summary?: QuoteSummary): boolean
  focus(): void
  readonly state: { getSnapshot(): InputStateLike }
}

/** 会话作用域插槽标准属性 `inputActions` 里用到的部分。 */
export interface InputActionsLike {
  captureInsertion(): TokenSpan
  readonly insertQuote?: ((text: string, summary?: QuoteSummary) => boolean) | undefined
  insertText(text: string, span: TokenSpan): boolean
}

export interface AddToChatDeps {
  readonly input: ChatInput | undefined
  readonly actions: InputActionsLike | undefined
  /** 本插件的输入触发源（codec）已注册；没注册时标签发出去无法展开，不能走主路径。 */
  readonly referenceSource: boolean
  readonly header: string
}

export type AddToChatOutcome = 'reference' | 'quote' | 'text' | 'busy' | 'unavailable'

export function isInputActions(value: unknown): value is InputActionsLike {
  if (typeof value !== 'object' || value === null) return false
  const { captureInsertion, insertText, insertQuote } = value as Record<string, unknown>
  return typeof captureInsertion === 'function' && typeof insertText === 'function'
    && (insertQuote === undefined || typeof insertQuote === 'function')
}

/** 草稿末尾：剪贴板投影长度减去每个标签多出的字符。 */
export function spanAtEnd(state: InputStateLike): TokenSpan {
  let length = state.draft.length
  for (const occurrence of state.occurrences) length -= Math.max(0, occurrence.length - 1)
  const end = Math.max(0, length)
  return { start: end, end, draftRev: state.draftRev }
}

export function referenceInsert(ref: QuoteRef): ReferenceInsert {
  const label = quoteLabel(ref.relative, ref.start, ref.end)
  return { source: QUOTE_SOURCE, ref: encodeQuoteRef(ref), label, appearance: 'file', clipboardText: label }
}

/**
 * 先记下光标再聚焦再插。输入框未聚焦时 dsh 会 SKIP_DOM_SELECTION；
 * 若先插后 `focus()`，浏览器把原生光标还原到标签前面。
 */
export function insertReferenceFocused(
  input: ChatInput,
  actions: InputActionsLike | undefined,
  insert: ReferenceInsert,
  alreadyFocused = false,
): boolean {
  const span = actions?.captureInsertion() ?? spanAtEnd(input.state.getSnapshot())
  if (!alreadyFocused) input.focus()
  return input.insertReference(insert, span)
}

/**
 * 主路径：光标处插引用标签；先聚焦再插，光标落在标签后面。
 * 退路依次是引用块（`insertQuote`，首行带出处）与纯文本 Markdown 引用（`insertText`）。
 * dsh 拒绝（发送中、锁定）即 `busy`，不换路重试。
 */
export function addToChat(ref: QuoteRef, deps: AddToChatDeps): AddToChatOutcome {
  const { input, actions } = deps
  if (input !== undefined && deps.referenceSource) {
    return insertReferenceFocused(input, actions, referenceInsert(ref)) ? 'reference' : 'busy'
  }
  const insertQuote = actions?.insertQuote ?? input?.insertQuote.bind(input)
  if (insertQuote !== undefined) {
    const label = quoteLabel(ref.relative, ref.start, ref.end)
    const header = quoteHeader(deps.header, ref.relative, ref.start, ref.end)
    const summary: QuoteSummary = { label, title: ref.relative, detail: `${String(ref.start)}–${String(ref.end)}`, body: ref.text }
    return insertQuote(`${header}\n${ref.text}`, summary) ? 'quote' : 'busy'
  }
  if (actions !== undefined) {
    if (!actions.insertText(serializeQuote(ref, deps.header), actions.captureInsertion())) return 'busy'
    input?.focus()
    return 'text'
  }
  return 'unavailable'
}
