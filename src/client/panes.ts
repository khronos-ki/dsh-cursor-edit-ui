import type { Disposable } from './types.ts'
import type { SidebarRightPlacement, SidebarRightService } from './types.ts'

export const FILES_KIND = 'files'
export const GUIDE_KIND = 'guide'
export const FILE_ADDRESS_PREFIX = 'dsh-resource://file/'

export interface PanePair {
  readonly editor: string
  readonly files: string
}

export function isWorkspaceFileAddress(address: string): boolean {
  return address.startsWith(FILE_ADDRESS_PREFIX)
}

export function planFilesOpen(input: {
  readonly originPaneId: string | undefined
  readonly splitPaneId: string | undefined
  readonly dockPair: PanePair | undefined
}): { readonly pair: PanePair; readonly paneId: string } | undefined {
  if (input.dockPair !== undefined) return { pair: input.dockPair, paneId: input.dockPair.files }
  if (input.splitPaneId !== undefined && input.originPaneId !== undefined) {
    return { pair: { editor: input.splitPaneId, files: input.originPaneId }, paneId: input.originPaneId }
  }
  return undefined
}

export function planDocumentOpen(pair: PanePair | undefined, options: SidebarRightPlacement): SidebarRightPlacement {
  if (pair === undefined || options.destination !== undefined) return options
  const { replaceTab: _replaceTab, preferNewPane: _preferNewPane, ...rest } = options
  return { ...rest, paneId: pair.editor }
}

export function isToolKind(kind: string): boolean {
  return kind !== GUIDE_KIND
}

export function shouldResetPanes(previous: string | undefined, next: string | undefined): boolean {
  return previous !== next
}

export function leftoverGuideId(options: SidebarRightPlacement | undefined): string | undefined {
  const id = options?.replaceTab
  return typeof id === 'string' && id.length > 0 ? id : undefined
}

export function newGuideTab(
  before: readonly { readonly id: string; readonly kind: string }[],
  after: readonly { readonly id: string; readonly kind: string }[],
): string | undefined {
  const seen = new Set(before.map(tab => tab.id))
  return after.find(tab => tab.kind === GUIDE_KIND && !seen.has(tab.id))?.id
}

export function toolTabPlacement(paneId: string, leftoverId: string | undefined): SidebarRightPlacement {
  return leftoverId === undefined ? { paneId } : { paneId, replaceTab: leftoverId }
}

/** 只藏右栏种下的开始页。正在点的那张要被工具页顶掉，藏了会点不动。 */
export function guidesToBlank(leftoverId: string | undefined, seedId: string | undefined): readonly string[] {
  return seedId === undefined || seedId === leftoverId ? [] : [seedId]
}

function cssIdent(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, ch => `\\${ch}`)
}

/** 占住空栏以免被合并，但芯片和四张入口都藏掉。 */
export function cssForHiddenGuides(tabIds: readonly string[]): string {
  return tabIds.map((id) => {
    const sel = cssIdent(id)
    return `[data-dockkit-tab="${sel}"]{display:none!important}`
      + `[data-sidebar-right-tab="${sel}"]{display:none!important}`
  }).join('')
}

export function pairFromDockPanes(panes: readonly { readonly id: string; readonly column?: number; readonly left: number }[]): PanePair | undefined {
  const ranked = panes.filter(pane => pane.id.length > 0).slice().sort((left, right) => {
    if (left.left !== right.left) return left.left - right.left
    return (left.column ?? 0) - (right.column ?? 0)
  })
  const files = ranked[0]?.id
  const editor = ranked[ranked.length - 1]?.id
  if (editor === undefined || files === undefined || editor === files) return undefined
  return { editor, files }
}

/**
 * 开始页点击必须走 dsh 原打开。拦截 openTab / split / 关页会把桌面客户端点死。
 * 分栏规划函数仍保留，等有不卡点击的接法再接。
 */
export function installPaneLayout(_sidebar: SidebarRightService): Disposable {
  return () => {}
}

export interface PaneSizes {
  readonly left: number
  readonly right: number
}

export interface PaneSizeStore {
  read(): PaneSizes | undefined
  write(sizes: PaneSizes): void
}

/** 跨会话记住用户拖过的两栏比例。dsh 自己的布局是按会话存的，新会话会回到均分。 */
export const PANE_SIZE_STORAGE_KEY = 'dsh-cursor-edit-ui.pane-sizes.v1'
/** 编辑器在左、文件树在右时的默认：左宽右窄，夹在 dockkit 的 20%～80%。 */
export const DEFAULT_PANE_SIZES: PaneSizes = { left: 0.72, right: 0.28 }
export const EQUAL_PANE_SIZES: PaneSizes = { left: 0.5, right: 0.5 }

const PANE_SIZE_MIN = 0.2
const PANE_SIZE_MAX = 0.8
const PANE_SIZE_EPSILON = 0.02
/** dsh 两栏是根 split 的 CSS 栅格列，不是嵌套 flex `[data-dockkit-cell]`。 */
const DOCK_COLUMN = '[data-dockkit-host="dock"][data-dockkit-column]'
const DOCK_SPLIT = '[data-dockkit-split]'
const DOCK_DIVIDER = '[data-dockkit-divider]'
const HIDDEN_SESSION = '[data-sidebar-right-session][hidden]'

export function clampPaneSizes(sizes: PaneSizes): PaneSizes {
  const left = Math.round(Math.min(PANE_SIZE_MAX, Math.max(PANE_SIZE_MIN, sizes.left)) * 1000) / 1000
  return { left, right: Math.round((1 - left) * 1000) / 1000 }
}

export function parsePaneSizes(raw: unknown): PaneSizes | undefined {
  let value: unknown = raw
  if (typeof raw === 'string') {
    try { value = JSON.parse(raw) } catch { return undefined }
  }
  if (typeof value !== 'object' || value === null) return undefined
  const left = (value as { left?: unknown }).left
  const right = (value as { right?: unknown }).right
  if (typeof left !== 'number' || typeof right !== 'number' || !Number.isFinite(left) || !Number.isFinite(right)) return undefined
  if (!(left > 0) || !(right > 0)) return undefined
  return clampPaneSizes({ left: left / (left + right), right: right / (left + right) })
}

export function paneSizesFromWidths(left: number, right: number): PaneSizes | undefined {
  if (!(left > 0) || !(right > 0)) return undefined
  return clampPaneSizes({ left: left / (left + right), right: right / (left + right) })
}

export function paneSizesNear(a: PaneSizes, b: PaneSizes, epsilon = PANE_SIZE_EPSILON): boolean {
  return Math.abs(a.left - b.left) < epsilon && Math.abs(a.right - b.right) < epsilon
}

/**
 * 没缓存 → 套默认（已经是默认则只记下）；有缓存且对不上 → 跟缓存。
 */
export function planPaneSizes(
  current: PaneSizes,
  cached: PaneSizes | undefined,
): { readonly apply: PaneSizes } | { readonly cache: PaneSizes } | undefined {
  if (cached !== undefined) return paneSizesNear(current, cached) ? undefined : { apply: cached }
  if (paneSizesNear(current, DEFAULT_PANE_SIZES)) return { cache: DEFAULT_PANE_SIZES }
  return { apply: DEFAULT_PANE_SIZES }
}

export function paneSizeGridTemplate(sizes: PaneSizes): string {
  return `minmax(0, ${sizes.left}fr) 0px minmax(0, ${sizes.right}fr)`
}

export function localPaneSizeStore(storage?: Storage): PaneSizeStore {
  const mem = storage ?? (typeof globalThis.localStorage === 'undefined' ? undefined : globalThis.localStorage)
  return {
    read() {
      if (mem === undefined) return undefined
      try { return parsePaneSizes(mem.getItem(PANE_SIZE_STORAGE_KEY)) } catch { return undefined }
    },
    write(sizes) {
      if (mem === undefined) return
      try { mem.setItem(PANE_SIZE_STORAGE_KEY, JSON.stringify(clampPaneSizes(sizes))) } catch { /* quota / private mode */ }
    },
  }
}

function inHiddenSession(el: Element): boolean {
  return el.closest(HIDDEN_SESSION) !== null
}

function dockColumns(root: ParentNode): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(DOCK_COLUMN)].filter(el => !inHiddenSession(el))
}

function dockSplit(root: ParentNode): HTMLElement | undefined {
  return [...root.querySelectorAll<HTMLElement>(DOCK_SPLIT)].find(el => !inHiddenSession(el))
}

export function readDockPaneSizes(root: ParentNode): PaneSizes | undefined {
  const columns = dockColumns(root)
  if (columns.length !== 2) return undefined
  return paneSizesFromWidths(columns[0]!.getBoundingClientRect().width, columns[1]!.getBoundingClientRect().width)
}

function writeSplitGrid(root: ParentNode, sizes: PaneSizes): void {
  const split = dockSplit(root)
  if (split === undefined) return
  split.style.gridTemplateColumns = paneSizeGridTemplate(sizes)
}

function firePointer(target: EventTarget, type: string, x: number, y: number, down: boolean, view: Window | null): void {
  target.dispatchEvent(new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    pointerId: 1,
    pointerType: 'mouse',
    clientX: x,
    clientY: y,
    buttons: down ? 1 : 0,
    view,
  }))
}

/** 走分隔条手势，让 dockkit 自己 resizeSplit 并写入它的会话布局。 */
function dragDividerTo(root: ParentNode, sizes: PaneSizes): void {
  const split = dockSplit(root)
  const divider = split?.querySelector<HTMLElement>(DOCK_DIVIDER)
  if (split === undefined || divider === undefined || divider === null) return
  const box = split.getBoundingClientRect()
  const handle = divider.getBoundingClientRect()
  const win = divider.ownerDocument.defaultView
  if (!(box.width > 0) || !(handle.width >= 0) || win === null) return
  const y = handle.top + handle.height / 2
  const x = box.left + box.width * sizes.left
  firePointer(divider, 'pointerdown', handle.left + handle.width / 2, y, true, win)
  firePointer(win, 'pointermove', x, y, true, win)
  firePointer(win, 'pointerup', x, y, false, win)
}

function eventDocument(root: ParentNode): Document | undefined {
  return root instanceof Document ? root : root.ownerDocument ?? undefined
}

/**
 * 每组两栏（同一个 split 元素）只套一次比例。dockkit 不一定接受改动，
 * 套完再看比例去重试会和它的重绘互相触发，把渲染线程卡死。
 */
export function createPaneSizer(options: {
  readonly store: PaneSizeStore
  readonly root: ParentNode
  readonly busy?: () => boolean
}): () => void {
  const { store, root } = options
  const settled = new WeakSet<object>()
  return () => {
    if (options.busy?.() === true) return
    const split = dockSplit(root)
    if (split === undefined || settled.has(split)) return
    const current = readDockPaneSizes(root)
    if (current === undefined) return
    settled.add(split)
    const planned = planPaneSizes(current, store.read())
    if (planned === undefined) return
    if ('cache' in planned) {
      store.write(planned.cache)
      return
    }
    writeSplitGrid(root, planned.apply)
    dragDividerTo(root, planned.apply)
    store.write(planned.apply)
  }
}

/**
 * 两栏出现后套默认或缓存比例；用户拖完分隔条写入缓存。不拦截 openTab / split。
 */
export function installPaneWidths(options?: {
  readonly store?: PaneSizeStore
  readonly root?: ParentNode
}): Disposable {
  const store = options?.store ?? localPaneSizeStore()
  const root = options?.root ?? (typeof document === 'undefined' ? undefined : document)
  if (root === undefined) return () => {}

  let dragging = false
  let applying = false
  let queued = false
  let disposed = false
  const doc = eventDocument(root)
  const sizer = createPaneSizer({ store, root, busy: () => disposed || dragging })

  const sync = (): void => {
    applying = true
    try { sizer() } finally { applying = false }
  }

  const schedule = (): void => {
    if (queued || disposed) return
    queued = true
    setTimeout(() => {
      queued = false
      sync()
    }, 0)
  }

  const onPointerDown = (event: Event): void => {
    if (applying) return
    const target = event.target
    if (!(target instanceof Element) || target.closest(DOCK_DIVIDER) === null) return
    dragging = true
  }
  const onPointerUp = (): void => {
    if (!dragging) return
    dragging = false
    if (applying) return
    queueMicrotask(() => {
      if (disposed || applying) return
      const current = readDockPaneSizes(root)
      if (current !== undefined) store.write(current)
    })
  }

  const observer = new MutationObserver(schedule)
  const observeTarget: Node = root instanceof Document ? (root.body ?? root.documentElement) : root
  observer.observe(observeTarget, { childList: true, subtree: true })
  doc?.addEventListener('pointerdown', onPointerDown, true)
  doc?.addEventListener('pointerup', onPointerUp, true)
  doc?.addEventListener('pointercancel', onPointerUp, true)
  schedule()

  return () => {
    disposed = true
    observer.disconnect()
    doc?.removeEventListener('pointerdown', onPointerDown, true)
    doc?.removeEventListener('pointerup', onPointerUp, true)
    doc?.removeEventListener('pointercancel', onPointerUp, true)
  }
}
