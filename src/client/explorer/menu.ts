import type { Translate } from '../types.ts'
import type { ExplorerController, MenuTarget } from './controller.ts'

/** dsh 右键菜单（`ctx.contextMenus`）里用到的部分。 */
export interface MenuActionLike {
  readonly id: string
  readonly label: string
  readonly danger?: boolean
  readonly separatorBefore?: boolean
  readonly run?: () => void
}

export interface ContextMenusLike {
  register(contribution: {
    readonly id: string
    readonly target: string
    readonly order: number
    resolve(target: MenuTarget, signal: AbortSignal): readonly MenuActionLike[]
  }): () => void
  open(target: { readonly kind: string; readonly value: MenuTarget }, point: { readonly x: number; readonly y: number }): void
}

/** 本插件自己的目标类别：菜单里只有文件栏的几项，不混进 dsh 对 `file` 的通用操作。 */
export const MENU_KIND = 'dsh-cursor-edit-ui.explorer'

/** 多选时只有删除；单项：新建文件、新建文件夹、重命名、删除；空白处只有两个新建。 */
export function menuActions(controller: Pick<ExplorerController, 'sessionId' | 'beginCreate' | 'beginRename' | 'requestDelete'>,
  t: Translate, target: MenuTarget): MenuActionLike[] {
  if (target.sessionId !== controller.sessionId) return []
  const remove = (keys: readonly string[]): MenuActionLike => ({
    id: 'delete', label: t('menu.delete'), danger: true, run: () => { controller.requestDelete(keys) },
  })
  if (target.keys.length > 1) return [remove(target.keys)]
  const create: MenuActionLike[] = [
    { id: 'new-file', label: t('menu.newFile'), run: () => { controller.beginCreate(target.dir, 'file') } },
    { id: 'new-folder', label: t('menu.newFolder'), run: () => { controller.beginCreate(target.dir, 'directory') } },
  ]
  const key = target.key
  if (key === null) return create
  return [
    ...create,
    { id: 'rename', label: t('menu.rename'), separatorBefore: true, run: () => { controller.beginRename(key) } },
    remove([key]),
  ]
}
