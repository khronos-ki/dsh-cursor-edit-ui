import type { WorkspaceDirectoryEntry } from '../types.ts'

export type Children =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly entries: readonly WorkspaceDirectoryEntry[]; readonly truncated: boolean }
  | { readonly status: 'failed'; readonly message: string }

export interface TreeRow {
  /** 相对会话工作目录；根为空串。 */
  readonly path: string
  readonly name: string
  readonly type: WorkspaceDirectoryEntry['type']
  readonly depth: number
  readonly expanded: boolean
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

export class TreeModel {
  #version = 0
  #children = new Map<string, Children>()
  #expanded = new Set<string>()
  #selected: string | undefined
  readonly #listeners = new Set<() => void>()

  readonly getSnapshot = (): number => this.#version

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => { this.#listeners.delete(listener) }
  }

  reset(): void {
    this.#children = new Map()
    this.#expanded = new Set()
    this.#selected = undefined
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

  select(path: string): void {
    this.#selected = path
    this.#emit()
  }

  selected(): string | undefined {
    return this.#selected
  }

  rows(): TreeRow[] {
    const out: TreeRow[] = []
    const walk = (dir: string, depth: number): void => {
      const node = this.#children.get(dir)
      if (node?.status !== 'ready') return
      for (const entry of sortEntries(node.entries)) {
        const path = joinPath(dir, entry.name)
        const expanded = entry.type === 'directory' && this.#expanded.has(path)
        out.push({ path, name: entry.name, type: entry.type, depth, expanded })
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
