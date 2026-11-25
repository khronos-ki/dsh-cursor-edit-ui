/**
 * 文件栏的选择：选中项 + 锚点。
 *
 * 锚点只由单击、Ctrl（macOS Command）+单击更新；Shift+单击总是从锚点到这一项整段替换，
 * 不从上一次 Shift 的终点再扩，也不和上一段取并集。
 */
export interface Selection {
  /** 树内相对键，按加入的先后。 */
  readonly items: readonly string[]
  readonly anchor: string | undefined
}

export interface ClickModifiers {
  /** Ctrl / Command */
  readonly toggle: boolean
  readonly range: boolean
}

export const EMPTY_SELECTION: Selection = { items: [], anchor: undefined }

/** 只有不按修饰键的单击才打开文件、展开文件夹。 */
export function opensOnClick(mods: ClickModifiers): boolean {
  return !mods.toggle && !mods.range
}

/** @param order 当前可见的行，自上而下。 */
export function clickSelection(current: Selection, order: readonly string[], path: string, mods: ClickModifiers): Selection {
  if (mods.range) {
    const { anchor } = current
    const from = anchor === undefined ? -1 : order.indexOf(anchor)
    const to = order.indexOf(path)
    if (from < 0 || to < 0) return { items: [path], anchor }
    return { items: order.slice(Math.min(from, to), Math.max(from, to) + 1), anchor }
  }
  if (mods.toggle) {
    const items = current.items.includes(path) ? current.items.filter(item => item !== path) : [...current.items, path]
    return { items, anchor: path }
  }
  return { items: [path], anchor: path }
}

/** 右键：点在选中项上保持多选；点在别处只选这一项，锚点不动。 */
export function contextSelection(current: Selection, path: string): Selection {
  return current.items.includes(path) ? current : { items: [path], anchor: current.anchor }
}

/** 文件或文件夹改名 / 移走后，选中项与锚点跟着换键。 */
export function remapSelection(current: Selection, remap: (key: string) => string | undefined): Selection {
  const items: string[] = []
  for (const item of current.items) {
    const next = remap(item)
    if (next !== undefined && !items.includes(next)) items.push(next)
  }
  return { items, anchor: current.anchor === undefined ? undefined : remap(current.anchor) }
}
