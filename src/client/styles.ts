import type { Disposable } from './types.ts'

const STYLE_OWNER = 'dsh-cursor-edit-ui'

const STYLES = `
.dce-root {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-family: var(--dsw-font-family);
}
.dce-host {
  flex: 1 1 auto;
  min-height: 0;
}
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
.dce-status {
  display: flex;
  gap: 12px;
  padding: 2px 12px;
  font-size: 11px;
  color: var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-bg-layer-1);
}
.dce-status > .dce-spacer { flex: 1 1 auto; }
.dce-status[data-dirty="true"] > [data-dce-dirty] { color: var(--dsw-alias-state-warn-primary); }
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
