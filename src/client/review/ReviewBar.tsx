import { useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import type { Translate } from '../types.ts'
import type { ReviewController } from './controller.ts'

/** 路径行右侧待审操作：「n 处改动 · 上一处 · 下一处」+「全部接受」「全部拒绝」胶囊按钮；当前标签没有待审时不出现。 */
export function createReviewBar(controller: ReviewController, t: Translate): (props: { readonly active: string | undefined }) => ReactNode {
  return function ReviewBar({ active }): ReactNode {
    const snapshot = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot)
    if (active === undefined || snapshot.key !== active || snapshot.count === 0) return null
    const navActions: ReadonlyArray<readonly [string, string, () => void]> = [
      ['prev', t('review.prev'), () => { controller.go(-1) }],
      ['next', t('review.next'), () => { controller.go(1) }],
    ]
    const bulkActions: ReadonlyArray<readonly [string, string, () => void]> = [
      ['accept-all', t('review.acceptAll'), () => { controller.acceptAll() }],
      ['reject-all', t('review.rejectAll'), () => { void controller.rejectAll() }],
    ]
    return (
      <div className="cui-review-bar" role="toolbar">
        <span className="cui-review-count">{t('review.count', { n: snapshot.count })}</span>
        {navActions.map(([action, label, run]) => (
          <span key={action} className="cui-review-item">
            <span className="cui-review-dot" aria-hidden="true">·</span>
            <button type="button" className="cui-review-link" data-action={action} onClick={run}>{label}</button>
          </span>
        ))}
        {bulkActions.map(([action, label, run]) => (
          <button key={action} type="button" className="cui-review-pill" data-action={action} onClick={run}>{label}</button>
        ))}
      </div>
    )
  }
}
