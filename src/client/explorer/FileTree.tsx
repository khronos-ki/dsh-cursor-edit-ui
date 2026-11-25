import { Fragment, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { DragEvent, MouseEvent as ReactMouseEvent, ReactNode } from 'react'
import type { Documents } from '../editor/documents.ts'
import type { WorkbenchTabs } from '../shell/tabs.ts'
import type { Translate } from '../types.ts'
import type { ExplorerController, MenuTarget } from './controller.ts'
import { DeleteDialog } from './DeleteDialog.tsx'
import { EntryIcon } from './icons.tsx'
import type { ExplorerPrefs } from './prefs.ts'
import type { ClickModifiers } from './selection.ts'
import type { TreeModel, TreeRow } from './tree.ts'
import { isHiddenName, keyFolder, parentKey, relativeKey } from './tree-paths.ts'

export interface FileTreeDeps {
  readonly controller: ExplorerController
  readonly prefs: ExplorerPrefs
  readonly tabs: Pick<WorkbenchTabs, 'subscribe' | 'getSnapshot'>
  readonly documents: Pick<Documents, 'subscribe' | 'state'>
  readonly t: Translate
  /** 打开 dsh 的右键菜单；dsh 没有菜单服务时什么也不做。 */
  readonly openMenu: (target: MenuTarget, point: { readonly x: number; readonly y: number }) => void
}

export interface FileTreeProps {
  readonly sessionId: string | undefined
  /** 会话工作目录（绝对路径）。 */
  readonly root: string | undefined
}

const DRAG_TYPE = 'application/x-dsh-cursor-edit-ui-paths'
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

function Hint({ tree, dir, depth, showHidden, t }: {
  readonly tree: TreeModel; readonly dir: string; readonly depth: number; readonly showHidden: boolean; readonly t: Translate
}): ReactNode {
  const node = tree.children(dir)
  const style = indent(depth)
  if (node === undefined || node.status === 'loading') return <div className="cui-row-hint" style={style}>{t('explorer.loading')}</div>
  if (node.status === 'failed') return <div className="cui-row-hint" style={style}>{node.message}</div>
  const visible = showHidden ? node.entries.length : node.entries.filter(entry => !isHiddenName(entry.name)).length
  if (visible === 0) {
    return <div className="cui-row-hint" style={style}>{t(node.entries.length === 0 ? 'explorer.empty' : 'explorer.onlyHidden')}</div>
  }
  if (node.truncated) return <div className="cui-row-hint" style={style}>{t('explorer.truncated')}</div>
  return null
}

export function createFileTree(deps: FileTreeDeps): (props: FileTreeProps) => ReactNode {
  const { controller, prefs, tabs, documents, t } = deps
  const tree = controller.tree

  return function CreatorFileTree({ sessionId, root }: FileTreeProps): ReactNode {
    useSyncExternalStore(tree.subscribe, tree.getSnapshot, tree.getSnapshot)
    const view = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot)
    const showHidden = useSyncExternalStore(prefs.subscribe, prefs.getSnapshot, prefs.getSnapshot)
    const snap = useSyncExternalStore(tabs.subscribe, tabs.getSnapshot, tabs.getSnapshot)
    // 非当前标签的未保存状态也会变，按集合订阅才能及时重画圆点。
    const readDirty = (): string => snap.tabs.filter(tab => documents.state(tab.key)?.dirty === true).map(tab => tab.path).join('\n')
    const dirtyPaths = useSyncExternalStore(documents.subscribe, readDirty, readDirty)

    useEffect(() => {
      controller.bind(sessionId, root)
      return () => { controller.unbind() }
    }, [sessionId, root])

    const notice = view.notice
    useEffect(() => {
      if (notice === undefined) return undefined
      const timer = setTimeout(() => { controller.dismissNotice(notice.seq) }, NOTICE_MS)
      return () => { clearTimeout(timer) }
    }, [notice])

    if (sessionId === undefined || root === undefined || root === '') {
      return <div className="cui-row-hint">{t('creator.noSession')}</div>
    }

    const fold = keyFolder(root)
    const foldedKey = (path: string): string | undefined => {
      const key = relativeKey(root, path)
      return key === undefined ? undefined : fold(key)
    }
    const activePath = snap.tabs.find(tab => tab.key === snap.active)?.path
    const current = activePath === undefined ? undefined : foldedKey(activePath)
    const dirty = new Set(dirtyPaths === '' ? [] : dirtyPaths.split('\n').map(foldedKey))
    const rows = tree.rows(showHidden)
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
      const isDirty = row.type === 'file' && dirty.has(fold(row.path))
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
            event.dataTransfer.setData(DRAG_TYPE, JSON.stringify(keys))
            event.dataTransfer.effectAllowed = 'move'
          }}
          onDragOver={(event) => { dragOver(event, dir) }}
          onDrop={(event) => { drop(event, dir) }}
          onDragEnd={() => { controller.endDrag() }}>
          {icon}
          <span className="cui-row-name">{row.name}</span>
          {isDirty ? <span className="cui-row-dot" title={t('explorer.unsaved')}>●</span> : null}
        </button>
      )
    }

    return (
      <>
        <div className="cui-explorer-bar">
          <button type="button" className="cui-explorer-toggle" aria-pressed={showHidden} data-active={showHidden ? 'true' : 'false'}
            onClick={() => { prefs.setShowHidden(!showHidden) }}>
            {t('explorer.showHidden')}
          </button>
        </div>
        {notice === undefined ? null : <div className="cui-notice cui-explorer-notice" role="status">{notice.text}</div>}
        <div className="cui-tree" role="tree" aria-multiselectable="true" tabIndex={-1}
          data-drop={view.dropTarget === '' ? 'true' : 'false'}
          onClick={() => { controller.clearSelection() }}
          onContextMenu={(event) => { openMenu(event, undefined) }}
          onKeyDown={(event) => {
            const items = tree.selection().items
            if (event.key === 'F2' && items.length === 1 && items[0] !== undefined) controller.beginRename(items[0])
            else if (event.key === 'Delete' && items.length > 0) controller.requestDelete(items)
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
              {row.expanded ? <Hint tree={tree} dir={row.path} depth={row.depth + 1} showHidden={showHidden} t={t} /> : null}
            </Fragment>
          ))}
          <Hint tree={tree} dir="" depth={0} showHidden={showHidden} t={t} />
        </div>
        {view.dialog === undefined ? null : (
          <DeleteDialog request={view.dialog} busy={view.busy} t={t}
            onConfirm={() => { void controller.confirmDelete() }} onCancel={() => { controller.cancelDelete() }} />
        )}
      </>
    )
  }
}