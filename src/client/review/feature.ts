import type * as Monaco from 'monaco-editor'
import type { WriteRequest } from '../../shared/protocol.ts'
import type { Documents } from '../editor/documents.ts'
import type { MonacoApi } from '../editor/runtime.ts'
import type { ReadOutcome, WriteOutcome } from '../editor/source.ts'
import type { CurrentSession } from '../shell/current-session.ts'
import type { LayoutStore } from '../shell/layout.ts'
import type { WorkbenchTabs } from '../shell/tabs.ts'
import type { PlatformContext, SessionsService, Translate, UiConversationService } from '../types.ts'
import { ReviewActions } from './actions.ts'
import { getJson } from './changes-api.ts'
import { createChangesTail } from './ChangesTail.tsx'
import { ReviewController } from './controller.ts'
import { TurnIntake } from './intake.ts'
import { PendingReviews } from './pending.ts'
import { createReviewBar } from './ReviewBar.tsx'
import { createReviewDock } from './ReviewDock.tsx'
import { turnChangesDefinition } from './turn-changes.ts'

export interface ReviewFeatureDeps {
  readonly platform: PlatformContext
  readonly t: Translate
  readonly tabs: WorkbenchTabs
  readonly documents: Documents
  readonly layout: LayoutStore
  readonly session: CurrentSession
  readonly read: (sessionId: string, path: string, signal: AbortSignal) => Promise<ReadOutcome>
  readonly write: (request: WriteRequest) => Promise<WriteOutcome>
  readonly save: (key: string) => Promise<string | undefined>
  readonly openFile: (sessionId: string, path: string) => Promise<unknown>
}

/** 审改动：每轮结束收下改过的文件、在输入框上方列出待审文件、在编辑器里逐块接受 / 拒绝。 */
export class ReviewFeature {
  readonly pending = new PendingReviews()
  readonly controller: ReviewController
  readonly actions: ReviewActions
  readonly Bar: ReturnType<typeof createReviewBar>
  readonly Dock: ReturnType<typeof createReviewDock>
  readonly #deps: ReviewFeatureDeps
  readonly #intake: TurnIntake

  constructor(deps: ReviewFeatureDeps) {
    this.#deps = deps
    this.controller = new ReviewController({
      pending: this.pending, documents: deps.documents, tabs: deps.tabs, save: deps.save, reload: deps.openFile, t: deps.t,
    })
    this.actions = new ReviewActions({
      pending: this.pending,
      documents: deps.documents,
      tabs: deps.tabs,
      write: deps.write,
      save: deps.save,
      writeModel: (key, sessionId, path, model, lines) => this.controller.writeModel(key, sessionId, path, model, lines),
      openFile: deps.openFile,
      ensureCreator: () => {
        if (deps.layout.getSnapshot().mode !== 'creator') deps.layout.setMode('creator')
      },
      goFirst: (key) => { this.controller.goFirst(key) },
      t: deps.t,
    })
    const cwd = (sessionId: string): string | undefined =>
      this.#sessions()?.list.getSnapshot().byId[sessionId]?.cwd ?? deps.tabs.getSnapshot().cwd
    this.Bar = createReviewBar(this.controller, deps.t)
    this.Dock = createReviewDock({
      pending: this.pending,
      actions: this.actions,
      session: deps.session,
      cwd,
      t: deps.t,
    })
    this.#intake = new TurnIntake({
      getJson: url => getJson(url),
      read: deps.read,
      cwd,
      pending: this.pending,
      logger: deps.platform.logger,
    }, Date.now())
  }

  readonly attach = (editor: Monaco.editor.IStandaloneCodeEditor, api: MonacoApi): (() => void) => this.controller.attach(editor, api)

  register(): void {
    const { platform } = this.#deps
    platform.inject(['uiConversation'], (scope) => {
      const ui = (scope as unknown as { readonly uiConversation: UiConversationService }).uiConversation
      scope.effect(() => ui.events.register(turnChangesDefinition), 'dsh-cursor-edit-ui: turn changes definition')
    })
    const ChangesTail = createChangesTail((changes) => { void this.#intake.report(changes) })
    platform.effect(() => platform.slots.inject('conversation.chat.turnTail', () => platform.slots.register(
      { name: 'conversation.chat.turnTail', id: 'dsh-cursor-edit-ui/review-changes' },
      ChangesTail,
    )), 'dsh-cursor-edit-ui: turn changes sentinel')
    platform.effect(() => platform.slots.inject('conversation.input.dock', () => platform.slots.register(
      { name: 'conversation.input.dock', id: 'dsh-cursor-edit-ui/review-dock', order: 20 },
      this.Dock,
    )), 'dsh-cursor-edit-ui: review dock')
    platform.effect(() => this.#followSessions(), 'dsh-cursor-edit-ui: drop reviews of removed sessions')
  }

  #sessions(): SessionsService | undefined {
    return this.#deps.platform.get('sessions') as SessionsService | undefined
  }

  /** 会话被移除：它的待审视为已接受。 */
  #followSessions(): () => void {
    const list = this.#sessions()?.list
    if (list?.subscribe === undefined) return () => {}
    return list.subscribe(() => {
      const snapshot = list.getSnapshot()
      if (snapshot.phase === 'ready') this.pending.retainSessions(sessionId => snapshot.byId[sessionId] !== undefined)
    })
  }
}
