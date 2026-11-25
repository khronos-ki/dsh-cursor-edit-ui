import { en, zh } from '../locales.ts'
import type { QuoteRef } from './reference.ts'

/** 首行模板，占位 `{path}` `{start}` `{end}`；文案在 locales 里。 */
export function headerTemplate(locale: string): string {
  return (locale.toLowerCase().startsWith('zh') ? zh : en)['quote.header'] ?? ''
}

export function quoteHeader(template: string, path: string, start: number, end: number): string {
  return template.replace('{path}', path).replace('{start}', String(start)).replace('{end}', String(end))
}

export function quoteBody(text: string): string {
  return text.replace(/\r\n?/gu, '\n').split('\n').map(line => line === '' ? '>' : `> ${line}`).join('\n')
}

/**
 * 模型收到的文本：首行出处，后接逐行引用的原文。前后各空一行，
 * 标签夹在句中时引用块不会吞掉后面的字（Markdown 的惰性续行）。
 */
export function serializeQuote(ref: QuoteRef, template: string): string {
  return `\n\n${quoteHeader(template, ref.relative, ref.start, ref.end)}\n${quoteBody(ref.text)}\n\n`
}

export interface SentQuote {
  readonly start: number
  readonly end: number
  readonly data: { readonly path: string; readonly start: number; readonly end: number; readonly text: string }
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')
}

const PLACEHOLDERS: Record<string, string> = {
  '{path}': '(?<path>[^`\\r\\n]+)',
  '{start}': '(?<start>\\d+)',
  '{end}': '(?<end>\\d+)',
}

function headerPattern(template: string): RegExp {
  const source = template.split(/(\{path\}|\{start\}|\{end\})/u)
    .map(part => PLACEHOLDERS[part] ?? escapeRegExp(part)).join('')
  return new RegExp(`^${source}(?=\\r?\\n)`, 'gmu')
}

const HEADER_PATTERNS = [zh['quote.header'], en['quote.header']]
  .filter((template): template is string => template !== undefined)
  .map(headerPattern)

const QUOTE_LINE = /^ {0,3}>/u

/** 首行之后连续的 `>` 行；一行都没有就不算引用。 */
function quoteBlockEnd(text: string, from: number): number | undefined {
  let end: number | undefined
  let cursor = from
  for (;;) {
    const breakLength = text.startsWith('\r\n', cursor) ? 2 : text.startsWith('\n', cursor) ? 1 : 0
    if (breakLength === 0) break
    const lineStart = cursor + breakLength
    let lineEnd = text.indexOf('\n', lineStart)
    if (lineEnd < 0) lineEnd = text.length
    if (text[lineEnd - 1] === '\r') lineEnd -= 1
    if (!QUOTE_LINE.test(text.slice(lineStart, lineEnd))) break
    end = lineEnd
    cursor = lineEnd
  }
  return end
}

function unquote(block: string): string {
  return block.replace(/\r\n?/gu, '\n').split('\n').map(line => line.replace(/^ {0,3}>[ \t]?/u, '')).join('\n')
}

/** 已发消息里 `from` 之后第一段展开过的引用（首行在行首，后面至少一行 `>`）。 */
export function matchSentQuote(text: string, from: number): SentQuote | undefined {
  let best: SentQuote | undefined
  for (const pattern of HEADER_PATTERNS) {
    pattern.lastIndex = from
    for (let match = pattern.exec(text); match !== null; match = pattern.exec(text)) {
      if (best !== undefined && match.index >= best.start) break
      const headerEnd = match.index + match[0].length
      const end = quoteBlockEnd(text, headerEnd)
      const groups = match.groups ?? {}
      const start = Number(groups.start)
      const last = Number(groups.end)
      if (end === undefined || groups.path === undefined || !(start >= 1) || last < start) continue
      const firstLine = text.startsWith('\r\n', headerEnd) ? headerEnd + 2 : headerEnd + 1
      best = { start: match.index, end, data: { path: groups.path, start, end: last, text: unquote(text.slice(firstLine, end)) } }
      break
    }
  }
  return best
}
