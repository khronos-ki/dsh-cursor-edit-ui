import { useEffect, useRef, useSyncExternalStore } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import type { ShellOverlayProps, Translate } from '../types.ts'
import type { CodeUiNotice } from './code-ui-notice.ts'
import { splitFromDrag, trackPointer, widthFromDrag } from './drag.ts'
import type { CurrentSession } from './current-session.ts'
import { applyHostLayout } from './host-dom.ts'
import { clampWidth, creatorActive, type LayoutStore } from './layout.ts'
import { ModeToggle } from './ModeBar.tsx'

export interface WorkbenchParts {
  readonly session: CurrentSession
  readonly editor: ReactNode
  /** `root` 是会话工作目录（绝对路径）。 */
  readonly explorer: (sessionId: string | undefined, root: string | undefined) => ReactNode
  readonly onSession: (sessionId: string | undefined, meta: {
    readonly blank: boolean
    readonly known: boolean
    readonly cwd: string | undefined
  }) => void
  readonly codeUi: CodeUiNotice
}

export function createWorkbench(store: LayoutStore, t: Translate, parts: WorkbenchParts): (props: ShellOverlayProps) => ReactNode {
  return function CreatorWorkbench(props: ShellOverlayProps): ReactNode {
    const layout = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
    const sessionId = useSyncExternalStore(parts.session.subscribe, parts.session.getSnapshot, parts.session.getSnapshot)
    const codeUi = useSyncExternalStore(parts.codeUi.subscribe, parts.codeUi.getSnapshot, parts.codeUi.getSnapshot)
    const info = props.useSessions?.(snapshot => sessionId === undefined ? undefined : snapshot.byId[sessionId])
    const root = info?.cwd
    const blank = info?.blank === true
    const known = info !== undefined
    const rootRef = useRef<HTMLDivElement | null>(null)
    const width = clampWidth(layout.width, window.innerWidth)

    useEffect(() => { parts.onSession(sessionId, { blank, known, cwd: root }) }, [sessionId, blank, known, root])

    const active = creatorActive(layout.mode, sessionId)
    // 只跟着我们自己的状态写一次 dsh DOM；卸载（停用插件）时还原。没有会话时按 dsh UI 让位。
    useEffect(() => applyHostLayout(document, active ? 'creator' : 'dsh', width), [active, width])

    if (!active) return null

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

    const style = {
      '--cui-left': `${String(layout.split)}fr`,
      '--cui-right': `${String(1 - layout.split)}fr`,
      '--cui-split': `${String(layout.split * 100)}%`,
    } as CSSProperties
    return (
      <div className="cui-workbench" ref={rootRef} style={style} data-notice={codeUi ? 'true' : 'false'}>
        <div className="cui-panel-toggle">
          <ModeToggle store={store} t={t} className="cui-header-toggle-float" />
        </div>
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
