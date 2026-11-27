import type { WorkspaceDirectoryEntry } from '../types.ts'
import { EMPTY_SELECTION, remapSelection, type Selection } from './selection.ts'
import { baseName, isHiddenName, isWithin, parentKey, remapKey } from './tree-paths.ts'

export type Children =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly entries: readonly WorkspaceDirectoryEntry[]; readonly truncated: boolean }
  | { readonly status: 'failed'; readonly message: string }

/** 空目录画新建入口；正在该目录新建时不画（行内输入框已经在）。 */
export function showEmptyCreateActions(node: Children | undefined, creatingHere: boolean): boolean {
  return node !== undefined && node.status === 'ready' && node.entries.length === 0 && !creatingHere
}

export interface TreeRow {
  /** 相对会话工作目录；根为空串。 */
  readonly path: string
  readonly name: string
  readonly type: WorkspaceDirectoryEntry['type']
  readonly depth: number
  readonly expanded: boolean
  readonly hidden: boolean
}

export function joinPath(dir: string, name: string): string {
  return dir === '' ? name : `${dir}/${name}`
}

/** 树内相对键 → `list` / 打开文件要的绝对路径。 */
export function listPath(root: string, dir: string): string {
  if (dir === '') return root
  return root.endsWith('/') || root.endsWith('\\') ? `${root}${dir}` : `${root}/${dir}`
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

export function sortEntries(entries: readonly WorkspaceDirectoryEntry[]): WorkspaceDirectoryEntry[] {
  return [...entries].sort((a, b) => {
    const dirA = a.type === 'directory' ? 0 : 1
    const dirB = b.type === 'directory' ? 0 : 1
    return dirA - dirB || collator.compare(a.name, b.name)
  })
}

function remapKeys<V>(map: Map<string, V>, from: string, to: string): Map<string, V> {
  const out = new Map<string, V>()
  for (const [key, value] of map) if (!isWithin(key, from)) out.set(key, value)
  for (const [key, value] of map) if (isWithin(key, from)) out.set(remapKey(key, from, to), value)
  return out
}

export interface TreeSnapshot {
  readonly children: ReadonlyMap<string, Children>
  readonly expanded: ReadonlySet<string>
  readonly selection: Selection
}

export class TreeModel {
  #version = 0
  #children = new Map<string, Children>()
  #expanded = new Set<string>()
  #selection: Selection = EMPTY_SELECTION
  readonly #listeners = new Set<() => void>()

  readonly getSnapshot = (): number => this.#version

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => { this.#listeners.delete(listener) }
  }

  reset(): void {
    this.#children = new Map()
    this.#expanded = new Set()
    this.#selection = EMPTY_SELECTION
    this.#emit()
  }

  take(): TreeSnapshot {
    return {
      children: new Map(this.#children),
      expanded: new Set(this.#expanded),
      selection: this.#selection,
    }
  }

  restore(snap: TreeSnapshot): void {
    this.#children = new Map(snap.children)
    this.#expanded = new Set(snap.expanded)
    this.#selection = snap.selection
    this.#emit()
  }

  children(dir: string): Children | undefined {
    return this.#children.get(dir)
  }

  setChildren(dir: string, children: Children): void {
    this.#children.set(dir, children)
    this.#emit()
  }

  isExpanded(dir: string): boolean {
    return this.#expanded.has(dir)
  }

  /** @returns 切换后是否展开 */
  toggle(dir: string): boolean {
    const open = !this.#expanded.has(dir)
    if (open) this.#expanded.add(dir)
    else this.#expanded.delete(dir)
    this.#emit()
    return open
  }

  expand(dir: string): void {
    if (dir === '' || this.#expanded.has(dir)) return
    this.#expanded.add(dir)
    this.#emit()
  }

  /** 已展开、且祖先链也都展开、已读过的目录（含根）；文件操作与目录监听按它们工作。 */
  loadedDirs(): string[] {
    return ['', ...this.#expanded].filter(dir => this.#children.has(dir) && this.#ancestorsExpanded(dir))
  }

  #ancestorsExpanded(dir: string): boolean {
    let cur = dir
    while (cur !== '') {
      if (!this.#expanded.has(cur)) return false
      const slash = cur.lastIndexOf('/')
      cur = slash < 0 ? '' : cur.slice(0, slash)
    }
    return true
  }

  /** 文件或文件夹改名 / 移走：父目录条目、展开状态、已读的子项、选择都换到新键下。 */
  remap(from: string, to: string): void {
    this.#remapParentEntries(from, to)
    this.#children = remapKeys(this.#children, from, to)
    this.#expanded = new Set([...this.#expanded].map(key => remapKey(key, from, to)))
    this.#selection = remapSelection(this.#selection, key => remapKey(key, from, to))
    this.#emit()
  }

  #remapParentEntries(from: string, to: string): void {
    const fromDir = parentKey(from)
    const fromName = baseName(from)
    const toDir = parentKey(to)
    const toName = baseName(to)
    const srcNode = this.#children.get(fromDir)
    const movedEntry = srcNode?.status === 'ready'
      ? srcNode.entries.find(entry => entry.name === fromName)
      : undefined
    const fallbackType: WorkspaceDirectoryEntry['type'] = this.#children.has(from) || this.#expanded.has(from)
      ? 'directory'
      : 'file'
    const nextEntry: WorkspaceDirectoryEntry = movedEntry === undefined
      ? { name: toName, type: fallbackType }
      : { ...movedEntry, name: toName }
    if (fromDir === toDir) {
      if (srcNode?.status === 'ready') {
        const entries = srcNode.entries
          .filter(entry => entry.name !== toName || entry.name === fromName)
          .map(entry => entry.name === fromName ? nextEntry : entry)
        this.#children.set(fromDir, { ...srcNode, entries })
      }
      return
    }
    if (srcNode?.status === 'ready') {
      this.#children.set(fromDir, {
        ...srcNode,
        entries: srcNode.entries.filter(entry => entry.name !== fromName),
      })
    }
    const dstNode = this.#children.get(toDir)
    if (dstNode?.status === 'ready' && !dstNode.entries.some(entry => entry.name === toName)) {
      this.#children.set(toDir, { ...dstNode, entries: [...dstNode.entries, nextEntry] })
    }
  }

  /** 删掉的项：连同下面的展开状态、子项与选择一起忘掉。 */
  forget(key: string): void {
    for (const dir of [...this.#children.keys()]) if (isWithin(dir, key)) this.#children.delete(dir)
    for (const dir of [...this.#expanded]) if (isWithin(dir, key)) this.#expanded.delete(dir)
    this.#selection = remapSelection(this.#selection, item => isWithin(item, key) ? undefined : item)
    this.#emit()
  }

  selection(): Selection {
    return this.#selection
  }

  setSelection(selection: Selection): void {
    if (selection === this.#selection) return
    this.#selection = selection
    this.#emit()
  }

  rows(): TreeRow[] {
    const out: TreeRow[] = []
    const walk = (dir: string, depth: number): void => {
      const node = this.#children.get(dir)
      if (node?.status !== 'ready') return
      for (const entry of sortEntries(node.entries)) {
        const path = joinPath(dir, entry.name)
        const expanded = entry.type === 'directory' && this.#expanded.has(path)
        out.push({ path, name: entry.name, type: entry.type, depth, expanded, hidden: isHiddenName(entry.name) })
        if (expanded) walk(path, depth + 1)
      }
    }
    walk('', 0)
    return out
  }

  #emit(): void {
    this.#version += 1
    for (const listener of this.#listeners) listener()
  }
}
