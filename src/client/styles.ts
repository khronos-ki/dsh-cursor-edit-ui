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
.cui-quote-widget { padding: 2px 0; }
.cui-quote-button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: none;
  border-radius: 6px;
  padding: 3px 8px;
  font-family: var(--dsw-font-family);
  font-size: 12px;
  line-height: 1.4;
  white-space: nowrap;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-3);
  box-shadow: 0 2px 8px var(--dsw-alias-bg-mask-1);
  cursor: pointer;
}
.cui-quote-button:hover { background: var(--dsw-alias-bg-layer-2); }
.cui-quote-key { color: var(--dsw-alias-label-secondary); }
.cui-quote-notice {
  position: absolute;
  top: 8px;
  left: 50%;
  z-index: 5;
  transform: translateX(-50%);
  max-width: calc(100% - 32px);
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 12px;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-3);
  box-shadow: 0 4px 16px var(--dsw-alias-bg-mask-1);
}
.cui-quote-chip {
  display: inline-block;
  margin: 0 2px;
  padding: 0 6px;
  border-radius: 4px;
  font-size: 0.92em;
  vertical-align: baseline;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-2);
}
.cui-quote-chip[data-interactive="true"] { cursor: pointer; }
.cui-quote-chip[data-interactive="true"]:hover { background: var(--dsw-alias-bg-mask-1); }
.cui-review-bar {
  display: flex;
  align-items: center;
  flex: none;
  margin-left: auto;
  gap: 6px;
  font-size: 12px;
  white-space: nowrap;
  color: var(--dsw-alias-label-secondary);
}
.cui-review-item { display: inline-flex; align-items: center; }
.cui-review-dot { padding-right: 6px; color: var(--dsw-alias-label-tertiary); }
.cui-review-link {
  border: none;
  padding: 0;
  font: inherit;
  color: var(--dsw-alias-label-secondary);
  background: transparent;
  cursor: pointer;
}
.cui-review-link:hover { color: var(--dsw-alias-label-primary); }
.cui-review-pill {
  border: none;
  border-radius: 4px;
  padding: 2px 8px;
  font: inherit;
  color: var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-bg-layer-3);
  cursor: pointer;
}
.cui-review-pill:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-mask-1); }
.cui-review-added { background: rgba(77, 107, 83, 0.14); }
.cui-review-deleted { color: #8c4f4b; background: rgba(140, 79, 75, 0.12); }
.cui-review-deleted[data-wrap="on"] { white-space: pre-wrap; overflow-wrap: anywhere; }
.cui-review-deleted[data-wrap="off"] { white-space: pre; overflow: hidden; }
.cui-review-actions { text-align: right; pointer-events: none; }
.cui-review-buttons { display: inline-flex; gap: 4px; padding: 1px 8px; pointer-events: auto; }
.cui-review-button {
  border: none;
  border-radius: 4px;
  padding: 0 8px;
  font-family: var(--dsw-font-family);
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-3);
  box-shadow: 0 1px 4px var(--dsw-alias-bg-mask-1);
  cursor: pointer;
}
.cui-review-button:hover { background: var(--dsw-alias-bg-layer-2); }
.cui-review-dock-wrap {
  box-sizing: border-box;
  width: 100%;
  padding: 0 calc(var(--dsh-composer-side-clearance, 16px) + var(--dsh-composer-dock-inset, 8px));
  margin: 0 auto calc(0px - var(--dsh-composer-stack-gap, 6px) - 2px);
  display: flex;
  justify-content: center;
  flex: 0 0 auto;
}
.cui-review-dock {
  box-sizing: border-box;
  width: 100%;
  max-width: calc(var(--dsh-composer-card-max-width, 100%) - 2 * var(--dsh-composer-dock-inset, 8px));
  border-radius: var(--dsw-radius-lg, 10px) var(--dsw-radius-lg, 10px) 0 0;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-bottom: none;
  background: var(--dsw-alias-bg-layer-1, var(--dsw-specific-menu));
  font-family: var(--dsw-font-family);
  font-size: 12px;
  color: var(--dsw-alias-label-primary);
  overflow: hidden;
}
.cui-review-dock-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 30px;
  padding: 3px 10px;
}
.cui-review-dock[data-expanded="true"] .cui-review-dock-head {
  border-bottom: 0.5px solid var(--dsw-alias-border-l3);
}
.cui-review-dock-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  border: none;
  padding: 2px 4px;
  border-radius: 4px;
  font: inherit;
  color: var(--dsw-alias-label-secondary);
  background: transparent;
  cursor: pointer;
}
.cui-review-dock-toggle:hover {
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-hover);
}
.cui-review-dock-chevron {
  width: 12px;
  text-align: center;
  color: var(--dsw-alias-label-tertiary);
}
.cui-review-dock-title {
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}
.cui-review-dock-stats {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;
  font-variant-numeric: tabular-nums;
}
.cui-review-stat-add { color: #4d6b53; }
.cui-review-stat-del { color: #8c4f4b; }
.cui-review-dock-bulk {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: none;
}
.cui-review-dock-list {
  max-height: 140px;
  overflow-y: auto;
  padding: 2px 4px;
}
.cui-review-dock-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 26px;
  padding: 1px 6px;
  border-radius: 6px;
}
.cui-review-dock-row:hover {
  background: var(--dsw-alias-interactive-bg-hover);
}
.cui-review-dock-file {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: 1 1 auto;
  min-width: 0;
  border: none;
  padding: 2px 0;
  font: inherit;
  color: var(--dsw-alias-label-primary);
  background: transparent;
  cursor: pointer;
  text-align: left;
}
.cui-review-dock-name {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.cui-review-dock-dir {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--dsw-alias-label-tertiary);
}
.cui-review-dock-row-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;
}
.cui-review-dock-btn {
  padding: 1px 6px;
}
/* 插件页简介含换行：dsh 详情 <p>、卡片 span、组件行 span 默认折叠空白，只改本插件。 */
[data-plugin-detail="dsh-cursor-edit-ui"] p,
[data-plugin-detail="dsh-cursor-edit-ui"] [data-plugin-row] span,
[data-plugin-package="dsh-cursor-edit-ui"] span[id],
[data-plugin-module="dsh-cursor-edit-ui"] span[id] {
  white-space: pre-line;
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
