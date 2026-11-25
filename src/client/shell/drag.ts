import { clampSplit, DEFAULT_LAYOUT } from './layout.ts'

export function widthFromDrag(startWidth: number, startX: number, x: number): number {
  return startWidth + (startX - x)
}

export function splitFromDrag(left: number, total: number): number {
  return total > 0 ? clampSplit(left / total) : DEFAULT_LAYOUT.split
}

/** 指针拖拽只挂在我们自己的手柄上，用 pointer capture，松手即解绑。 */
export function trackPointer(
  event: { readonly currentTarget: Element; readonly pointerId: number },
  onMove: (x: number, y: number) => void,
  onEnd: (x: number, y: number) => void,
): void {
  const handle = event.currentTarget as HTMLElement
  try { handle.setPointerCapture(event.pointerId) } catch { /* 合成事件没有活动指针 */ }
  const move = (e: PointerEvent): void => { onMove(e.clientX, e.clientY) }
  const end = (e: PointerEvent): void => {
    handle.removeEventListener('pointermove', move)
    handle.removeEventListener('pointerup', end)
    handle.removeEventListener('pointercancel', end)
    onEnd(e.clientX, e.clientY)
  }
  handle.addEventListener('pointermove', move)
  handle.addEventListener('pointerup', end)
  handle.addEventListener('pointercancel', end)
}
