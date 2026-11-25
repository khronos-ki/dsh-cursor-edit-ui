import type { Disposable } from './types.ts'

const STYLE_OWNER = 'dsh-cursor-edit-ui'

const STYLES = `
.dce-notice {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  font-size: 12px;
  background: var(--dsw-alias-bg-layer-2);
}
.dce-notice[data-tone="warn"] { color: var(--dsw-alias-state-warn-primary); }
.dce-notice[data-tone="error"] { color: var(--dsw-alias-state-error-primary); }
.dce-notice > span { flex: 1 1 auto; }
.dce-action {
  border: none;
  border-radius: 6px;
  padding: 2px 10px;
  font: inherit;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-3);
  cursor: pointer;
}
.dce-action:hover { background: var(--dsw-alias-bg-mask-1); }
.cui-settings { display: flex; flex-direction: column; gap: 10px; font-family: var(--dsw-font-family); color: var(--dsw-alias-label-primary); }
.cui-settings-title { margin: 0; font-size: 14px; font-weight: 600; }
.cui-settings-row { display: flex; align-items: flex-start; gap: 10px; cursor: pointer; }
.cui-settings-check { flex: 0 0 auto; margin: 3px 0 0; accent-color: var(--dsw-alias-label-primary); cursor: inherit; }
.cui-settings-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.cui-settings-label { font-size: 13px; }
.cui-settings-hint, .cui-settings-note { margin: 0; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.cui-settings-error { margin: 0; font-size: 12px; color: var(--dsw-alias-state-error-primary); }
.cui-settings-actions { display: flex; justify-content: flex-end; }
.cui-settings-save { padding: 4px 14px; }
.cui-settings-save:disabled { cursor: default; opacity: 0.6; }
.dce-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 13px;
  color: var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-bg-base);
}
`

/** 热重载时按归属标记替换旧样式，避免叠两份。 */
export function installStyles(): Disposable {
  document.querySelector(`style[data-plugin-css="${STYLE_OWNER}"]`)?.remove()
  const style = document.createElement('style')
  style.dataset.pluginCss = STYLE_OWNER
  style.textContent = STYLES
  document.head.appendChild(style)
  return () => { style.remove() }
}
