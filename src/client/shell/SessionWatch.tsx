import { useEffect } from 'react'
import type { SessionSlotProps } from '../types.ts'
import type { CurrentSession } from './current-session.ts'

/** 收到所在会话的 `inputActions`（会话作用域标准属性）；返回撤销。 */
export type InputActionsReport = (sessionId: string, inputActions: unknown) => () => void

/** 挂在会话作用域插槽里，不渲染，只把所在会话和它的输入动作报给 creator UI。 */
export function createSessionWatch(current: CurrentSession, report: InputActionsReport): (props: SessionSlotProps) => null {
  return function CreatorSessionWatch({ sessionId, inputActions }): null {
    useEffect(() => {
      if (sessionId === undefined) return undefined
      current.enter(sessionId)
      return () => { current.leave(sessionId) }
    }, [sessionId])
    useEffect(() => {
      if (sessionId === undefined || inputActions === undefined) return undefined
      return report(sessionId, inputActions)
    }, [sessionId, inputActions])
    return null
  }
}
