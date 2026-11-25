import type * as Monaco from 'monaco-editor'
import type { MonacoApi } from '../editor/runtime.ts'
import type { Block } from './line-diff.ts'

export interface BlockViewOptions {
  readonly acceptLabel: string
  readonly rejectLabel: string
  readonly onAccept: (index: number) => void
  readonly onReject: (index: number) => void
}

function sameBlocks(a: readonly Block[], b: readonly Block[]): boolean {
  return a.length === b.length && a.every((block, index) => {
    const other = b[index]
    return other !== undefined && block.start === other.start && block.count === other.count
      && block.baseLines.length === other.baseLines.length && block.baseLines.every((line, i) => line === other.baseLines[i])
  })
}

/** 按钮锚在块的第一行之上；只删行的块锚在缝后那一行之上，缝在文末时锚在末行之下。 */
export function anchorOf(block: Block, lineCount: number): { readonly lineNumber: number; readonly above: boolean } {
  if (block.count > 0 || block.start < lineCount) return { lineNumber: Math.min(block.start + 1, lineCount), above: true }
  return { lineNumber: lineCount, above: false }
}

/**
 * 在 Monaco 里画改动块：新增行绿底（装饰），删除行以红色只读行插在原位置（view zone），
 * 每块旁一组「接受 / 拒绝」（content widget；view zone 不接收点击）。
 */
export class BlockView {
  readonly #editor: Monaco.editor.IStandaloneCodeEditor
  readonly #api: MonacoApi
  readonly #options: BlockViewOptions
  readonly #decorations: Monaco.editor.IEditorDecorationsCollection
  #zones: string[] = []
  #widgets: Monaco.editor.IContentWidget[] = []
  #shown: readonly Block[] = []

  constructor(editor: Monaco.editor.IStandaloneCodeEditor, api: MonacoApi, options: BlockViewOptions) {
    this.#editor = editor
    this.#api = api
    this.#options = options
    this.#decorations = editor.createDecorationsCollection()
  }

  /** 块没变就不重画；`force` 用于宽度、换行、字体变化后重新量删除行的高度。 */
  show(blocks: readonly Block[], force = false): void {
    if (!force && sameBlocks(blocks, this.#shown)) return
    this.clear()
    const model = this.#editor.getModel()
    if (model === null || blocks.length === 0) return
    this.#shown = blocks
    const api = this.#api
    this.#decorations.set(blocks.filter(block => block.count > 0).map(block => ({
      range: new api.Range(block.start + 1, 1, block.start + block.count, 1),
      options: {
        isWholeLine: true,
        className: 'cui-review-added',
        marginClassName: 'cui-review-added',
        overviewRuler: { color: 'rgba(77, 107, 83, 0.7)', position: api.editor.OverviewRulerLane.Left },
      },
    })))
    this.#editor.changeViewZones((accessor) => {
      for (const block of blocks) {
        if (block.baseLines.length === 0) continue
        const domNode = this.#deletedLines(block.baseLines)
        const marginDomNode = document.createElement('div')
        marginDomNode.className = 'cui-review-deleted'
        this.#zones.push(accessor.addZone({ afterLineNumber: block.start, heightInPx: this.#measure(domNode), domNode, marginDomNode }))
      }
    })
    const lineCount = model.getLineCount()
    blocks.forEach((block, index) => { this.#addWidget(block, index, lineCount) })
  }

  clear(): void {
    this.#decorations.clear()
    if (this.#zones.length > 0) {
      const zones = this.#zones
      this.#editor.changeViewZones((accessor) => { for (const id of zones) accessor.removeZone(id) })
    }
    for (const widget of this.#widgets) this.#editor.removeContentWidget(widget)
    this.#zones = []
    this.#widgets = []
    this.#shown = []
  }

  get blocks(): readonly Block[] {
    return this.#shown
  }

  #deletedLines(lines: readonly string[]): HTMLDivElement {
    const { EditorOption } = this.#api.editor
    const font = this.#editor.getOption(EditorOption.fontInfo)
    const node = document.createElement('div')
    node.className = 'cui-review-deleted'
    node.style.fontFamily = font.fontFamily
    node.style.fontSize = `${String(font.fontSize)}px`
    node.style.lineHeight = `${String(font.lineHeight)}px`
    node.style.letterSpacing = `${String(font.letterSpacing)}px`
    node.dataset.wrap = this.#editor.getOption(EditorOption.wordWrap) === 'off' ? 'off' : 'on'
    for (const line of lines) {
      const row = document.createElement('div')
      row.textContent = line === '' ? '\u00a0' : line
      node.append(row)
    }
    return node
  }

  /** 换行时一行删除行可能占几行高：按编辑器正文宽度离屏量一次。 */
  #measure(node: HTMLDivElement): number {
    const { EditorOption } = this.#api.editor
    const lineHeight = this.#editor.getOption(EditorOption.lineHeight)
    const rows = node.childElementCount
    if (node.dataset.wrap === 'off') return rows * lineHeight
    const host = this.#editor.getContainerDomNode()
    node.style.position = 'absolute'
    node.style.visibility = 'hidden'
    node.style.width = `${String(this.#editor.getLayoutInfo().contentWidth)}px`
    host.append(node)
    const height = node.offsetHeight
    node.remove()
    node.style.position = ''
    node.style.visibility = ''
    node.style.width = ''
    return Math.max(rows * lineHeight, Math.round(height / lineHeight) * lineHeight)
  }

  #addWidget(block: Block, index: number, lineCount: number): void {
    const node = document.createElement('div')
    node.className = 'cui-review-actions'
    const layout = this.#editor.getLayoutInfo()
    node.style.width = `${String(layout.contentWidth - layout.verticalScrollbarWidth)}px`
    const group = document.createElement('span')
    group.className = 'cui-review-buttons'
    const button = (label: string, kind: string, run: (index: number) => void): HTMLButtonElement => {
      const element = document.createElement('button')
      element.type = 'button'
      element.className = 'cui-review-button'
      element.dataset.kind = kind
      element.textContent = label
      element.addEventListener('mousedown', (event) => { event.preventDefault(); event.stopPropagation() })
      element.addEventListener('click', (event) => { event.preventDefault(); run(index) })
      return element
    }
    group.append(
      button(this.#options.acceptLabel, 'accept', this.#options.onAccept),
      button(this.#options.rejectLabel, 'reject', this.#options.onReject),
    )
    node.append(group)
    const anchor = anchorOf(block, lineCount)
    const { ABOVE, BELOW } = this.#api.editor.ContentWidgetPositionPreference
    const widget: Monaco.editor.IContentWidget = {
      getId: () => `dsh-cursor-edit-ui.review.${String(index)}`,
      getDomNode: () => node,
      getPosition: () => ({ position: { lineNumber: anchor.lineNumber, column: 1 }, preference: anchor.above ? [ABOVE, BELOW] : [BELOW] }),
    }
    this.#editor.addContentWidget(widget)
    this.#widgets.push(widget)
  }
}
