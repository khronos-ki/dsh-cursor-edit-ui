import { useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import type { Translate } from '../types.ts'
import type { ReviewController } from './controller.ts'

/** 编辑器顶部一条：「n 处改动 · 上一处 · 下一处 · 全部接受 · 全部拒绝」；当前标签没有待审时不出现。 */
export function createReviewBar(controller: ReviewController, t: Translate): (props: { readonly active: string | undefined }) => ReactNode {
  return function ReviewBar({ active }): ReactNode {
    const snapshot = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot)
    if (active === undefined || snapshot.key !== active || snapshot.count === 0) return null
    const actions: ReadonlyArray<readonly [string, string, () => void]> = [
      ['prev', t('review.prev'), () => { controller.go(-1) }],
      ['next', t('review.next'), () => { controller.go(1) }],
      ['accept-all', t('review.acceptAll'), () => { controller.acceptAll() }],
      ['reject-all', t('review.rejectAll'), () => { void controller.rejectAll() }],
    ]
    return (
      <div className="cui-review-bar" role="toolbar">
        <span className="cui-review-count">{t('review.count', { n: snapshot.count })}</span>
        {actions.map(([action, label, run]) => (
          <span key={action} className="cui-review-item">
            <span className="cui-review-dot" aria-hidden="true">·</span>
            <button type="button" className="cui-review-link" data-action={action} onClick={run}>{label}</button>
          </span>
        ))}
      </div>
    )
  }
}
