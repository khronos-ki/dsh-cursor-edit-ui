import { useEffect } from 'react'
import type { CurrentSession } from './current-session.ts'

/** 挂在会话作用域插槽里，不渲染，只把所在会话报给 creator UI。 */
export function createSessionWatch(current: CurrentSession): (props: { readonly sessionId?: string }) => null {
  return function CreatorSessionWatch({ sessionId }): null {
    useEffect(() => {
      if (sessionId === undefined) return undefined
      current.enter(sessionId)
      return () => { current.leave(sessionId) }
    }, [sessionId])
    return null
  }
}
