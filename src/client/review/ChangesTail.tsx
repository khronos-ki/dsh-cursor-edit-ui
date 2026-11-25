import { useEffect, useSyncExternalStore } from 'react'
import type { TurnChanges } from './intake.ts'
import { isTurnChangesData, TURN_CHANGES_KEY, type TurnDataLike } from './turn-changes.ts'

/** `conversation.chat.turnTail` 交给条目的属性里用到的部分：会话作用域的 `sessionId` 与轮次所有者的 `turn`。 */
export interface TurnTailProps {
  readonly sessionId?: string
  readonly turn?: { readonly data: TurnDataLike }
}

const NO_SUBSCRIBE = (): (() => void) => () => {}

/** 挂在每轮结尾的扩展链里，不渲染，只把这一轮的 `workspace/changes` 报给审改动。 */
export function createChangesTail(report: (changes: TurnChanges) => void): (props: TurnTailProps) => null {
  return function CreatorChangesTail({ sessionId, turn }): null {
    const data = turn?.data
    const source = data?.source?.(TURN_CHANGES_KEY)
    const read = (): unknown => source === undefined ? data?.get(TURN_CHANGES_KEY) : source.getSnapshot()
    const value = useSyncExternalStore(source?.subscribe ?? NO_SUBSCRIBE, read, read)
    const changes = isTurnChangesData(value) ? value : undefined
    const seq = changes?.seq
    const time = changes?.time
    useEffect(() => {
      if (sessionId !== undefined && seq !== undefined && time !== undefined) report({ sessionId, seq, time })
    }, [sessionId, seq, time])
    return null
  }
}
