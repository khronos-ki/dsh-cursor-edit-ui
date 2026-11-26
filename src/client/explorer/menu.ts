import type { Translate } from '../types.ts'
import type { ExplorerController, MenuTarget } from './controller.ts'

/** dsh 右键菜单（`ctx.contextMenus`）里用到的部分。 */
export interface MenuActionLike {
  readonly id: string
  readonly label: string
  readonly danger?: boolean
  readonly disabled?: boolean
  readonly separatorBefore?: boolean
  readonly run?: () => void
}

export interface ContextMenusLike {
  register<T = MenuTarget>(contribution: {
    readonly id: string
    readonly target: string
    readonly order: number
    resolve(target: T, signal: AbortSignal): readonly MenuActionLike[]
  }): () => void
  open<T = MenuTarget>(target: { readonly kind: string; readonly value: T }, point: { readonly x: number; readonly y: number }): void
  close(): void
}

/** 左键点菜单外要关；右键留给打开/换目标；点在菜单里交给 dsh 自己处理。 */
export function shouldCloseMenuOnPointer(event: { readonly button: number; readonly insideMenu: boolean }): boolean {
  return event.button !== 2 && !event.insideMenu
}

function pointerIsInsideMenu(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest('[role="menu"]') !== null
}

/** dsh 只在冒泡阶段听 pointerdown，失焦也不关。捕获阶段 + blur 补上。 */
export function bindMenuDismiss(close: () => void): () => void {
  const onPointerDown = (event: PointerEvent): void => {
    if (!shouldCloseMenuOnPointer({ button: event.button, insideMenu: pointerIsInsideMenu(event.target) })) return
    close()
  }
  const onBlur = (): void => { close() }
  document.addEventListener('pointerdown', onPointerDown, true)
  window.addEventListener('blur', onBlur)
  return () => {
    document.removeEventListener('pointerdown', onPointerDown, true)
    window.removeEventListener('blur', onBlur)
  }
}

/** 本插件自己的目标类别：菜单里只有文件栏的几项，不混进 dsh 对 `file` 的通用操作。 */
export const MENU_KIND = 'dsh-cursor-edit-ui.explorer'

/** 多选：复制路径 + 删除。单项再加新建、重命名、在资源管理器中显示。空白处只有两个新建。 */
export function menuActions(controller: Pick<ExplorerController, 'sessionId' | 'beginCreate' | 'beginRename' | 'requestDelete' | 'copyPaths' | 'reveal'>,
  t: Translate, target: MenuTarget): MenuActionLike[] {
  if (target.sessionId !== controller.sessionId) return []
  const remove = (keys: readonly string[]): MenuActionLike => ({
    id: 'delete', label: t('menu.delete'), danger: true, separatorBefore: true, run: () => { void controller.requestDelete(keys) },
  })
  const copy: MenuActionLike[] = [
    { id: 'copy-path', label: t('menu.copyPath'), run: () => { void controller.copyPaths(target.keys, 'absolute') } },
    { id: 'copy-relative', label: t('menu.copyRelative'), run: () => { void controller.copyPaths(target.keys, 'relative') } },
  ]
  if (target.keys.length > 1) return [...copy, remove(target.keys)]
  const create: MenuActionLike[] = [
    { id: 'new-file', label: t('menu.newFile'), run: () => { controller.beginCreate(target.dir, 'file') } },
    { id: 'new-folder', label: t('menu.newFolder'), run: () => { controller.beginCreate(target.dir, 'directory') } },
  ]
  const key = target.key
  if (key === null) return create
  return [
    ...create,
    { id: 'rename', label: t('menu.rename'), separatorBefore: true, run: () => { controller.beginRename(key) } },
    { id: 'delete', label: t('menu.delete'), danger: true, run: () => { void controller.requestDelete([key]) } },
    { id: 'copy-path', label: t('menu.copyPath'), separatorBefore: true, run: () => { void controller.copyPaths([key], 'absolute') } },
    { id: 'copy-relative', label: t('menu.copyRelative'), run: () => { void controller.copyPaths([key], 'relative') } },
    { id: 'reveal', label: t('menu.reveal'), run: () => { void controller.reveal(key) } },
  ]
}
