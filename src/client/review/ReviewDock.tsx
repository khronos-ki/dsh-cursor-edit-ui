import { useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { EntryIcon } from '../explorer/icons.tsx'
import type { CurrentSession } from '../shell/current-session.ts'
import type { SessionSlotProps, SessionsSnapshot, Translate } from '../types.ts'
import { splitDisplayPath, type ReviewActions } from './actions.ts'
import type { PendingReviews } from './pending.ts'

export interface ReviewDockProps extends SessionSlotProps {
  readonly useSessions?: <T>(select: (snapshot: SessionsSnapshot) => T) => T
}

export interface ReviewDockDeps {
  readonly pending: PendingReviews
  readonly actions: ReviewActions
  readonly session: CurrentSession
  readonly cwd: (sessionId: string) => string | undefined
  readonly t: Translate
}

/**
 * 对话输入框正上方的待审文件栏（挂在 `conversation.input.dock`）：
 * 列出当前会话所有待审文件与增删行数，支持点击打开定位、单文件接受/拒绝、全部接受/拒绝。
 */
export function createReviewDock(deps: ReviewDockDeps): (props: ReviewDockProps) => ReactNode {
  return function CreatorReviewDock({ sessionId: slotSessionId, useSessions }): ReactNode {
    const activeSession = useSyncExternalStore(deps.session.subscribe, deps.session.getSnapshot, deps.session.getSnapshot)
    const sessionId = slotSessionId ?? activeSession
    const slotCwd = useSessions?.(snapshot => sessionId === undefined ? undefined : snapshot.byId[sessionId]?.cwd)
    const readItems = (): ReturnType<typeof deps.pending.listSession> =>
      sessionId === undefined ? deps.pending.listSession('') : deps.pending.listSession(sessionId)
    const items = useSyncExternalStore(deps.pending.subscribe, readItems, readItems)
    const [expanded, setExpanded] = useState(true)
    if (sessionId === undefined || items.length === 0) return null

    let totalAdded = 0
    let totalDeleted = 0
    for (const item of items) {
      totalAdded += item.added
      totalDeleted += item.deleted
    }
    const root = slotCwd ?? deps.cwd(sessionId)

    return (
      <div className="cui-review-dock-wrap" data-review-dock="true">
        <div className="cui-review-dock" data-expanded={expanded ? 'true' : 'false'}>
          <div className="cui-review-dock-head">
            <button
              type="button"
              className="cui-review-dock-toggle"
              aria-expanded={expanded}
              onClick={() => { setExpanded(prev => !prev) }}
            >
              <span className="cui-review-dock-chevron" aria-hidden="true">{expanded ? '▾' : '▸'}</span>
              <span className="cui-review-dock-title">{deps.t('review.files', { n: items.length })}</span>
              <span className="cui-review-dock-stats">
                {totalAdded > 0 ? <span className="cui-review-stat-add">+{totalAdded}</span> : null}
                {totalDeleted > 0 ? <span className="cui-review-stat-del">-{totalDeleted}</span> : null}
              </span>
            </button>
            <div className="cui-review-dock-bulk">
              <button
                type="button"
                className="cui-review-pill"
                data-action="dock-accept-all"
                onClick={() => { deps.actions.acceptSession(sessionId) }}
              >
                {deps.t('review.acceptAll')}
              </button>
              <button
                type="button"
                className="cui-review-pill"
                data-action="dock-reject-all"
                onClick={() => { void deps.actions.rejectSession(sessionId) }}
              >
                {deps.t('review.rejectAll')}
              </button>
            </div>
          </div>
          {!expanded ? null : (
            <div className="cui-review-dock-list" role="list">
              {items.map((item) => {
                const { name, dir, relative } = splitDisplayPath(root, item.path)
                return (
                  <div key={item.path} className="cui-review-dock-row" role="listitem" data-path={relative}>
                    <button
                      type="button"
                      className="cui-review-dock-file"
                      title={item.path}
                      onClick={() => { void deps.actions.openForReview(sessionId, item.path) }}
                    >
                      <EntryIcon name={name} type="file" expanded={false} />
                      <span className="cui-review-dock-name">{name}</span>
                      {dir === '' ? null : <span className="cui-review-dock-dir">{dir}</span>}
                      <span className="cui-review-dock-stats">
                        {item.added > 0 ? <span className="cui-review-stat-add">+{item.added}</span> : null}
                        {item.deleted > 0 ? <span className="cui-review-stat-del">-{item.deleted}</span> : null}
                      </span>
                    </button>
                    <div className="cui-review-dock-row-actions">
                      <button
                        type="button"
                        className="cui-review-pill cui-review-dock-btn"
                        data-action="dock-accept-file"
                        onClick={() => { deps.actions.acceptFile(sessionId, item.path) }}
                      >
                        {deps.t('review.accept')}
                      </button>
                      <button
                        type="button"
                        className="cui-review-pill cui-review-dock-btn"
                        data-action="dock-reject-file"
                        onClick={() => { void deps.actions.rejectFile(sessionId, item.path) }}
                      >
                        {deps.t('review.reject')}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    )
  }
}
