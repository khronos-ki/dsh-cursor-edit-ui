/** 行已在可视区（含贴边）时不跳；否则滚到容器中间。 */
export function centeredScrollTop(
  scrollTop: number,
  clientHeight: number,
  rowTop: number,
  rowHeight: number,
  margin = 12,
): number {
  const viewBottom = scrollTop + clientHeight
  const rowBottom = rowTop + rowHeight
  if (rowTop >= scrollTop + margin && rowBottom <= viewBottom - margin) return scrollTop
  return Math.max(0, rowTop - (clientHeight - rowHeight) / 2)
}

/** 改文件树自己的 scrollTop，不走 scrollIntoView（会滚错祖先或贴边看不见）。 */
export function scrollRowIntoScroller(scroller: HTMLElement, row: HTMLElement): void {
  const s = scroller.getBoundingClientRect()
  const r = row.getBoundingClientRect()
  const rowTop = r.top - s.top + scroller.scrollTop
  scroller.scrollTop = centeredScrollTop(scroller.scrollTop, scroller.clientHeight, rowTop, r.height)
}
