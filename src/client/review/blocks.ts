import { diffBlocks, type Block } from './line-diff.ts'

/** 接受：把这一块的现状写进基线，标记随之消失。 */
export function acceptBlock(base: readonly string[], current: readonly string[], block: Block): string[] {
  return [
    ...base.slice(0, block.baseStart),
    ...current.slice(block.start, block.start + block.count),
    ...base.slice(block.baseStart + block.baseLines.length),
  ]
}

/** 拒绝：把当前内容里的这一块换回基线的行。 */
export function rejectBlock(current: readonly string[], block: Block): string[] {
  return [...current.slice(0, block.start), ...block.baseLines, ...current.slice(block.start + block.count)]
}

/** 编辑区间 `[from, to)`（改动前的行号）是否碰到这一块。只删行的块夹在两行之间，编辑跨过那道缝才算。 */
function touches(block: Block, from: number, to: number): boolean {
  const end = block.start + block.count
  if (to > from) return block.count > 0 ? from < end && block.start < to : from < block.start && block.start < to
  return block.count > 0 ? block.start < from && from < end : block.start === from
}

/** 改动前内容里的一道行缝在基线里的位置；只删行的块正好落在缝上时，`before` 决定它算在缝前还是缝后。 */
function toBase(blocks: readonly Block[], at: number, before: (block: Block) => boolean): number {
  let offset = 0
  for (const block of blocks) {
    const end = block.start + block.count
    const counted = block.count > 0 ? end <= at : block.start < at || (block.start === at && before(block))
    if (counted) offset += block.baseLines.length - block.count
  }
  return at + offset
}

/**
 * 用户自己改字：碰到的块视为已接受，块外的修改同步进基线，都不再显示成改动。
 * @param before 这次编辑之前的内容
 * @param after 这次编辑之后的内容
 * @returns 新基线
 */
export function absorbEdit(base: readonly string[], before: readonly string[], after: readonly string[]): string[] {
  const limit = Math.min(before.length, after.length)
  let prefix = 0
  while (prefix < limit && before[prefix] === after[prefix]) prefix += 1
  let suffix = 0
  while (suffix < limit - prefix && before[before.length - 1 - suffix] === after[after.length - 1 - suffix]) suffix += 1
  if (prefix === before.length && prefix === after.length) return [...base]
  const blocks = diffBlocks(base, before)
  const editEnd = before.length - suffix
  const touched = new Set(blocks.filter(block => touches(block, prefix, editEnd)))
  let from = prefix
  let to = editEnd
  for (const block of touched) {
    from = Math.min(from, block.start)
    to = Math.max(to, block.start + block.count)
  }
  const baseFrom = toBase(blocks, from, block => !touched.has(block))
  const baseTo = toBase(blocks, to, block => touched.has(block))
  const delta = after.length - before.length
  return [...base.slice(0, baseFrom), ...after.slice(from, to + delta), ...base.slice(baseTo)]
}
