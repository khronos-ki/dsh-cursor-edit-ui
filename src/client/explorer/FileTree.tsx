import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import type { Translate, WorkspaceFilesRemote } from '../types.ts'
import { listPath, TreeModel, type TreeRow } from './tree.ts'

export interface FileTreeDeps {
  readonly files: WorkspaceFilesRemote
  readonly t: Translate
  /** `path` 是绝对路径。 */
  readonly onOpen: (sessionId: string, path: string) => void
}

export interface FileTreeProps {
  readonly sessionId: string | undefined
  /** 会话工作目录（绝对路径）。 */
  readonly root: string | undefined
}

async function load(deps: FileTreeDeps, tree: TreeModel, sessionId: string, root: string, dir: string, signal: AbortSignal): Promise<void> {
  tree.setChildren(dir, { status: 'loading' })
  const failed = (message: string): void => {
    tree.setChildren(dir, { status: 'failed', message: deps.t('explorer.loadFailed', { message }) })
  }
  try {
    const result = await deps.files.list(sessionId, listPath(root, dir), signal)
    // 换会话后旧请求的结果不能落进新树。
    if (signal.aborted) return
    if (result.ok) tree.setChildren(dir, { status: 'ready', entries: result.value.entries, truncated: result.value.truncated })
    else failed(result.error.message)
  } catch (error) {
    if (signal.aborted) return
    failed(error instanceof Error ? error.message : String(error))
  }
}

function hint(tree: TreeModel, dir: string, depth: number, t: Translate): ReactNode {
  const node = tree.children(dir)
  const indent = { paddingLeft: `${String(8 + depth * 14)}px` }
  if (node === undefined || node.status === 'loading') return <div className="cui-row-hint" style={indent}>{t('explorer.loading')}</div>
  if (node.status === 'failed') return <div className="cui-row-hint" style={indent}>{node.message}</div>
  if (node.entries.length === 0) return <div className="cui-row-hint" style={indent}>{t('explorer.empty')}</div>
  if (node.truncated) return <div className="cui-row-hint" style={indent}>{t('explorer.truncated')}</div>
  return null
}

export function createFileTree(deps: FileTreeDeps): (props: FileTreeProps) => ReactNode {
  return function CreatorFileTree({ sessionId, root }: FileTreeProps): ReactNode {
    const tree = useMemo(() => new TreeModel(), [])
    useSyncExternalStore(tree.subscribe, tree.getSnapshot, tree.getSnapshot)
    const signalRef = useRef<AbortSignal | undefined>(undefined)

    useEffect(() => {
      tree.reset()
      if (sessionId === undefined || root === undefined || root === '') return undefined
      const controller = new AbortController()
      signalRef.current = controller.signal
      void load(deps, tree, sessionId, root, '', controller.signal)
      return () => { controller.abort() }
    }, [sessionId, root, tree])

    if (sessionId === undefined || root === undefined || root === '') {
      return <div className="cui-row-hint">{deps.t('creator.noSession')}</div>
    }

    const activate = (row: TreeRow): void => {
      tree.select(row.path)
      if (row.type === 'directory') {
        const signal = signalRef.current
        if (tree.toggle(row.path) && tree.children(row.path) === undefined && signal !== undefined) {
          void load(deps, tree, sessionId, root, row.path, signal)
        }
      } else if (row.type === 'file') {
        deps.onOpen(sessionId, listPath(root, row.path))
      }
    }

    const selected = tree.selected()
    return (
      <div className="cui-tree" role="tree">
        {tree.rows().map(row => (
          <div key={row.path}>
            <button
              type="button"
              role="treeitem"
              className="cui-row"
              aria-expanded={row.type === 'directory' ? row.expanded : undefined}
              data-selected={row.path === selected ? 'true' : 'false'}
              style={{ paddingLeft: `${String(8 + row.depth * 14)}px` }}
              onClick={() => { activate(row) }}
            >
              <span aria-hidden="true">{row.type === 'directory' ? (row.expanded ? '▾' : '▸') : ' '}</span>
              <span>{row.name}</span>
            </button>
            {row.expanded ? hint(tree, row.path, row.depth + 1, deps.t) : null}
          </div>
        ))}
        {hint(tree, '', 0, deps.t)}
      </div>
    )
  }
}
