import type * as Monaco from 'monaco-editor'
import type { MonacoApi } from '../editor/runtime.ts'

const WIDGET_ID = 'dsh-cursor-edit-ui.addToChat'

export interface QuoteWidgetOptions {
  readonly label: string
  readonly shortcut: string
  /** 当前选区可引用（非空白）。 */
  readonly quotable: () => boolean
  readonly run: () => void
}

/** 浮钮锚在选区末尾；整行选中时末尾落在下一行行首，改锚到上一行行尾。 */
function anchorOf(editor: Monaco.editor.ICodeEditor, selection: Monaco.Selection): Monaco.IPosition {
  const model = editor.getModel()
  if (model !== null && selection.endColumn === 1 && selection.endLineNumber > selection.startLineNumber) {
    const lineNumber = selection.endLineNumber - 1
    return { lineNumber, column: model.getLineMaxColumn(lineNumber) }
  }
  return { lineNumber: selection.endLineNumber, column: selection.endColumn }
}

/**
 * 选区浮钮「Add to Chat  Ctrl+L」与同名动作。快捷键走 `addAction`，只在本编辑器生效；
 * 没有可引用的选区时浮钮不出、Ctrl+L 什么都不做（也不落回 Monaco 自带的扩选整行）。
 */
export function installQuoteWidget(editor: Monaco.editor.IStandaloneCodeEditor, api: MonacoApi, options: QuoteWidgetOptions): () => void {
  const node = document.createElement('div')
  node.className = 'cui-quote-widget'
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'cui-quote-button'
  const label = document.createElement('span')
  label.className = 'cui-quote-label'
  label.textContent = options.label
  const key = document.createElement('span')
  key.className = 'cui-quote-key'
  key.textContent = options.shortcut
  button.append(label, key)
  node.append(button)
  // 按下时不让编辑器失焦、不改选区。
  button.addEventListener('mousedown', (event) => { event.preventDefault(); event.stopPropagation() })
  button.addEventListener('click', (event) => {
    event.preventDefault()
    if (options.quotable()) options.run()
  })

  let position: Monaco.IPosition | null = null
  let shown = false
  const { ABOVE, BELOW } = api.editor.ContentWidgetPositionPreference
  const widget: Monaco.editor.IContentWidget = {
    getId: () => WIDGET_ID,
    getDomNode: () => node,
    getPosition: () => position === null ? null : { position, preference: [ABOVE, BELOW] },
  }

  const sync = (): void => {
    const selection = editor.getSelection()
    if (selection === null || selection.isEmpty() || !options.quotable()) {
      position = null
      if (shown) editor.removeContentWidget(widget)
      shown = false
      return
    }
    position = anchorOf(editor, selection)
    if (shown) editor.layoutContentWidget(widget)
    else editor.addContentWidget(widget)
    shown = true
  }

  const disposables: Monaco.IDisposable[] = [
    editor.onDidChangeCursorSelection(sync),
    editor.onDidChangeModel(sync),
    editor.addAction({
      id: WIDGET_ID,
      label: options.label,
      keybindings: [api.KeyMod.CtrlCmd | api.KeyCode.KeyL],
      run: () => { if (options.quotable()) options.run() },
    }),
  ]
  sync()
  return () => {
    for (const disposable of disposables) disposable.dispose()
    if (shown) editor.removeContentWidget(widget)
    shown = false
  }
}
