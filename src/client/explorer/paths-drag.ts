/** 文件栏拖到对话输入框用的载荷；树内搬家仍读同一份。 */
export const PATHS_DRAG_TYPE = 'application/x-dsh-cursor-edit-ui-paths'

export const COMPOSER_DROP_SELECTOR = '[data-composer-card], [data-composer-input]'

export interface PathsDragItem {
  readonly path: string
  readonly type: 'file' | 'directory'
}

const VERSION = 1

export function serializePathsDrag(items: readonly PathsDragItem[]): string {
  return JSON.stringify({ v: VERSION, items })
}

function asItem(value: unknown): PathsDragItem | undefined {
  if (typeof value === 'string' && value !== '') return { path: value, type: 'file' }
  if (typeof value !== 'object' || value === null) return undefined
  const { path, type } = value as Record<string, unknown>
  if (typeof path !== 'string' || path === '') return undefined
  if (type !== 'file' && type !== 'directory') return undefined
  return { path, type }
}

export function parsePathsDrag(raw: string): readonly PathsDragItem[] | undefined {
  let value: unknown
  try { value = JSON.parse(raw) } catch { return undefined }
  if (Array.isArray(value)) {
    const items = value.map(asItem).filter((item): item is PathsDragItem => item !== undefined)
    return items.length === value.length && items.length > 0 ? items : undefined
  }
  if (typeof value !== 'object' || value === null) return undefined
  const { v, items } = value as Record<string, unknown>
  if (v !== VERSION || !Array.isArray(items)) return undefined
  const parsed = items.map(asItem)
  if (parsed.some(item => item === undefined)) return undefined
  const ok = parsed.filter((item): item is PathsDragItem => item !== undefined)
  return ok.length > 0 ? ok : undefined
}

export function dragItemsFor(
  keys: readonly string[],
  types: ReadonlyMap<string, 'file' | 'directory' | 'other'>,
): PathsDragItem[] {
  return keys.map(path => ({ path, type: types.get(path) === 'directory' ? 'directory' : 'file' }))
}

export function shouldCopyOntoComposer(input: {
  readonly types: readonly string[]
  readonly overComposer: boolean
}): boolean {
  return input.overComposer && input.types.includes(PATHS_DRAG_TYPE)
}

export function isComposerElement(el: { closest(selector: string): unknown } | null): boolean {
  return el !== null && el.closest(COMPOSER_DROP_SELECTOR) != null
}

/** 输入框里落下的常常是文本节点，closest 要从父元素走。 */
export function dropElement(target: EventTarget | null | { readonly parentElement?: { closest(selector: string): unknown } | null }): {
  closest(selector: string): unknown
} | null {
  if (target === null || target === undefined) return null
  if (typeof target === 'object' && 'closest' in target && typeof target.closest === 'function') {
    return target as { closest(selector: string): unknown }
  }
  const parent = 'parentElement' in target ? target.parentElement : null
  return parent ?? null
}
