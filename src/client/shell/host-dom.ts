import type { UiMode } from './layout.ts'

export const CREATOR_ATTR = 'data-creator-ui'
export const WIDTH_VAR = '--creator-ui-width'

/** `document` 里本模块用到的部分。 */
export interface HostDocument {
  readonly documentElement: {
    setAttribute(name: string, value: string): void
    removeAttribute(name: string): void
    readonly style: {
      setProperty(name: string, value: string): void
      removeProperty(name: string): string
    }
  }
}

function clear(doc: HostDocument): void {
  doc.documentElement.removeAttribute(CREATOR_ATTR)
  doc.documentElement.style.removeProperty(WIDTH_VAR)
}

/**
 * 唯一写 dsh DOM 的地方，只碰 `<html>`；让位靠 styles.ts 的静态规则。
 * 只在我们自己的布局状态变化时调用一次，不读回、不重试。
 * @returns 撤销本次写入
 */
export function applyHostLayout(doc: HostDocument, mode: UiMode, width: number): () => void {
  if (mode === 'creator') {
    doc.documentElement.setAttribute(CREATOR_ATTR, 'on')
    doc.documentElement.style.setProperty(WIDTH_VAR, `${String(Math.round(width))}px`)
  } else {
    clear(doc)
  }
  return () => { clear(doc) }
}
