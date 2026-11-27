import type { PathsDragItem } from '../explorer/paths-drag.ts'
import { formatFileMention } from './file-mention.ts'
import { insertReferenceFocused, type ChatInput, type InputActionsLike, type ReferenceInsert } from './insert.ts'

/** dsh `dsh-client-ui-reference` 注册的输入触发源名。 */
export const FILE_REF_SOURCE = 'reference'

function baseName(path: string): string {
  return path.replaceAll('\\', '/').split('/').filter(part => part !== '').pop() ?? path
}

export function fileReferenceInsert(item: PathsDragItem): ReferenceInsert | undefined {
  const mention = formatFileMention(item.path, item.type)
  if (mention === undefined) return undefined
  const name = baseName(item.path)
  const directory = item.type === 'directory'
  return {
    source: FILE_REF_SOURCE,
    ref: mention,
    label: directory ? `${name}/` : name,
    appearance: directory ? 'folder' : 'file',
    clipboardText: mention,
  }
}

export interface AddFileRefsDeps {
  readonly input: ChatInput | undefined
  readonly actions: InputActionsLike | undefined
}

export type AddFileRefsOutcome = 'reference' | 'busy' | 'unavailable'

/**
 * 在光标处插入 dsh 原生 `@路径` 标签。不走选段引用，也不走附件。
 * 插不了的路径跳过；输入框拒绝则停。先聚焦再插，光标落在标签后面。
 */
export function addFileRefsToChat(items: readonly PathsDragItem[], deps: AddFileRefsDeps): AddFileRefsOutcome {
  const { input, actions } = deps
  if (input === undefined) return 'unavailable'
  let inserted = 0
  for (const item of items) {
    const insert = fileReferenceInsert(item)
    if (insert === undefined) continue
    if (!insertReferenceFocused(input, actions, insert, inserted > 0)) {
      if (inserted === 0) return 'busy'
      return 'reference'
    }
    inserted += 1
  }
  if (inserted === 0) return 'unavailable'
  return 'reference'
}
