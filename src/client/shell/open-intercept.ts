/**
 * creator UI 模式下截获 `openResource`：命中的文本文件只进工作台，不调原方法，
 * 因此不进入 dsh 的 place / 展开右栏 / settle。离开 creator 即还原。
 * 不包装 `openTab` / `close` / 分栏。指定了非 `text` 的 `kind`（例如浏览器）仍走原方法。
 */
export interface SidebarOpenLike {
  openResource(address: string, options?: { readonly kind?: string }): void
  openResourceIn?(sessionId: string, address: string, options?: { readonly kind?: string }): void
}

function passToOriginal(kind: string | undefined): boolean {
  return kind !== undefined && kind !== 'text'
}

export function installOpenIntercept(
  sidebar: SidebarOpenLike,
  resolve: (address: string) => { readonly sessionId: string; readonly path: string } | undefined,
  open: (sessionId: string, path: string) => void,
): () => void {
  const original = sidebar.openResource
  const originalIn = sidebar.openResourceIn
  sidebar.openResource = (address, options) => {
    if (passToOriginal(options?.kind)) {
      original.call(sidebar, address, options)
      return
    }
    const target = resolve(address)
    if (target !== undefined) {
      open(target.sessionId, target.path)
      return
    }
    original.call(sidebar, address, options)
  }
  if (originalIn !== undefined) {
    sidebar.openResourceIn = (sessionId, address, options) => {
      if (passToOriginal(options?.kind)) {
        originalIn.call(sidebar, sessionId, address, options)
        return
      }
      const target = resolve(address)
      if (target !== undefined) {
        open(target.sessionId, target.path)
        return
      }
      originalIn.call(sidebar, sessionId, address, options)
    }
  }
  return () => {
    sidebar.openResource = original
    if (originalIn !== undefined) sidebar.openResourceIn = originalIn
  }
}
