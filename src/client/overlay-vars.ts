import type { Disposable } from './types.ts'

const VAR_PATTERN = /(--vscode-[\w-]+)\s*:\s*([^;}{]+)/gu

/** 从 Monaco 注入的配色 CSS 文本里抽出 `--vscode-*` 声明。 */
export function parseVscodeVars(cssText: string): Map<string, string> {
  const values = new Map<string, string>()
  for (const match of cssText.matchAll(VAR_PATTERN)) {
    const name = match[1]
    const value = match[2]?.trim()
    if (name === undefined || value === undefined || value.length === 0) continue
    values.set(name, value)
  }
  return values
}

function token(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value.length > 0 ? value : fallback
}

/** 菜单在 Shadow DOM 里拿不到主题变量时的实底，避免正文透出来。 */
function fallbackVars(): Map<string, string> {
  const surface = token('--dsw-alias-bg-layer-3', '#eee8d5')
  const ink = token('--dsw-alias-label-primary', '#657b83')
  const pick = token('--dsw-alias-bg-document-selection', 'rgba(101, 123, 131, 0.22)')
  const edge = token('--dsw-alias-border-l2', 'rgba(101, 123, 131, 0.28)')
  return new Map([
    ['--vscode-menu-background', surface],
    ['--vscode-menu-foreground', ink],
    ['--vscode-menu-selectionBackground', pick],
    ['--vscode-menu-selectionForeground', ink],
    ['--vscode-menu-separatorBackground', edge],
    ['--vscode-menu-border', edge],
    ['--vscode-widget-border', edge],
    ['--vscode-widget-shadow', 'rgba(0, 0, 0, 0.28)'],
    ['--vscode-cornerRadius-small', '4px'],
    ['--vscode-cornerRadius-medium', '6px'],
    ['--vscode-cornerRadius-large', '8px'],
    ['--vscode-strokeThickness', '1px'],
    ['--vscode-shadow-lg', '0 12px 32px rgba(0, 0, 0, 0.28)'],
  ])
}

function monacoSheetVars(): Map<string, string> {
  const values = new Map<string, string>()
  for (const node of document.querySelectorAll('style.monaco-colors')) {
    const text = node.textContent ?? ''
    for (const [name, value] of parseVscodeVars(text)) values.set(name, value)
  }
  return values
}

function mergedVars(): Map<string, string> {
  const values = fallbackVars()
  for (const [name, value] of monacoSheetVars()) values.set(name, value)
  return values
}

function writeVars(target: HTMLElement, values: Map<string, string>, owned: Set<string>): void {
  for (const [name, value] of values) {
    if (target.style.getPropertyValue(name) !== value) target.style.setProperty(name, value)
    owned.add(name)
  }
  for (const name of [...owned]) {
    if (values.has(name)) continue
    target.style.removeProperty(name)
    owned.delete(name)
  }
}

const HOST_SELECTOR = '.shadow-root-host'
const SHEET_MARK = 'data-dce-overlay'

function overlaySheetText(values: Map<string, string>): string {
  const decls = [...values].map(([name, value]) => `  ${name}: ${value};`).join('\n')
  return `:host {\n${decls}\n}
.monaco-menu, .monaco-action-bar.vertical {
  background-color: var(--vscode-menu-background);
  color: var(--vscode-menu-foreground);
}
`
}

function writeShadowSheet(host: HTMLElement, values: Map<string, string>): void {
  const root = host.shadowRoot
  if (root === null) return
  let sheet = root.querySelector(`style[${SHEET_MARK}]`)
  if (!(sheet instanceof HTMLStyleElement)) {
    sheet = document.createElement('style')
    sheet.setAttribute(SHEET_MARK, '')
    root.appendChild(sheet)
  }
  const text = overlaySheetText(values)
  if (sheet.textContent !== text) sheet.textContent = text
}

/**
 * 右键菜单在独立 Shadow DOM 里，`:host { all: initial }` 会切掉主题继承，
 * 背景变成透明、正文穿模。把 `--vscode-*` 写到根元素、浮层宿主，并补进 Shadow 样式表。
 */
export function installOverlayVars(): Disposable {
  const rootOwned = new Set<string>()
  const hostOwned = new WeakMap<HTMLElement, Set<string>>()
  let queued = false
  let disposed = false

  const paint = (): void => {
    if (disposed) return
    const values = mergedVars()
    writeVars(document.documentElement, values, rootOwned)
    for (const node of document.querySelectorAll(HOST_SELECTOR)) {
      const host = node as HTMLElement
      const owned = hostOwned.get(host) ?? new Set<string>()
      writeVars(host, values, owned)
      hostOwned.set(host, owned)
      writeShadowSheet(host, values)
    }
  }

  const schedule = (): void => {
    if (queued || disposed) return
    queued = true
    queueMicrotask(() => {
      queued = false
      paint()
    })
  }

  paint()
  const observers: MutationObserver[] = []
  const watch = (target: Node, options: MutationObserverInit): void => {
    const observer = new MutationObserver(schedule)
    observer.observe(target, options)
    observers.push(observer)
  }
  watch(document.head, { childList: true, subtree: true, characterData: true })
  watch(document.body, { childList: true, subtree: true })

  return () => {
    disposed = true
    for (const observer of observers) observer.disconnect()
    for (const name of rootOwned) document.documentElement.style.removeProperty(name)
    rootOwned.clear()
    for (const node of document.querySelectorAll(HOST_SELECTOR)) {
      const host = node as HTMLElement
      const owned = hostOwned.get(host)
      if (owned !== undefined) {
        for (const name of owned) host.style.removeProperty(name)
      }
      host.shadowRoot?.querySelector(`style[${SHEET_MARK}]`)?.remove()
    }
  }
}
