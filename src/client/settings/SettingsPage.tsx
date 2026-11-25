import { useEffect, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { EDITOR_CONFIG_FIELDS } from '../../shared/editor-config.ts'
import type { Translate } from '../types.ts'
import type { SettingsDraft } from './settings-draft.ts'

/** `plugins.bundle.config` 插槽交给组件的属性：详情页要 `page`。 */
export interface BundleConfigProps {
  readonly view?: 'page' | 'summary'
}

export function createSettingsPage(draft: SettingsDraft, t: Translate): (props: BundleConfigProps) => ReactNode {
  return function CreatorSettingsPage(props: BundleConfigProps): ReactNode {
    const state = useSyncExternalStore(draft.subscribe, draft.getSnapshot, draft.getSnapshot)
    useEffect(() => () => { draft.discard() }, [])

    if (props.view === 'summary') return t('settings.summary')
    if (state.status !== 'ready') {
      return <p className="cui-settings-note">{t(state.status === 'loading' ? 'settings.loading' : 'settings.unavailable')}</p>
    }
    const locked = !state.writable || state.saving
    return (
      <form className="cui-settings" onSubmit={(event) => { event.preventDefault(); void draft.save() }}>
        <h3 className="cui-settings-title">{t('settings.title')}</h3>
        {EDITOR_CONFIG_FIELDS.map(field => (
          <label key={field} className="cui-settings-row" data-field={field}>
            <input type="checkbox" className="cui-settings-check" checked={state.draft[field]} disabled={locked}
              onChange={(event) => { draft.edit(field, event.currentTarget.checked) }} />
            <span className="cui-settings-text">
              <span className="cui-settings-label">{t(`settings.${field}`)}</span>
              <span className="cui-settings-hint">{t(`settings.${field}.hint`)}</span>
            </span>
          </label>
        ))}
        {state.writable ? null : <p className="cui-settings-note">{t('settings.readOnly')}</p>}
        {state.failed ? <p className="cui-settings-error" role="alert">{t('settings.saveFailed')}</p> : null}
        <div className="cui-settings-actions">
          <button type="submit" className="dce-action cui-settings-save" disabled={locked || !state.dirty}>
            {t(state.saving ? 'settings.saving' : 'settings.save')}
          </button>
        </div>
      </form>
    )
  }
}
