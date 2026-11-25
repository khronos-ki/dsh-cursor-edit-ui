/**
 * 会话事件 → 轮次数据：每轮最近一条 `workspace/changes` 的序号与时间。
 * 与 dsh 自带的改动卡片（`dsh-client-ui-deliverables`）同一做法：在 `uiConversation.events` 注册一个
 * 只出轮次数据、不出视图节点的定义，再由 `conversation.chat.turnTail` 里的哨兵按会话读出来。
 */

/** 本插件发布在轮次上的数据键，也是定义的 `kind`：dsh 要求两者相同，否则整段对话组装失败、对话区变空。 */
export const TURN_CHANGES_KEY = 'dsh-cursor-edit-ui.changes'

export interface TurnChangesData {
  readonly seq: number
  readonly time: number
}

interface ChangesState {
  readonly turn: number
  readonly changes: TurnChangesData | undefined
}

/** 定义里用到的事件字段；dsh 的持久事件都带 `seq` 与 `time`（毫秒）。 */
export interface SessionEventLike {
  readonly type: string
  readonly seq?: number
  readonly time?: number
  readonly data?: unknown
}

interface MatchLike {
  readonly event: SessionEventLike
}

interface LocationDataLike {
  readonly kind: string
  readonly turn: number
  readonly key: string
  readonly value: unknown
}

function turnOf(data: unknown): number | undefined {
  if (typeof data !== 'object' || data === null) return undefined
  const { turn } = data as { readonly turn?: unknown }
  return typeof turn === 'number' && Number.isSafeInteger(turn) && turn >= 1 ? turn : undefined
}

function byTurn(role: 'start' | 'update') {
  return (event: SessionEventLike): { readonly id: string; readonly role: 'start' | 'update' } | null => {
    const turn = turnOf(event.data)
    return turn === undefined ? null : { id: String(turn), role }
  }
}

/** `ConversationNodeDefinition` 的最小外观（`dsh-client-ui-conversation`）。 */
export const turnChangesDefinition = {
  kind: TURN_CHANGES_KEY,
  match: { 'turn/start': byTurn('start'), 'workspace/changes': byTurn('update') },
  start: (_context: unknown, match: MatchLike): ChangesState => ({ turn: turnOf(match.event.data) ?? 0, changes: undefined }),
  update: (context: { readonly state: ChangesState }, match: MatchLike): ChangesState => {
    const { event } = match
    if (event.type !== 'workspace/changes' || typeof event.seq !== 'number') return context.state
    return { ...context.state, changes: { seq: event.seq, time: typeof event.time === 'number' ? event.time : 0 } }
  },
  buildLocationData: (
    context: { readonly state: ChangesState | undefined },
    scope: string,
    previous: LocationDataLike | null,
  ): LocationDataLike | null => {
    const state = context.state
    if (scope !== 'turn' || state?.changes === undefined) return null
    if (previous?.key === TURN_CHANGES_KEY && previous.turn === state.turn && previous.value === state.changes) return previous
    return { kind: 'turn', turn: state.turn, key: TURN_CHANGES_KEY, value: state.changes }
  },
}

/** 轮次数据读取器外观：`TurnLocation.data`。 */
export interface TurnDataLike {
  get(key: string): unknown
  source?(key: string): { readonly getSnapshot: () => unknown; readonly subscribe: (listener: () => void) => () => void }
}

export function isTurnChangesData(value: unknown): value is TurnChangesData {
  if (typeof value !== 'object' || value === null) return false
  const { seq, time } = value as Partial<TurnChangesData>
  return typeof seq === 'number' && typeof time === 'number'
}
