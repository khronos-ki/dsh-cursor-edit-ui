import { useSyncExternalStore } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import type { Translate } from '../types.ts'
import { trackPointer } from './drag.ts'
import type { LayoutStore, UiMode } from './layout.ts'

export function createModeBar(store: LayoutStore, t: Translate): () => ReactNode {
  return function CreatorModeBar(): ReactNode {
    const layout = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
    const position = layout.bar === undefined
      ? { top: 'var(--dsh-frame-overlay-top, 8px)', left: 'calc(50% + 110px)' }
      : { top: `${String(layout.bar.y)}px`, left: `${String(layout.bar.x)}px` }

    const startDrag = (event: ReactPointerEvent<HTMLSpanElement>): void => {
      const bar = event.currentTarget.parentElement
      if (bar === null) return
      const box = bar.getBoundingClientRect()
      const dx = event.clientX - box.left
      const dy = event.clientY - box.top
      trackPointer(event, (x, y) => {
        bar.style.transform = 'none'
        bar.style.left = `${String(x - dx)}px`
        bar.style.top = `${String(y - dy)}px`
      }, (x, y) => { store.setBar({ x: x - dx, y: y - dy }) })
    }

    const tab = (mode: UiMode, label: string): ReactNode => (
      <button
        type="button"
        role="tab"
        className="cui-mode"
        aria-selected={layout.mode === mode}
        data-active={layout.mode === mode ? 'true' : 'false'}
        onClick={() => { store.setMode(mode) }}
      >
        {label}
      </button>
    )

    return (
      <div className="cui-modebar" role="tablist" aria-label={t('creator.bar')} style={position}>
        <span className="cui-modebar-grip" onPointerDown={startDrag} />
        {tab('creator', t('creator.mode.creator'))}
        {tab('dsh', t('creator.mode.dsh'))}
      </div>
    )
  }
}
