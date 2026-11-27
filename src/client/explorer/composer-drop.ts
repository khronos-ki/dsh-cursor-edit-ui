import {
  dropElement, isComposerElement, parsePathsDrag, PATHS_DRAG_TYPE, shouldCopyOntoComposer,
  type PathsDragItem,
} from './paths-drag.ts'

/**
 * 在捕获阶段接住拖到输入卡片的文件栏项，避免 Lexical 先把路径当纯文本贴进去。
 * 树内搬家不经过这里：落点不是输入卡片。
 */
export function installComposerPathDrop(
  target: Pick<EventTarget, 'addEventListener' | 'removeEventListener'>,
  onDrop: (items: readonly PathsDragItem[]) => void,
): () => void {
  const typesOf = (event: Event): readonly string[] | undefined => {
    const dt = (event as DragEvent).dataTransfer
    return dt === null ? undefined : [...dt.types]
  }
  const accept = (event: Event): boolean => {
    const types = typesOf(event)
    if (types === undefined) return false
    return shouldCopyOntoComposer({
      types,
      overComposer: isComposerElement(dropElement(event.target)),
    })
  }
  const onDragOver = (event: Event): void => {
    if (!accept(event)) return
    event.preventDefault()
    const dt = (event as DragEvent).dataTransfer
    if (dt !== null) dt.dropEffect = 'copy'
  }
  const onDropEvent = (event: Event): void => {
    if (!accept(event)) return
    event.preventDefault()
    event.stopPropagation()
    const dt = (event as DragEvent).dataTransfer
    if (dt === null) return
    const items = parsePathsDrag(dt.getData(PATHS_DRAG_TYPE))
    if (items !== undefined && items.length > 0) onDrop(items)
  }
  target.addEventListener('dragover', onDragOver, true)
  target.addEventListener('drop', onDropEvent, true)
  return () => {
    target.removeEventListener('dragover', onDragOver, true)
    target.removeEventListener('drop', onDropEvent, true)
  }
}
