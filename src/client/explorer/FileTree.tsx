import { Fragment, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { DragEvent, MouseEvent as ReactMouseEvent, ReactNode } from 'react'
import type { WorkbenchTabs } from '../shell/tabs.ts'
import type { Translate } from '../types.ts'
import type { ExplorerController, MenuTarget } from './controller.ts'
import { EntryIcon, RefreshIcon } from './icons.tsx'
import type { ClickModifiers } from './selection.ts'
import { scrollRowIntoScroller } from './scroll-row.ts'
import { showEmptyCreateActions, type TreeModel, type TreeRow } from './tree.ts'
import { installComposerPathDrop } from './composer-drop.ts'
import { dragItemsFor, serializePathsDrag, PATHS_DRAG_TYPE, type PathsDragItem } from './paths-drag.ts'
import { keyFolder, parentKey, relativeKey, workspaceLabel } from './tree-paths.ts'

export interface FileTreeDeps {
  readonly controller: ExplorerController
  readonly tabs: Pick<WorkbenchTabs, 'subscribe' | 'getSnapshot'>
  readonly t: Translate
  /** 打开 dsh 的右键菜单；dsh 没有菜单服务时什么也不做。 */
  readonly openMenu: (target: MenuTarget, point: { readonly x: number; readonly y: number }) => void
  /** 拖到对话输入卡片：插入 dsh 原生 `@路径` 标签。 */
  readonly addFilesToChat: (sessionId: string, items: readonly PathsDragItem[]) => void
}

export interface FileTreeProps {
  readonly sessionId: string | undefined
  /** 会话工作目录（绝对路径）。 */
  readonly root: string | undefined
}

const NOTICE_MS = 5000
/** 右键菜单关闭时会把焦点还给行按钮；刚出现的输入框这段时间里失焦不算放弃。 */
const BLUR_GRACE_MS = 300

const indent = (depth: number): { paddingLeft: string } => ({ paddingLeft: `${String(10 + depth * 18)}px` })

function modifiers(event: ReactMouseEvent): ClickModifiers {
  return { toggle: event.ctrlKey || event.metaKey, range: event.shiftKey }
}

interface NameInputProps {
  readonly initial: string
  readonly depth: number
  readonly icon: ReactNode
  readonly label: string
  readonly onCommit: (name: string) => Promise<boolean>
  readonly onCancel: () => void
}

/** 行内输入框：Enter 确定、Esc 放弃、点别处按当前内容确定。 */
function NameInput({ initial, depth, icon, label, onCommit, onCancel }: NameInputProps): ReactNode {
  const ref = useRef<HTMLInputElement | null>(null)
  const [value, setValue] = useState(initial)
  const mountedAt = useRef(Date.now())
  const settled = useRef(false)

  const focus = (): void => {
    const input = ref.current
    if (input === null) return
    input.focus()
    const dot = initial.lastIndexOf('.')
    input.setSelectionRange(0, dot > 0 ? dot : initial.length)
  }
  useEffect(() => {
    const frame = requestAnimationFrame(focus)
    return () => { cancelAnimationFrame(frame) }
  }, [])

  const commit = async (fromBlur: boolean): Promise<void> => {
    if (settled.current) return
    settled.current = true
    const closed = await onCommit(value)
    if (closed) return
    if (fromBlur) {
      onCancel()
      return
    }
    settled.current = false
    ref.current?.focus()
  }

  return (
    <div className="cui-row cui-row-edit" style={indent(depth)} onClick={(event) => { event.stopPropagation() }}>
      {icon}
      <input ref={ref} className="cui-row-input" value={value} aria-label={label} spellCheck={false}
        onChange={(event) => { setValue(event.target.value) }}
        onKeyDown={(event) => {
          event.stopPropagation()
          if (event.key === 'Enter') void commit(false)
          else if (event.key === 'Escape') { settled.current = true; onCancel() }
        }}
        onBlur={() => {
          if (Date.now() - mountedAt.current < BLUR_GRACE_MS) { requestAnimationFrame(focus); return }
          void commit(true)
        }} />
    </div>
  )
}

function Hint({ tree, dir, depth, creating, t, onCreate }: {
  readonly tree: TreeModel
  readonly dir: string
  readonly depth: number
  readonly creating: boolean
  readonly t: Translate
  readonly onCreate: (entry: 'file' | 'directory') => void
}): ReactNode {
  const node = tree.children(dir)
  const style = indent(depth)
  if (node === undefined || node.status === 'loading') return <div className="cui-row-hint" style={style}>{t('explorer.loading')}</div>
  if (node.status === 'failed') return <div className="cui-row-hint" style={style}>{node.message}</div>
  if (showEmptyCreateActions(node, creating)) {
    const pane = dir === ''
    return (
      <div className={pane ? 'cui-empty-actions cui-empty-actions-pane' : 'cui-empty-actions'}
        style={pane ? undefined : style} onClick={(event) => { event.stopPropagation() }}>
        <button type="button" className="cui-empty-action" data-empty-create="file"
          onClick={() => { onCreate('file') }}>{t('menu.newFile')}</button>
        <button type="button" className="cui-empty-action" data-empty-create="directory"
          onClick={() => { onCreate('directory') }}>{t('menu.newFolder')}</button>
      </div>
    )
  }
  if (node.status === 'ready' && node.truncated) return <div className="cui-row-hint" style={style}>{t('explorer.truncated')}</div>
  return null
}

export function createFileTree(deps: FileTreeDeps): (props: FileTreeProps) => ReactNode {
  const { controller, tabs, t } = deps
  const tree = controller.tree

  return function CreatorFileTree({ sessionId, root }: FileTreeProps): ReactNode {
    const treeVersion = useSyncExternalStore(tree.subscribe, tree.getSnapshot, tree.getSnapshot)
    const view = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot)
    const snap = useSyncExternalStore(tabs.subscribe, tabs.getSnapshot, tabs.getSnapshot)
    const treeRef = useRef<HTMLDivElement | null>(null)
    const pendingLocate = useRef<string | undefined>(undefined)

    useEffect(() => {
      controller.bind(sessionId, root)
      return () => { controller.unbind() }
    }, [sessionId, root])

    useEffect(() => {
      if (sessionId === undefined) return undefined
      return installComposerPathDrop(document, (items) => { deps.addFilesToChat(sessionId, items) })
    }, [sessionId])

    const notice = view.notice
    useEffect(() => {
      if (notice === undefined) return undefined
      const timer = setTimeout(() => { controller.dismissNotice(notice.seq) }, NOTICE_MS)
      return () => { clearTimeout(timer) }
    }, [notice])

    const activePath = snap.tabs.find(tab => tab.key === snap.active)?.path
    const revealCurrent = (): void => {
      const tree = treeRef.current
      const el = tree?.querySelector('[data-current="true"]')
      if (tree instanceof HTMLElement && el instanceof HTMLElement) scrollRowIntoScroller(tree, el)
    }
    useEffect(() => {
      if (activePath === undefined || sessionId === undefined || root === undefined || root === '') {
        pendingLocate.current = undefined
        return
      }
      let cancelled = false
      pendingLocate.current = activePath
      void controller.locate(activePath).then(() => {
        if (cancelled) return
        requestAnimationFrame(() => {
          if (cancelled) return
          revealCurrent()
          pendingLocate.current = undefined
        })
      })
      return () => { cancelled = true }
    }, [activePath, snap.locateAt, sessionId, root])

    useLayoutEffect(() => {
      if (pendingLocate.current === undefined) return
      revealCurrent()
    }, [activePath, treeVersion, snap.locateAt])

    useLayoutEffect(() => {
      const key = view.revealed?.key
      const tree = treeRef.current
      if (key === undefined || !(tree instanceof HTMLElement)) return
      const el = Array.from(tree.querySelectorAll<HTMLElement>('[data-path]')).find(node => node.dataset.path === key)
      if (el !== undefined) scrollRowIntoScroller(tree, el)
    }, [view.revealed])

    if (sessionId === undefined || root === undefined || root === '') {
      return <div className="cui-row-hint">{t('creator.noSession')}</div>
    }

    const fold = keyFolder(root)
    const foldedKey = (path: string): string | undefined => {
      const key = relativeKey(root, path)
      return key === undefined ? undefined : fold(key)
    }
    const current = activePath === undefined ? undefined : foldedKey(activePath)
    const rows = tree.rows()
    const order = rows.map(row => row.path)
    const selected = new Set(tree.selection().items)

    const openMenu = (event: ReactMouseEvent, row: TreeRow | undefined): void => {
      event.preventDefault()
      event.stopPropagation()
      const target = controller.menuTarget(row)
      if (target !== undefined) deps.openMenu(target, { x: event.clientX, y: event.clientY })
    }

    const dragOver = (event: DragEvent, dir: string): void => {
      if (!controller.isDragging()) return
      event.stopPropagation()
      if (!controller.dragOver(dir)) return
      event.preventDefault()
      event.dataTransfer.dropEffect = 'move'
    }

    const drop = (event: DragEvent, dir: string): void => {
      if (!controller.isDragging()) return
      event.preventDefault()
      event.stopPropagation()
      void controller.drop(dir)
    }

    const createRow = (dir: string, depth: number): ReactNode => {
      const edit = view.edit
      if (edit?.kind !== 'create' || edit.dir !== dir) return null
      return (
        <NameInput key={`create:${dir}:${edit.entry}`} initial="" depth={depth}
          icon={<EntryIcon name="" type={edit.entry} expanded={false} />}
          label={t(edit.entry === 'file' ? 'menu.newFile' : 'menu.newFolder')}
          onCommit={name => controller.commitEdit(name)} onCancel={() => { controller.cancelEdit() }} />
      )
    }

    const renderRow = (row: TreeRow): ReactNode => {
      const edit = view.edit
      const icon = <EntryIcon name={row.name} type={row.type} expanded={row.expanded} />
      if (edit?.kind === 'rename' && edit.key === row.path) {
        return (
          <NameInput initial={row.name} depth={row.depth} icon={icon} label={t('menu.rename')}
            onCommit={name => controller.commitEdit(name)} onCancel={() => { controller.cancelEdit() }} />
        )
      }
      const dir = row.type === 'directory' ? row.path : parentKey(row.path)
      return (
        <button type="button" role="treeitem" className="cui-row" style={indent(row.depth)} draggable
          data-path={row.path} data-type={row.type}
          aria-selected={selected.has(row.path)} aria-expanded={row.type === 'directory' ? row.expanded : undefined}
          data-selected={selected.has(row.path) ? 'true' : 'false'}
          data-current={row.type === 'file' && current === fold(row.path) ? 'true' : 'false'}
          data-hidden={row.hidden ? 'true' : 'false'}
          data-drop={row.type === 'directory' && view.dropTarget === row.path ? 'true' : 'false'}
          onClick={(event) => { event.stopPropagation(); controller.click(row, modifiers(event), order) }}
          onContextMenu={(event) => { openMenu(event, row) }}
          onDragStart={(event) => {
            const keys = controller.startDrag(row.path)
            const types = new Map(tree.rows().map(entry => [entry.path, entry.type]))
            event.dataTransfer.setData(PATHS_DRAG_TYPE, serializePathsDrag(dragItemsFor(keys, types)))
            event.dataTransfer.effectAllowed = 'copyMove'
          }}
          onDragOver={(event) => { dragOver(event, dir) }}
          onDrop={(event) => { drop(event, dir) }}
          onDragEnd={() => { controller.endDrag() }}>
          {icon}
          <span className="cui-row-name">{row.name}</span>
        </button>
      )
    }

    return (
      <>
        <div className="cui-explorer-head" title={root}>
          <EntryIcon name="" type="directory" expanded={true} />
          <span className="cui-explorer-title">{workspaceLabel(root)}</span>
          <button type="button" className="cui-explorer-refresh" aria-label={t('explorer.refresh')} title={t('explorer.refresh')}
            onClick={() => { void controller.refresh() }}>
            <RefreshIcon />
          </button>
        </div>
        {notice === undefined ? null : <div className="cui-notice cui-explorer-notice" role="status">{notice.text}</div>}
        <div ref={treeRef} className="cui-tree" role="tree" aria-multiselectable="true" tabIndex={-1}
          data-drop={view.dropTarget === '' ? 'true' : 'false'}
          onClick={() => { controller.clearSelection() }}
          onContextMenu={(event) => { openMenu(event, undefined) }}
          onKeyDown={(event) => {
            const items = tree.selection().items
            if (event.key === 'F2' && items.length === 1 && items[0] !== undefined) controller.beginRename(items[0])
            else if (event.key === 'Delete' && items.length > 0) void controller.requestDelete(items)
          }}
          onDragOver={(event) => { dragOver(event, '') }}
          onDrop={(event) => { drop(event, '') }}
          onDragLeave={(event) => {
            if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) controller.dragLeave()
          }}>
          {createRow('', 0)}
          {rows.map(row => (
            <Fragment key={row.path}>
              {renderRow(row)}
              {row.expanded ? createRow(row.path, row.depth + 1) : null}
              {row.expanded ? (
                <Hint tree={tree} dir={row.path} depth={row.depth + 1}
                  creating={view.edit?.kind === 'create' && view.edit.dir === row.path}
                  t={t} onCreate={(entry) => { controller.beginCreate(row.path, entry) }} />
              ) : null}
            </Fragment>
          ))}
          <Hint tree={tree} dir="" depth={0}
            creating={view.edit?.kind === 'create' && view.edit.dir === ''}
            t={t} onCreate={(entry) => { controller.beginCreate('', entry) }} />
        </div>
      </>
    )
  }
}