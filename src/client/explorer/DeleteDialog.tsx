import type { ReactNode } from 'react'
import { FS_DELETE_TO_TRASH } from '../../shared/protocol.ts'
import type { Translate } from '../types.ts'
import type { DeleteRequest } from './controller.ts'
import { baseName } from './tree-paths.ts'

export interface DeleteDialogProps {
  readonly request: DeleteRequest
  readonly busy: boolean
  readonly t: Translate
  readonly onConfirm: () => void
  readonly onCancel: () => void
}

/** 删除前确认；有未保存修改的文件点名提醒。 */
export function DeleteDialog({ request, busy, t, onConfirm, onCancel }: DeleteDialogProps): ReactNode {
  const { keys, dirty } = request
  const prompt = keys.length === 1 ? t('delete.one', { name: baseName(keys[0] ?? '') }) : t('delete.many', { n: keys.length })
  return (
    <div className="cui-dialog-backdrop" onPointerDown={(event) => { if (event.target === event.currentTarget) onCancel() }}>
      <div className="cui-close-dialog cui-delete-dialog" role="alertdialog" aria-modal="true" aria-label={prompt}
        onKeyDown={(event) => { if (event.key === 'Escape') onCancel() }}>
        <div className="cui-dialog-text">{prompt}</div>
        <div className="cui-dialog-hint">{t(FS_DELETE_TO_TRASH ? 'delete.toTrash' : 'delete.permanent')}</div>
        {dirty.length === 0 ? null : <div className="cui-dialog-error">{t('delete.dirty', { name: dirty.join('、') })}</div>}
        <div className="cui-dialog-actions">
          <button type="button" className="dce-action cui-delete-confirm" disabled={busy} onClick={onConfirm}>
            {t(busy ? 'delete.deleting' : 'delete.confirm')}
          </button>
          <button type="button" className="dce-action cui-delete-cancel" disabled={busy} autoFocus onClick={onCancel}>
            {t('close.cancel')}
          </button>
        </div>
      </div>
    </div>
  )
}
