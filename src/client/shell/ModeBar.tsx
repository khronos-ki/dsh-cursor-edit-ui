import { useLayoutEffect, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import type { ReactNode } from 'react'
import type { Translate } from '../types.ts'
import type { LayoutStore } from './layout.ts'

/** 只用来定位；真正的按钮 portal 到它的父节点末尾，落在原生右栏按钮右边。 */
const CORNER = '[data-conversation-header-corner]'

function ToggleIcon(): ReactNode {
  return (
    <svg className="cui-header-toggle-icon" width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="1.5" y="1.5" width="13" height="13" rx="1" stroke="currentColor" strokeWidth="1" />
      <path d="M11.5 1.5V14.5" stroke="currentColor" strokeWidth="1" />
      <path d="M4.2 5.8L6.6 8L4.2 10.2" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M7.2 10.5H9.4" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  )
}

export function ModeToggle({ store, t, className }: {
  readonly store: LayoutStore
  readonly t: Translate
  readonly className?: string
}): ReactNode {
  const layout = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
  const on = layout.mode === 'creator'
  return (
    <button
      type="button"
      className={className === undefined ? 'cui-header-toggle' : `cui-header-toggle ${className}`}
      aria-pressed={on}
      aria-label={t('creator.toggle')}
      title={t('creator.toggle')}
      data-active={on ? 'true' : 'false'}
      onClick={() => { store.setMode(on ? 'dsh' : 'creator') }}
    >
      <ToggleIcon />
    </button>
  )
}

export function createModeBar(store: LayoutStore, t: Translate): () => ReactNode {
  return function CreatorModeToggle(): ReactNode {
    const [row, setRow] = useState<Element | null>(null)
    const layout = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
    useLayoutEffect(() => {
      setRow(document.querySelector(CORNER)?.parentElement ?? null)
    }, [layout.mode])

    const button = <ModeToggle store={store} t={t} />
    if (row === null) return <span className="cui-header-toggle-mount" />
    return createPortal(button, row)
  }
}
