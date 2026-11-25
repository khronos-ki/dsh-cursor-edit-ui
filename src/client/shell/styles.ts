const STYLE_OWNER = 'dsh-cursor-edit-ui/shell'

// dsh 壳层帧内联 `grid-template-columns: ${左栏}px minmax(0|400px, 1fr) minmax(0px, ${右栏}px)`，
// 只有它含 "1fr) minmax(0px"（dockkit 分栏是 `minmax(0, Nfr)`）。左栏宽沿用 dsh 写在同一元素上的变量（Windows 才有）。
// --cui-width 给对话区留足 400px，工作台挂在帧内的 overlayLayer 下，继承得到。
export const SHELL_STYLES = `
html[data-creator-ui="on"] [data-sidebar-right-panel] { display: none !important; }
html[data-creator-ui="on"] [data-slot=root] [style*="grid-template-columns"][style*="1fr) minmax(0px"] {
  --cui-width: min(var(--creator-ui-width), calc(100vw - var(--dsh-windows-sidebar-width, 280px) - 400px));
  grid-template-columns: var(--dsh-windows-sidebar-width, 280px) minmax(400px, 1fr) var(--cui-width) !important;
}
.cui-modebar {
  position: fixed;
  z-index: 10005;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-3);
  box-shadow: 0 4px 16px var(--dsw-alias-bg-mask-1);
  user-select: none;
  -webkit-app-region: no-drag;
}
.cui-modebar-grip { width: 10px; height: 18px; cursor: grab; opacity: 0.5; }
.cui-mode {
  border: none;
  border-radius: 999px;
  padding: 3px 12px;
  font: inherit;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
  background: transparent;
  cursor: pointer;
}
.cui-mode[data-active="true"] { color: var(--dsw-alias-bg-base); background: var(--dsw-alias-label-primary); }
.cui-workbench {
  position: fixed;
  top: env(titlebar-area-height, 0px);
  right: 0;
  bottom: 0;
  z-index: 9000;
  width: var(--cui-width, var(--creator-ui-width));
  display: grid;
  grid-template-columns: minmax(0, var(--cui-left)) 6px minmax(0, var(--cui-right));
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-family: var(--dsw-font-family);
  font-size: 13px;
}
.cui-workbench[data-notice="true"] { grid-template-rows: auto minmax(0, 1fr); }
.cui-coexist {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px 6px 12px;
  font-size: 12px;
  color: var(--dsw-alias-state-warn-primary);
  background: var(--dsw-alias-bg-layer-2);
}
.cui-coexist-text { flex: 1 1 auto; min-width: 0; overflow-wrap: anywhere; }
.cui-coexist-close {
  flex: 0 0 auto;
  width: 20px;
  height: 20px;
  border: none;
  border-radius: 4px;
  padding: 0;
  font: inherit;
  font-size: 14px;
  line-height: 1;
  color: var(--dsw-alias-label-secondary);
  background: transparent;
  cursor: pointer;
}
.cui-coexist-close:hover { background: var(--dsw-alias-bg-mask-1); }
.cui-grip { position: absolute; left: 0; top: 0; bottom: 0; width: 6px; cursor: col-resize; z-index: 1; }
.cui-grip:hover, .cui-divider:hover { background: var(--dsw-alias-bg-mask-1); }
.cui-divider { cursor: col-resize; background: var(--dsw-alias-bg-layer-1); }
.cui-pane { min-width: 0; min-height: 0; display: flex; flex-direction: column; overflow: hidden; }
.cui-explorer { background: var(--dsw-alias-bg-layer-1); }
.cui-tabs { display: flex; gap: 2px; padding: 4px 6px 0; background: var(--dsw-alias-bg-layer-1); overflow-x: auto; }
.cui-tab {
  display: flex;
  align-items: center;
  gap: 6px;
  max-width: 200px;
  padding: 4px 8px;
  border: none;
  border-radius: 6px 6px 0 0;
  font: inherit;
  color: var(--dsw-alias-label-secondary);
  background: transparent;
  cursor: pointer;
}
.cui-tab[data-active="true"] { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base); }
.cui-tab-title { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.cui-tab-close { border: none; background: transparent; color: inherit; cursor: pointer; padding: 0 2px; width: 16px; }
.cui-tab-close[data-dirty="false"] .cui-tab-dot,
.cui-tab-close[data-dirty="true"] .cui-tab-x,
.cui-tab-close[data-dirty="true"]:hover .cui-tab-dot { display: none; }
.cui-tab-close[data-dirty="true"]:hover .cui-tab-x { display: inline; }
.cui-editor { position: relative; }
.cui-editor-stage { position: relative; flex: 1 1 auto; min-height: 0; }
.cui-editor-host { position: absolute; inset: 0; }
.cui-md-bar { display: flex; align-items: center; gap: 8px; padding: 4px 8px; font-size: 12px; background: var(--dsw-alias-bg-base); }
.cui-md-toggle { display: flex; gap: 2px; padding: 2px; border-radius: 6px; background: var(--dsw-alias-bg-layer-1); }
.cui-md-mode {
  border: none;
  border-radius: 4px;
  padding: 1px 10px;
  font: inherit;
  color: var(--dsw-alias-label-secondary);
  background: transparent;
  cursor: pointer;
}
.cui-md-mode[data-active="true"] { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-3); }
.cui-md-stale { flex: 1 1 auto; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; color: var(--dsw-alias-state-warn-primary); }
.cui-md-save:disabled { cursor: default; opacity: 0.6; }
.cui-md-preview { position: absolute; inset: 0; overflow: auto; outline: none; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base); }
.cui-md-loading { padding: 12px 16px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.cui-md-doc { max-width: 46em; margin: 0 auto; padding: 24px 32px 48px; font-size: 15px; line-height: 1.8; overflow-wrap: anywhere; }
.cui-md-frontmatter {
  margin: 0 0 24px;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-bg-layer-1);
}
.cui-md-fm-row { display: flex; gap: 12px; }
.cui-md-fm-key { flex: 0 0 auto; min-width: 6em; }
.cui-md-fm-value { margin: 0; color: var(--dsw-alias-label-primary); white-space: pre-wrap; }
.cui-md-fm-raw, .cui-md-body code, .cui-md-body pre { font-family: ui-monospace, Consolas, monospace; }
.cui-md-fm-raw { white-space: pre-wrap; }
.cui-md-body > :first-child { margin-top: 0; }
.cui-md-body h1, .cui-md-body h2, .cui-md-body h3, .cui-md-body h4, .cui-md-body h5, .cui-md-body h6 { margin: 1.4em 0 0.6em; line-height: 1.35; font-weight: 600; }
.cui-md-body h1 { font-size: 1.8em; }
.cui-md-body h2 { font-size: 1.45em; }
.cui-md-body h3 { font-size: 1.2em; }
.cui-md-body h4, .cui-md-body h5, .cui-md-body h6 { font-size: 1em; }
.cui-md-body p, .cui-md-body ul, .cui-md-body ol, .cui-md-body blockquote, .cui-md-body pre, .cui-md-body table { margin: 0 0 1em; }
.cui-md-body ul, .cui-md-body ol { padding-left: 1.6em; }
.cui-md-body li + li { margin-top: 0.25em; }
.cui-md-body blockquote { padding: 0 1em; border-left: 3px solid var(--dsw-alias-border-l2); color: var(--dsw-alias-label-secondary); }
.cui-md-body code { padding: 0.1em 0.3em; border-radius: 4px; font-size: 0.9em; background: var(--dsw-alias-bg-layer-1); }
.cui-md-body pre { padding: 10px 12px; border-radius: 6px; overflow-x: auto; font-size: 13px; line-height: 1.5; background: var(--dsw-alias-bg-layer-1); }
.cui-md-body pre code { padding: 0; font-size: inherit; background: transparent; }
.cui-md-body hr { height: 1px; margin: 1.5em 0; border: none; background: var(--dsw-alias-border-l2); }
.cui-md-body table { border-collapse: collapse; }
.cui-md-body th, .cui-md-body td { padding: 4px 10px; border: 1px solid var(--dsw-alias-border-l2); }
.cui-md-link { color: inherit; text-decoration: underline; text-underline-offset: 2px; cursor: pointer; }
.cui-md-link-inert { text-decoration: underline dotted; text-underline-offset: 2px; }
.cui-md-img { max-width: 100%; height: auto; }
.cui-md-img[data-failed="true"], .cui-md-img-blocked { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.cui-dialog-backdrop {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 64px;
  background: var(--dsw-alias-bg-mask-1);
}
.cui-close-dialog {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: min(360px, calc(100% - 32px));
  padding: 14px 16px;
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-3);
  box-shadow: 0 4px 16px var(--dsw-alias-bg-mask-1);
}
.cui-dialog-text { color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.cui-dialog-error { font-size: 12px; color: var(--dsw-alias-state-error-primary); }
.cui-dialog-actions { display: flex; justify-content: flex-end; gap: 6px; }
.cui-dialog-actions .dce-action { background: var(--dsw-alias-bg-layer-1); }
.cui-dialog-actions .dce-action:hover:not(:disabled) { background: var(--dsw-alias-bg-mask-1); }
.cui-dialog-actions .dce-action:disabled { cursor: default; opacity: 0.6; }
.cui-notice { padding: 6px 12px; font-size: 12px; color: var(--dsw-alias-state-error-primary); background: var(--dsw-alias-bg-layer-2); }
.cui-explorer-bar { display: flex; justify-content: flex-end; padding: 4px 6px 0; }
.cui-explorer-toggle {
  border: none;
  border-radius: var(--dsw-radius-md, 6px);
  padding: 2px 8px;
  font: inherit;
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
  background: transparent;
  cursor: pointer;
}
.cui-explorer-toggle:hover { background: var(--dsw-alias-interactive-bg-hover); }
.cui-explorer-toggle[data-active="true"] { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-active); }
.cui-tree { flex: 1 1 auto; overflow: hidden auto; padding: 4px 6px; user-select: none; outline: none; }
.cui-tree[data-drop="true"] { background: var(--dsw-alias-interactive-bg-hover); }
.cui-row {
  display: flex;
  align-items: center;
  gap: 6px;
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  padding: 5px 10px;
  border: none;
  border-radius: var(--dsw-radius-md, 6px);
  font: inherit;
  text-align: left;
  color: var(--dsw-alias-label-primary);
  background: transparent;
  cursor: pointer;
  white-space: nowrap;
}
.cui-row:hover { background: var(--dsw-alias-interactive-bg-hover); }
.cui-row[data-current="true"] { background: var(--dsw-alias-interactive-bg-active); }
.cui-row[data-selected="true"], .cui-row[data-drop="true"] { background: var(--dsw-alias-bg-document-selection); }
.cui-row[data-hidden="true"] { color: var(--dsw-alias-label-secondary); }
.cui-row-name { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.cui-row-dot { flex: 0 0 auto; font-size: 10px; color: var(--dsw-alias-label-secondary); }
.cui-icon { flex: 0 0 auto; }
.cui-icon-folder { color: var(--dsw-alias-label-tertiary); }
.cui-row-edit { cursor: default; }
.cui-row-edit:hover { background: transparent; }
.cui-row-input {
  flex: 1 1 0;
  width: 0;
  min-width: 0;
  padding: 0 4px;
  border: none;
  border-radius: 4px;
  font: inherit;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-base);
  outline: 1px solid var(--dsw-alias-border-l2);
}
.cui-row-hint { padding: 3px 10px; font-size: 12px; color: var(--dsw-alias-label-tertiary); }
.cui-explorer-notice { overflow-wrap: anywhere; }
.cui-dialog-hint { font-size: 12px; color: var(--dsw-alias-label-secondary); }
`

/** 静态样式：写一次，不随 dsh 变化重算。热重载时按归属标记替换。 */
export function installShellStyles(): () => void {
  document.querySelector(`style[data-plugin-css="${STYLE_OWNER}"]`)?.remove()
  const style = document.createElement('style')
  style.dataset.pluginCss = STYLE_OWNER
  style.textContent = SHELL_STYLES
  document.head.appendChild(style)
  return () => { style.remove() }
}
