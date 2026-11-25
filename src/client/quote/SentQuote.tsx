import type { ReactNode } from 'react'
import type { SentQuote } from './codec.ts'
import type { QuoteTarget } from './open-quote.ts'
import { quoteLabel } from './reference.ts'

/** `conversation.user.text.node` 交给条目的属性里用到的部分。 */
export interface SentQuoteProps {
  readonly node: { readonly data: SentQuote['data'] }
  readonly raw: string
  readonly interactive?: boolean
  readonly sessionId?: string
}

/** 已发消息里展开过的引用显示回标签 `文件名:a-b`；可交互时点击跳回原文。 */
export function createSentQuote(open: (sessionId: string, target: QuoteTarget) => void): (props: SentQuoteProps) => ReactNode {
  return function CreatorSentQuote({ node, raw, interactive, sessionId }: SentQuoteProps): ReactNode {
    const { path, start, end, text } = node.data
    const label = quoteLabel(path, start, end)
    if (interactive !== true || sessionId === undefined) {
      return <span className="cui-quote-chip" data-creator-quote="sent" title={raw}>{label}</span>
    }
    const activate = (): void => { open(sessionId, { path, start, end, text }) }
    return (
      <span className="cui-quote-chip" data-creator-quote="sent" data-interactive="true" role="button" tabIndex={0} title={raw}
        onClick={(event) => { event.stopPropagation(); activate() }}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' && event.key !== ' ') return
          event.preventDefault()
          activate()
        }}>
        {label}
      </span>
    )
  }
}
