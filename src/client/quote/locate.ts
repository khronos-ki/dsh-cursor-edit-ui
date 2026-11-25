/** Monaco 风格的范围：行、列都从 1 起，止于结束列之前。 */
export interface LineRange {
  readonly startLine: number
  readonly startColumn: number
  readonly endLine: number
  readonly endColumn: number
}

function positionAt(doc: string, offset: number, from: { offset: number; line: number; lineStart: number }): { line: number; column: number; lineStart: number } {
  let { line, lineStart } = from
  for (let i = from.offset; i < offset; i += 1) {
    if (doc.charCodeAt(i) === 10) {
      line += 1
      lineStart = i + 1
    }
  }
  return { line, column: offset - lineStart + 1, lineStart }
}

/**
 * 在正文（LF 换行）里找引用的原文，多处相同取起始行离 `hintLine` 最近的一处，同样近取靠前的。
 * 原文没动过时它就在 `hintLine`，距离为 0。
 */
export function locateQuote(doc: string, text: string, hintLine: number): LineRange | undefined {
  const needle = text.replace(/\r\n?/gu, '\n')
  if (needle.trim() === '') return undefined
  let best: { offset: number; line: number; lineStart: number } | undefined
  let cursor = { offset: 0, line: 1, lineStart: 0 }
  for (let index = doc.indexOf(needle); index >= 0; index = doc.indexOf(needle, index + 1)) {
    const at = positionAt(doc, index, cursor)
    cursor = { offset: index, line: at.line, lineStart: at.lineStart }
    if (best === undefined || Math.abs(at.line - hintLine) < Math.abs(best.line - hintLine)) best = cursor
    if (at.line > hintLine) break
  }
  if (best === undefined) return undefined
  const start = positionAt(doc, best.offset, best)
  const end = positionAt(doc, best.offset + needle.length, best)
  return { startLine: start.line, startColumn: start.column, endLine: end.line, endColumn: end.column }
}
