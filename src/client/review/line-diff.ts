/** 一处改动：基线里 `baseStart` 起的 `baseLines` 在当前内容里变成了 `start` 起的 `count` 行。行号从 0 起。 */
export interface Block {
  readonly baseStart: number
  readonly baseLines: readonly string[]
  readonly start: number
  readonly count: number
}

/** 编辑距离超过它就不再细分，中间整段算一块：避免大文件整篇重写时卡住界面。 */
const MAX_EDITS = 2000

/** Monaco 口径的行：按 `\n` 切开、去掉行尾 `\r`；以换行结尾的文本最后多一个空行。 */
export function toLines(text: string): string[] {
  return text.split('\n').map(line => line.endsWith('\r') ? line.slice(0, -1) : line)
}

export function sameLines(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((line, index) => line === b[index])
}

/** Myers 差分，返回两边相同行的下标对（升序）；超过上限时返回 `undefined`。 */
function matches(a: readonly string[], b: readonly string[]): Array<readonly [number, number]> | undefined {
  const n = a.length
  const m = b.length
  const trace: Int32Array[] = []
  let v = new Int32Array(3)
  let found = -1
  for (let d = 0; d <= Math.min(n + m, MAX_EDITS); d += 1) {
    const next = new Int32Array(2 * d + 3)
    const at = (k: number): number => v[k + d] ?? 0
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && at(k - 1) < at(k + 1)) ? at(k + 1) : at(k - 1) + 1
      let y = x - k
      while (x < n && y < m && a[x] === b[y]) { x += 1; y += 1 }
      next[k + d + 1] = x
      if (x >= n && y >= m) { found = d; break }
    }
    trace.push(next)
    v = next
    if (found >= 0) break
  }
  if (found < 0) return undefined
  const pairs: Array<readonly [number, number]> = []
  let x = n
  let y = m
  for (let d = found; d > 0; d -= 1) {
    const prev = trace[d - 1] as Int32Array
    const at = (k: number): number => prev[k + d] ?? 0
    const k = x - y
    const prevK = k === -d || (k !== d && at(k - 1) < at(k + 1)) ? k + 1 : k - 1
    const prevX = at(prevK)
    const prevY = prevX - prevK
    while (x > prevX && y > prevY) { x -= 1; y -= 1; pairs.push([x, y]) }
    x = prevX
    y = prevY
  }
  while (x > 0 && y > 0) { x -= 1; y -= 1; pairs.push([x, y]) }
  return pairs.reverse()
}

/** 基线与当前内容的行级差异，按位置排好的改动块；相邻的增删合成一块。 */
export function diffBlocks(base: readonly string[], current: readonly string[]): Block[] {
  let prefix = 0
  const limit = Math.min(base.length, current.length)
  while (prefix < limit && base[prefix] === current[prefix]) prefix += 1
  let suffix = 0
  while (suffix < limit - prefix && base[base.length - 1 - suffix] === current[current.length - 1 - suffix]) suffix += 1
  const a = base.slice(prefix, base.length - suffix)
  const b = current.slice(prefix, current.length - suffix)
  const pairs = matches(a, b) ?? []
  const blocks: Block[] = []
  let i = 0
  let j = 0
  for (const [mi, mj] of [...pairs, [a.length, b.length] as const]) {
    if (mi > i || mj > j) {
      blocks.push({ baseStart: prefix + i, baseLines: a.slice(i, mi), start: prefix + j, count: mj - j })
    }
    i = mi + 1
    j = mj + 1
  }
  return blocks
}

export interface DiffStats {
  readonly added: number
  readonly deleted: number
}

/** 汇总所有改动块的新增与删除行数。 */
export function diffStats(blocks: readonly Block[]): DiffStats {
  let added = 0
  let deleted = 0
  for (const block of blocks) {
    added += block.count
    deleted += block.baseLines.length
  }
  return { added, deleted }
}
