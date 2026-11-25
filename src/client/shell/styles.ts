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
.cui-editor-host { flex: 1 1 auto; min-height: 0; }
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
.cui-tree { flex: 1 1 auto; overflow: auto; padding: 4px 0; }
.cui-row {
  display: flex;
  align-items: center;
  gap: 4px;
  width: 100%;
  padding: 2px 8px;
  border: none;
  font: inherit;
  text-align: left;
  color: var(--dsw-alias-label-primary);
  background: transparent;
  cursor: pointer;
  white-space: nowrap;
}
.cui-row:hover { background: var(--dsw-alias-bg-mask-1); }
.cui-row[data-selected="true"] { background: var(--dsw-alias-bg-document-selection); }
.cui-row-hint { padding: 2px 8px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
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
