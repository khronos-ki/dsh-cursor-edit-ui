import { useEffect, useRef, useSyncExternalStore } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import type { ShellOverlayProps, Translate } from '../types.ts'
import type { CodeUiNotice } from './code-ui-notice.ts'
import { splitFromDrag, trackPointer, widthFromDrag } from './drag.ts'
import type { CurrentSession } from './current-session.ts'
import { applyHostLayout } from './host-dom.ts'
import { clampWidth, type LayoutStore } from './layout.ts'

export interface WorkbenchParts {
  readonly session: CurrentSession
  readonly editor: ReactNode
  /** `root` 是会话工作目录（绝对路径）。 */
  readonly explorer: (sessionId: string | undefined, root: string | undefined) => ReactNode
  readonly onSession: (sessionId: string | undefined) => void
  readonly codeUi: CodeUiNotice
}

export function createWorkbench(store: LayoutStore, t: Translate, parts: WorkbenchParts): (props: ShellOverlayProps) => ReactNode {
  return function CreatorWorkbench(props: ShellOverlayProps): ReactNode {
    const layout = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
    const sessionId = useSyncExternalStore(parts.session.subscribe, parts.session.getSnapshot, parts.session.getSnapshot)
    const codeUi = useSyncExternalStore(parts.codeUi.subscribe, parts.codeUi.getSnapshot, parts.codeUi.getSnapshot)
    const root = props.useSessions?.(snapshot => sessionId === undefined ? undefined : snapshot.byId[sessionId]?.cwd)
    const rootRef = useRef<HTMLDivElement | null>(null)
    const width = clampWidth(layout.width, window.innerWidth)

    useEffect(() => { parts.onSession(sessionId) }, [sessionId])

    // 只跟着我们自己的状态写一次 dsh DOM；卸载（停用插件）时还原。
    useEffect(() => applyHostLayout(document, layout.mode, width), [layout.mode, width])

    if (layout.mode !== 'creator') return null

    const startResize = (event: ReactPointerEvent<HTMLDivElement>): void => {
      const startX = event.clientX
      // 样式会再按左栏和对话区最小宽收窄，从实际显示宽度起算才跟手。
      const startWidth = rootRef.current?.getBoundingClientRect().width ?? width
      trackPointer(event, (x) => {
        store.setWidth(clampWidth(widthFromDrag(startWidth, startX, x), window.innerWidth), false)
      }, (x) => {
        store.setWidth(clampWidth(widthFromDrag(startWidth, startX, x), window.innerWidth))
      })
    }

    const startSplit = (event: ReactPointerEvent<HTMLDivElement>): void => {
      const box = rootRef.current?.getBoundingClientRect()
      if (box === undefined) return
      trackPointer(event, (x) => { store.setSplit(splitFromDrag(x - box.left, box.width), false) },
        (x) => { store.setSplit(splitFromDrag(x - box.left, box.width)) })
    }

    const style = { '--cui-left': `${String(layout.split)}fr`, '--cui-right': `${String(1 - layout.split)}fr` } as CSSProperties
    return (
      <div className="cui-workbench" ref={rootRef} style={style} data-notice={codeUi ? 'true' : 'false'}>
        <div className="cui-grip" title={t('creator.grip')} onPointerDown={startResize} />
        {!codeUi ? null : (
          <div className="cui-coexist" role="status">
            <span className="cui-coexist-text">{t('notice.codeUi')}</span>
            <button type="button" className="cui-coexist-close" aria-label={t('notice.dismiss')} title={t('notice.dismiss')}
              onClick={() => { parts.codeUi.dismiss() }}>×</button>
          </div>
        )}
        <section className="cui-pane cui-editor">{parts.editor}</section>
        <div className="cui-divider" title={t('creator.divider')} onPointerDown={startSplit} />
        <section className="cui-pane cui-explorer">{parts.explorer(sessionId, root)}</section>
      </div>
    )
  }
}
