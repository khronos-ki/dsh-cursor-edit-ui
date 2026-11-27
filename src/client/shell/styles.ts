const STYLE_OWNER = 'dsh-cursor-edit-ui/shell'

// dsh 壳层帧内联 `grid-template-columns: ${左栏}px minmax(0|400px, 1fr) minmax(0px, ${右栏}px)`，
// 只有它含 "1fr) minmax(0px"（dockkit 分栏是 `minmax(0, Nfr)`）。左栏宽沿用 dsh 写在同一元素上的变量（Windows 才有）。
// 不关原右栏：overlay 右缘锚在 `[data-rightbar-col]` 左缘，工作台贴 overlay 右侧。对话区 padding-right 让出同一宽度。
// 工作台左缘、文件树左缘画 dsh 同款 0.5px 线；原右栏开着时右缘也画，收起时去掉避免贴窗口边。
export const SHELL_STYLES = `
html[data-creator-ui="on"] [data-slot=root] [style*="grid-template-columns"][style*="1fr) minmax(0px"] {
  --cui-width: min(var(--creator-ui-width), calc(100vw - var(--dsh-windows-sidebar-width, 280px) - 400px));
}
html[data-creator-ui="on"] [data-slot=root] [style*="grid-template-columns"][style*="1fr) minmax(0px"]:not([data-rightbar-collapsed]) {
  --cui-width: min(var(--creator-ui-width), calc(100vw - var(--dsh-windows-sidebar-width, 280px) - 400px - 300px));
}
html[data-creator-ui="on"] [data-rightbar-col] { anchor-name: --dsh-rightbar; }
html[data-creator-ui="on"] [data-shell-overlay] {
  position-anchor: --dsh-rightbar;
  inset: 0 auto 0 0;
  right: anchor(left);
}
html[data-creator-ui="on"] [data-slot=root] [style*="grid-template-columns"][style*="1fr) minmax(0px"] > :has(+ [data-rightbar-col]) { padding-right: var(--cui-width, var(--creator-ui-width)); box-sizing: border-box; }
html[data-creator-ui="on"] .cui-workbench { border-left: 0.5px solid var(--dsw-alias-border-l3); border-right: 0.5px solid var(--dsw-alias-border-l3); }
html[data-creator-ui="on"] [data-rightbar-collapsed] .cui-workbench { border-right: none; }
.cui-header-toggle-mount { display: contents; }
/* 角落席 margin-right:-16px 是给「最右一颗」伸进 header padding 用的；我们跟在它后面，要取消那笔负边距，改由自己承接。 */
[data-conversation-header-corner]:has(+ .cui-header-toggle) { margin-right: 0; }
.cui-header-toggle {
  flex: none;
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  margin: 0 -16px 0 8px;
  border: none;
  border-radius: var(--dsw-radius-sm, 6px);
  padding: 0;
  color: var(--dsw-alias-label-secondary);
  background: transparent;
  cursor: pointer;
  -webkit-app-region: no-drag;
}
.cui-header-toggle-icon { width: 15px; height: 15px; }
.cui-header-toggle:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
/* 工作台打开后角落那颗会藏，改钉在工作台左缘。会话头 padding-top 10px、标题行 30px；原生钮让出 8px，开关右边再留 8px，不贴工作台边。 */
html[data-creator-ui="on"] .cui-header-toggle:not(.cui-header-toggle-float) { display: none; }
html[data-creator-ui="on"] [data-conversation-header-corner] { margin-right: 8px; }
.cui-panel-toggle {
  position: absolute;
  z-index: 2;
  left: 0;
  top: 10px;
  height: 30px;
  display: flex;
  align-items: center;
  transform: translateX(-100%);
  pointer-events: auto;
  -webkit-app-region: no-drag;
}
.cui-panel-toggle .cui-header-toggle { margin: 0 8px 0 0; }
.cui-workbench {
  position: absolute;
  top: env(titlebar-area-height, 0px);
  right: 0;
  bottom: 0;
  z-index: 9000;
  width: var(--cui-width, var(--creator-ui-width));
  display: grid;
  grid-template-columns: minmax(0, var(--cui-left)) minmax(0, var(--cui-right));
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-family: var(--dsw-font-family);
  font-size: 13px;
  --cui-chrome: 51px;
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
.cui-divider { position: absolute; left: calc(var(--cui-split, 73.7%) - 3px); top: 0; bottom: 0; width: 6px; cursor: col-resize; z-index: 1; background: transparent; }
.cui-pane { min-width: 0; min-height: 0; display: flex; flex-direction: column; overflow: hidden; }
.cui-explorer { background: var(--dsw-alias-bg-layer-1); border-left: 0.5px solid var(--dsw-alias-border-l3); }
.cui-chrome, .cui-explorer-head {
  box-sizing: border-box;
  flex: none;
  display: flex;
  align-items: center;
  height: var(--cui-chrome);
  min-width: 0;
  background: var(--dsw-alias-bg-base);
  border-bottom: 0.5px solid var(--dsw-alias-border-l3);
}
.cui-explorer-head {
  gap: 6px;
  padding: 0 10px 0 16px;
}
.cui-explorer-title {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 13px;
  color: var(--dsw-alias-label-primary);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.cui-explorer-refresh {
  flex: none;
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  margin-left: auto;
  padding: 0;
  border: none;
  border-radius: var(--dsw-radius-sm, 6px);
  color: var(--dsw-alias-label-secondary);
  background: transparent;
  cursor: pointer;
  opacity: 0;
  pointer-events: none;
}
.cui-explorer-head:hover .cui-explorer-refresh,
.cui-explorer-head:focus-within .cui-explorer-refresh {
  opacity: 1;
  pointer-events: auto;
}
.cui-explorer-refresh:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
.cui-tabs {
  display: flex;
  align-items: stretch;
  flex: 1 1 auto;
  gap: 2px;
  min-width: 0;
  height: 100%;
  padding: 0 6px;
  overflow: auto hidden;
  --dsh-scrollbar-width: 4px;
  --dsh-scrollbar-thumb: transparent;
  --dsh-scrollbar-thumb-hover: transparent;
}
.cui-tabs:hover {
  --dsh-scrollbar-thumb: var(--dsw-alias-scrollbar-bg-l2);
  --dsh-scrollbar-thumb-hover: var(--dsw-alias-scrollbar-hover-l2);
}
.cui-tabs::-webkit-scrollbar { height: 4px; }
.cui-tabs::-webkit-scrollbar-thumb { background-color: var(--dsh-scrollbar-thumb); border-radius: 999px; }
.cui-tabs:hover::-webkit-scrollbar-thumb { background-color: var(--dsw-alias-scrollbar-bg-l2); }
.cui-tabs::-webkit-scrollbar-thumb:hover { background-color: var(--dsw-alias-scrollbar-hover-l2); }
.cui-tab {
  position: relative;
  box-sizing: border-box;
  flex: none;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 100%;
  max-width: 200px;
  padding: 0 10px;
  border: none;
  font: inherit;
  color: var(--dsw-alias-label-tertiary);
  background: transparent;
  cursor: pointer;
}
.cui-tab:hover { color: var(--dsw-alias-label-secondary); }
.cui-tab[data-active="true"] {
  color: var(--dsw-alias-label-primary);
  background: transparent;
}
.cui-tab-title { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.cui-tab-close {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  padding: 0;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  opacity: 0;
  pointer-events: none;
}
.cui-tab[data-active="true"] .cui-tab-close,
.cui-tab:hover .cui-tab-close,
.cui-tab:focus-within .cui-tab-close {
  opacity: 1;
  pointer-events: auto;
}
.cui-tab-close:hover {
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-hover);
}
.cui-editor { position: relative; }
.cui-editor-stage { position: relative; flex: 1 1 auto; min-height: 0; background: var(--dsw-alias-bg-base); }
.cui-editor-host { position: absolute; inset: 0; background: var(--dsw-alias-bg-base); }
.cui-editor-host .monaco-editor,
.cui-editor-host .monaco-editor-background,
.cui-editor-host .monaco-editor .margin { background-color: var(--dsw-alias-bg-base); }
/* Monaco vs 主题当前行默认画 2px 灰框、几乎没有底。选择器比主题表多一层宿主，盖掉框线，改成 dsh 点选同款底色。 */
.cui-editor-host .monaco-editor .view-overlays .current-line,
.cui-editor-host .monaco-editor .margin-view-overlays .current-line {
  border: none;
  background-color: var(--dsw-alias-interactive-bg-hover);
}
.cui-editor-empty {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  padding-top: 28%;
  gap: 10px;
  font-size: 13px;
  color: var(--dsw-alias-label-secondary);
  pointer-events: none;
  text-align: center;
}
.cui-editor-empty-icon { width: 32px; height: 32px; flex: none; }
.cui-media-pane {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
}
.cui-media-pane video {
  max-width: 100%;
  max-height: 100%;
  background: #000;
}
.cui-media-pane audio { width: min(480px, 100%); }
.cui-md-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px;
  font-size: 12px;
  background: var(--dsw-alias-bg-base);
}
.cui-md-path {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--dsw-alias-label-secondary);
}
.cui-md-toggle { display: flex; flex: none; margin-left: auto; gap: 4px; }
.cui-review-bar + .cui-md-toggle { margin-left: 0; }
.cui-md-mode {
  border: none;
  border-radius: 4px;
  padding: 2px 8px;
  font: inherit;
  color: var(--dsw-alias-label-tertiary);
  background: transparent;
  cursor: pointer;
}
.cui-md-mode:hover { color: var(--dsw-alias-label-secondary); }
.cui-md-mode[data-active="true"] { color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-interactive-bg-hover); }
.cui-md-preview { position: absolute; inset: 0; overflow: auto; outline: none; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base); }
.cui-md-doc { max-width: 52em; margin: 0 auto; padding: 16px 20px 40px; font: var(--dsw-font-markdown-base, 14px/1.75 var(--dsw-font-family)); line-height: 1.75; overflow-wrap: anywhere; }
.cui-md-frontmatter {
  margin: 0 0 18px;
  padding: 10px 14px;
  border-radius: 8px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  font-size: 12px;
  line-height: 1.6;
  color: var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-markdown-placeholder, var(--dsw-alias-markdown-code-block));
}
.cui-md-fm-row { display: flex; gap: 12px; }
.cui-md-fm-key { flex: 0 0 auto; min-width: 6em; }
.cui-md-fm-value { margin: 0; color: var(--dsw-alias-label-primary); white-space: pre-wrap; }
.cui-md-fm-raw, .cui-md-body code, .cui-md-body pre { font-family: var(--ds-font-family-code, ui-monospace, "SFMono-Regular", Consolas, monospace); }
.cui-md-fm-raw { white-space: pre-wrap; }
.cui-md-body > :first-child { margin-top: 0; }
.cui-md-body h1, .cui-md-body h2, .cui-md-body h3, .cui-md-body h4, .cui-md-body h5, .cui-md-body h6 { margin: 1.25em 0 0.5em; line-height: 1.35; font-weight: 600; }
.cui-md-body h1 { font-size: 1.5em; padding-bottom: 0.25em; border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.cui-md-body h2 { font-size: 1.25em; padding-bottom: 0.2em; border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.cui-md-body h3 { font-size: 1.1em; }
.cui-md-body h4, .cui-md-body h5, .cui-md-body h6 { font-size: 1em; }
.cui-md-body p, .cui-md-body ul, .cui-md-body ol, .cui-md-body blockquote, .cui-md-body pre, .cui-md-body table { margin: 0 0 0.85em; }
.cui-md-body ul, .cui-md-body ol { padding-left: 1.5em; }
.cui-md-body li + li { margin-top: 0.25em; }
.cui-md-body li::marker { color: var(--dsw-alias-label-secondary); }
.cui-md-body blockquote { padding: 2px 14px; border-left: 3px solid var(--dsw-alias-markdown-citation, var(--dsw-alias-border-l3)); color: var(--dsw-alias-label-secondary); }
.cui-md-body :not(pre) > code { padding: 1px 5px; border-radius: 5px; border: 0.5px solid var(--dsw-alias-border-l2); font-size: 0.875em; background: var(--dsw-alias-markdown-tag, var(--dsw-alias-markdown-inline-code)); box-decoration-break: clone; }
.cui-md-body pre { padding: 12px 14px; border-radius: 8px; border: 0.5px solid var(--dsw-alias-border-l2); overflow-x: auto; white-space: pre-wrap; overflow-wrap: anywhere; font-size: 12.5px; line-height: 1.6; background: var(--dsw-alias-markdown-placeholder, var(--dsw-alias-markdown-code-block)); }
.cui-md-body pre code { padding: 0; border: none; font-size: inherit; background: transparent; white-space: inherit; }
.cui-md-body pre .mtk1 { color: var(--dsw-alias-label-primary); }
.cui-md-body hr { height: 0.5px; margin: 1.5em 0; border: none; background: var(--dsw-alias-border-l2); }
.cui-md-body table { border-collapse: collapse; font-size: 13px; }
.cui-md-body th, .cui-md-body td { padding: 6px 12px; border: 0.5px solid var(--dsw-alias-border-l2); }
.cui-md-body th { font-weight: 600; background: var(--dsw-alias-markdown-code-block); }
.cui-md-link { color: var(--dsw-alias-link); font-weight: 500; text-decoration: none; cursor: pointer; }
.cui-md-link:hover { text-decoration: underline; text-underline-offset: 3px; }
.cui-md-link-inert { color: var(--dsw-alias-link); text-decoration: none; }
.cui-md-img { max-width: 100%; height: auto; }
.cui-md-img[data-failed="true"], .cui-md-img-blocked { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.cui-notice { padding: 6px 12px; font-size: 12px; color: var(--dsw-alias-state-error-primary); background: var(--dsw-alias-bg-layer-2); }
.cui-tree { flex: 1 1 auto; min-height: 0; overflow: hidden auto; padding: 4px 6px 48px; user-select: none; outline: none; position: relative; }
.cui-tree[data-drop="true"] { background: var(--dsw-alias-interactive-bg-hover); }
.cui-row {
  display: flex;
  align-items: center;
  gap: 6px;
  box-sizing: border-box;
  width: 100%;
  height: 22px;
  min-width: 0;
  padding: 3px 8px;
  border: none;
  border-radius: var(--dsw-radius-md, 6px);
  font: inherit;
  line-height: 16px;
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
.cui-empty-actions {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding-top: 3px;
  padding-bottom: 3px;
  padding-right: 10px;
}
.cui-empty-actions-pane {
  position: absolute;
  left: 0;
  right: 0;
  top: 28%;
  align-items: center;
  padding: 0;
}
.cui-empty-action {
  margin: 0;
  padding: 0;
  border: none;
  background: transparent;
  font: inherit;
  font-size: 13px;
  color: var(--dsw-alias-label-primary);
  cursor: pointer;
  text-align: left;
}
.cui-empty-actions-pane .cui-empty-action { text-align: center; }
.cui-empty-action:hover { text-decoration: underline; }
.cui-explorer-notice { overflow-wrap: anywhere; }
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
