import { toLines } from './line-diff.ts'

/** dsh `workspaceChanges.diff` 的一段：行号从 1 起，每行带 `+` / `-` / 空格前缀；没有行的一侧从 1 起、0 行。 */
export interface Hunk {
  readonly oldStart: number
  readonly oldLines: number
  readonly newStart: number
  readonly newLines: number
  readonly lines: readonly string[]
}

function stripCr(line: string): string {
  return line.endsWith('\r') ? line.slice(0, -1) : line
}

/**
 * 从轮末内容反向套用本轮的 hunk，还原本轮开始时的内容（Monaco 口径的行）。
 * dsh 比较前把两侧都补成以换行结尾，hunk 里没有末尾空行；还原后沿用轮末的末尾换行。
 * 退化为整文件替换（`coarse`）时 hunk 本身就带全部旧行，同样适用。
 * @returns 轮末内容与 hunk 对不上（文件已被再次改动）时为 `undefined`。
 */
export function restoreBaseline(endText: string, hunks: readonly Hunk[]): string[] | undefined {
  const trailing = endText.endsWith('\n')
  const lines = endText === '' ? [] : toLines(trailing ? endText.slice(0, -1) : endText)
  const ordered = [...hunks].sort((a, b) => b.newStart - a.newStart)
  for (const hunk of ordered) {
    const at = Math.min(Math.max(0, hunk.newStart - 1), lines.length)
    const after = hunk.lines.filter(line => !line.startsWith('-')).map(line => stripCr(line.slice(1)))
    const before = hunk.lines.filter(line => !line.startsWith('+')).map(line => stripCr(line.slice(1)))
    if (after.length !== hunk.newLines) return undefined
    if (after.some((line, index) => lines[at + index] !== line)) return undefined
    lines.splice(at, after.length, ...before)
  }
  return trailing ? [...lines, ''] : lines.length === 0 ? [''] : lines
}
