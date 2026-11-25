import { useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import type { Translate } from '../types.ts'
import type { CloseGuard } from './close-guard.ts'

/** 盖在编辑器栏上的「保存 / 不保存 / 取消」；`title` 是待关标签的文件名。 */
export function CloseDialog(props: { readonly guard: CloseGuard; readonly t: Translate; readonly title: (key: string) => string | undefined }): ReactNode {
  const { guard, t } = props
  const dialog = useSyncExternalStore(guard.subscribe, guard.getSnapshot, guard.getSnapshot)
  const title = dialog === undefined ? undefined : props.title(dialog.key)
  if (dialog === undefined || title === undefined) return null
  return (
    <div className="cui-dialog-backdrop" onPointerDown={(event) => { if (event.target === event.currentTarget) guard.cancel() }}>
      <div className="cui-close-dialog" role="alertdialog" aria-modal="true" aria-label={t('close.prompt', { name: title })}
        onKeyDown={(event) => { if (event.key === 'Escape') guard.cancel() }}>
        <div className="cui-dialog-text">{t('close.prompt', { name: title })}</div>
        {dialog.message === undefined ? null : <div className="cui-dialog-error">{dialog.message}</div>}
        <div className="cui-dialog-actions">
          <button type="button" className="dce-action cui-dialog-save" disabled={dialog.busy} autoFocus
            onClick={() => { void guard.save() }}>
            {t(dialog.busy ? 'close.saving' : 'close.save')}
          </button>
          <button type="button" className="dce-action cui-dialog-discard" disabled={dialog.busy}
            onClick={() => { guard.discard() }}>
            {t('close.discard')}
          </button>
          <button type="button" className="dce-action cui-dialog-cancel" disabled={dialog.busy}
            onClick={() => { guard.cancel() }}>
            {t('close.cancel')}
          </button>
        </div>
      </div>
    </div>
  )
}
