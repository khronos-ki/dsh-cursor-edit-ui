import type * as Monaco from 'monaco-editor'
import type { Documents } from '../editor/documents.ts'
import type { MonacoApi } from '../editor/runtime.ts'
import type { LayoutStore } from '../shell/layout.ts'
import type { WorkbenchTabs } from '../shell/tabs.ts'
import type { PathsDragItem } from '../explorer/paths-drag.ts'
import type {
  ConversationService, InputTriggersService, PlatformContext, QuoteTriggerSource, SessionsService, Translate,
  UiConversationService, UserTextRuleLike,
} from '../types.ts'
import { headerTemplate, matchSentQuote, serializeQuote, type SentQuote } from './codec.ts'
import { addFileRefsToChat } from './file-ref.ts'
import { addToChat, isInputActions, QUOTE_SOURCE, type ChatInput, type InputActionsLike } from './insert.ts'
import { SessionInputs } from './inputs.ts'
import { QuoteNotice } from './notice.ts'
import { openQuote, type QuoteTarget } from './open-quote.ts'
import { decodeQuoteRef, joinRoot, quoteLabel, quoteLines, relativeToRoot, type QuoteRef } from './reference.ts'
import { RevealChannel } from './reveal.ts'
import { createSentQuote } from './SentQuote.tsx'
import { installQuoteWidget } from './selection-widget.ts'

export interface QuoteFeatureDeps {
  readonly platform: PlatformContext
  readonly t: Translate
  readonly tabs: WorkbenchTabs
  readonly documents: Pick<Documents, 'model'>
  readonly layout: LayoutStore
  readonly openFile: (sessionId: string, path: string) => Promise<string | undefined>
}

/**
 * 添加到对话：编辑器选区 → 当前会话输入框里的引用标签 → 发送时展开成带出处的 Markdown 引用；
 * 点输入框或已发消息里的标签跳回原文。只用 dsh 公开门面，不碰输入框 DOM。
 */
export class QuoteFeature {
  readonly inputs = new SessionInputs<InputActionsLike>()
  readonly reveal = new RevealChannel()
  readonly notice = new QuoteNotice()
  readonly #deps: QuoteFeatureDeps
  #sourceLive = false

  constructor(deps: QuoteFeatureDeps) {
    this.#deps = deps
  }

  readonly reportInput = (sessionId: string, inputActions: unknown): (() => void) =>
    isInputActions(inputActions) ? this.inputs.set(sessionId, inputActions) : () => {}

  /** 文件栏拖到输入框：插入 dsh 原生 `@路径` 标签，不走选段引用、不走附件。 */
  readonly addFiles = (sessionId: string, items: readonly PathsDragItem[]): void => {
    const outcome = addFileRefsToChat(items, {
      input: this.#input(sessionId),
      actions: this.inputs.get(sessionId),
    })
    this.#deps.platform.logger.info('add files to chat: %s', outcome)
    if (outcome === 'busy') this.notice.show(this.#deps.t('quote.busy'))
    else if (outcome === 'unavailable') this.notice.show(this.#deps.t('quote.noInput'))
  }

  readonly attach = (editor: Monaco.editor.IStandaloneCodeEditor, api: MonacoApi): (() => void) => installQuoteWidget(editor, api, {
    label: this.#deps.t('quote.add'),
    shortcut: this.#deps.t('quote.shortcut'),
    quotable: () => this.#selection(editor, api) !== undefined,
    run: () => {
      const ref = this.#selection(editor, api)
      if (ref !== undefined) this.#add(ref)
    },
  })

  /** 输入触发源（标签 codec + 点击）、已发消息匹配规则与它的渲染条目；都随插件 Context 卸下。 */
  register(): void {
    const { platform } = this.#deps
    platform.inject(['inputTriggers'], (scope) => {
      const triggers = (scope as unknown as { readonly inputTriggers: InputTriggersService }).inputTriggers
      scope.effect(() => {
        const unregister = triggers.registerSource(this.#source())
        this.#sourceLive = true
        return () => { this.#sourceLive = false; unregister() }
      }, 'dsh-cursor-edit-ui: quote reference source')
    })
    platform.inject(['uiConversation'], (scope) => {
      const ui = (scope as unknown as { readonly uiConversation: UiConversationService }).uiConversation
      const rule: UserTextRuleLike<SentQuote['data']> = {
        id: QUOTE_SOURCE,
        order: -20,
        match: (text, from) => {
          const found = matchSentQuote(text, from)
          return found === undefined ? undefined : { id: QUOTE_SOURCE, ...found }
        },
      }
      scope.effect(() => ui.userText.register(rule), 'dsh-cursor-edit-ui: sent quote rule')
    })
    const SentQuoteNode = createSentQuote((sessionId, target) => {
      void this.#open(sessionId, { ...target, path: joinRoot(this.#cwd(sessionId), target.path) })
    })
    platform.effect(() => platform.slots.inject('conversation.user.text.node', () => platform.slots.register(
      { name: 'conversation.user.text.node', key: QUOTE_SOURCE, priority: 100 },
      SentQuoteNode,
    )), 'dsh-cursor-edit-ui: sent quote chip')
  }

  #source(): QuoteTriggerSource {
    return {
      trigger: '@',
      name: QUOTE_SOURCE,
      order: 1000,
      showGroupTitle: false,
      candidates: async () => [],
      onPick: () => undefined,
      openReference: (session, { ref }) => {
        const quote = decodeQuoteRef(ref)
        if (quote === undefined) return false
        void this.#open(session.sessionId, quote)
        return true
      },
      codec: {
        clipboardText: (ref) => {
          const quote = decodeQuoteRef(ref)
          return quote === undefined ? ref : quoteLabel(quote.relative, quote.start, quote.end)
        },
        serialize: async (ref) => {
          const quote = decodeQuoteRef(ref)
          if (quote === undefined) throw new Error(`${QUOTE_SOURCE}: unreadable reference`)
          return serializeQuote(quote, headerTemplate(this.#deps.platform.locale.getLocale().active))
        },
      },
    }
  }

  #sessions(): SessionsService | undefined {
    return this.#deps.platform.get('sessions') as SessionsService | undefined
  }

  #cwd(sessionId: string): string | undefined {
    return this.#sessions()?.list.getSnapshot().byId[sessionId]?.cwd
  }

  /** 该会话的输入门面：`sessions.scope(id)` 取会话作用域，再 `conversation.input.for(作用域)`。 */
  #input(sessionId: string): ChatInput | undefined {
    try {
      const scope = this.#sessions()?.scope(sessionId)
      const conversation = this.#deps.platform.get('conversation') as ConversationService | undefined
      return scope === undefined || scope === null ? undefined : conversation?.input.for(scope)
    } catch {
      return undefined
    }
  }

  #selection(editor: Monaco.editor.ICodeEditor, api: MonacoApi): QuoteRef | undefined {
    const model = editor.getModel()
    const selection = editor.getSelection()
    if (model === null || selection === null || selection.isEmpty()) return undefined
    const { tabs, documents } = this.#deps
    const snapshot = tabs.getSnapshot()
    const tab = snapshot.tabs.find(entry => entry.key === snapshot.active)
    if (tab === undefined || documents.model(tab.key) !== model) return undefined
    const text = model.getValueInRange(selection, api.editor.EndOfLinePreference.LF).replace(/\n+$/u, '')
    if (text.trim() === '') return undefined
    const { start, end } = quoteLines(selection)
    return { session: tab.sessionId, path: tab.path, relative: relativeToRoot(this.#cwd(tab.sessionId), tab.path), start, end, text }
  }

  #add(ref: QuoteRef): void {
    const { platform, t } = this.#deps
    const outcome = addToChat(ref, {
      input: this.#input(ref.session),
      actions: this.inputs.get(ref.session),
      referenceSource: this.#sourceLive,
      header: headerTemplate(platform.locale.getLocale().active),
    })
    platform.logger.info('add to chat: %s', outcome)
    if (outcome === 'busy') this.notice.show(t('quote.busy'))
    else if (outcome === 'unavailable') this.notice.show(t('quote.noInput'))
  }

  #open(sessionId: string, target: QuoteTarget): Promise<void> {
    const { tabs, documents, layout, openFile, t } = this.#deps
    return openQuote({
      openFile,
      text: key => documents.model(key)?.getLinesContent().join('\n'),
      showEditor: (key) => {
        if (layout.getSnapshot().mode !== 'creator') layout.setMode('creator')
        tabs.setView(key, 'edit')
      },
      reveal: (key, range) => { this.reveal.request(key, range) },
      notify: () => { this.notice.show(t('quote.notFound')) },
    }, sessionId, target)
  }
}
