/**
 * 界面部分用到的 dsh 客户端服务外观。
 *
 * 不在构建期依赖 dsh 内部包：只声明实际用到的成员，入口做一次窄化转换；
 * dsh 升级时只核对这一个文件。
 */
import type { ReactNode } from 'react'
import type { ThemeFontsLike } from './editor/appearance.ts'
import type { ChatInput, ReferenceInsert } from './quote/insert.ts'
import type { OverlayEntryLike } from './shell/code-ui-notice.ts'

export type Disposable = () => void

export type Translate = (key: string, params?: Record<string, string | number>) => string

export interface PlatformLogger {
  info(format: unknown, ...params: unknown[]): void
  warn(format: unknown, ...params: unknown[]): void
}

export interface LocaleService {
  getLocale(): { readonly active: string }
  register(namespace: string, dictionaries: Record<string, Record<string, string>>): Disposable
  bind(namespace: string): Translate
}

export interface ThemeService {
  /** 字号、字体变了也发 `theme/change`。 */
  getTheme(): ThemeFontsLike & { readonly active: { readonly colorScheme: 'light' | 'dark' } }
}

export interface SlotService {
  register(definition: {
    readonly name: string
    readonly key?: string
    readonly id?: string
    readonly order?: number
    readonly priority?: number
    readonly label?: string
    readonly locale?: string
  }, component: unknown): Disposable
  inject(slot: string, callback: () => Disposable): Disposable
  /** 插槽注册表的只读视图；`registrant` 是注册者的插件名。 */
  entries(slot: string): readonly OverlayEntryLike[]
  /** 注册变化通知（dsh 自己按微任务合批）。 */
  subscribe(slot: string, listener: () => void): Disposable
}

export interface DocumentPreviews {
  register(definition: {
    readonly id: string
    readonly extensions: readonly string[]
    readonly priority: 'builtin' | 'extension'
    readonly title: () => string
    readonly loading: 'renderer'
    readonly wrap?: boolean
  }): Disposable
}

export type RemoteResult<Value> =
  | { readonly ok: true; readonly value: Value }
  | { readonly ok: false; readonly error: { readonly code: string; readonly message: string; readonly details?: unknown } }

export interface WorkspaceDirectoryEntry {
  readonly name: string
  readonly type: 'file' | 'directory' | 'other'
  readonly size?: number
}

export interface WorkspaceDirectoryListing {
  readonly path: string
  readonly entries: readonly WorkspaceDirectoryEntry[]
  readonly truncated: boolean
}

export interface WorkspaceFilesRemote {
  readBytes(
    sessionId: string,
    path: string,
    /** `baseFile`：相对 `path` 按这个文件所在目录解析（Markdown 里的图片）。 */
    options: { readonly baseFile?: string },
    signal?: AbortSignal,
  ): Promise<RemoteResult<{ readonly absolutePath: string; readonly version: string; readonly data: Uint8Array }>>
  /** dsh 自带文件树用绝对路径逐层调用（根为会话 `cwd`）。 */
  list(sessionId: string, path: string, signal?: AbortSignal): Promise<RemoteResult<WorkspaceDirectoryListing>>
  /**
   * 先来一帧 `ready`（监听已生效），之后每次失效一帧，带当时的版本；中止 `signal` 即退订。
   * 文件可按 version 跳过；目录每帧都要重列（子项变化不一定改目录 version）。
   */
  changes(sessionId: string, path: string, signal: AbortSignal): AsyncIterable<WorkspaceFileWatchFrame>
}

export type WorkspaceFileChange =
  | { readonly absolutePath: string; readonly version: string }
  | { readonly absolutePath: string; readonly absent: true }

export type WorkspaceFileWatchFrame =
  | { readonly kind: 'ready' }
  | { readonly kind: 'change'; readonly change: WorkspaceFileChange }

export interface ConnectionService {
  readonly rpc: {
    /** 协议失败经 `ok: false` 返回，只有传输层失败才 reject。 */
    call(route: '/api', endpoint: string, payload: { readonly args: unknown }, signal?: AbortSignal): Promise<RemoteResult<unknown>>
  }
}

export interface PlatformContext {
  readonly slots: SlotService
  readonly locale: LocaleService
  readonly theme: ThemeService
  readonly documentPreviews: DocumentPreviews
  readonly remote: {
    readonly workspaceFiles: WorkspaceFilesRemote
    $on?(event: 'plugin-manager/operation', listener: (operation: {
      readonly phase: string
      readonly reason: string
      readonly target: string | null
    }) => void): Disposable
    readonly pluginManager?: {
      listBundles(): Promise<readonly { readonly name: string; readonly installed: boolean }[]>
    }
  }
  readonly connection: ConnectionService
  readonly logger: PlatformLogger
  on(event: 'theme/change', listener: () => void): Disposable
  effect(callback: () => Disposable | void, label: string): Disposable
  /** 按名取服务（`sessions`、`conversation`）；不在时为 `undefined`。 */
  get(name: string): unknown
  /** 可选服务：到位时在子 Context 里跑回调，服务离开时子 Context 一起卸下。 */
  inject(deps: readonly string[], callback: (scope: PlatformContext) => void): unknown
}

/** `loading: 'renderer'` 时平台交给正文的内容句柄；正文自己读文件。 */
export interface RendererContent {
  readonly kind: 'renderer'
  /** 平台每次要求重读（外部改动、手动刷新）都会递增。 */
  readonly revision: number
  readonly loaded: (version: string) => void
  readonly failed: () => void
  readonly reload: () => void
}

export interface TabInfo {
  readonly tab: {
    readonly id: string
    /** 标签页关闭时中止。 */
    readonly signal: AbortSignal
    readonly navigation: { readonly revision: number; readonly params: unknown }
    readonly actions?: { readonly close?: () => void }
  }
}

export interface ResourceSnapshot {
  readonly status: 'none' | 'loading' | 'live' | 'failed'
  readonly value: { readonly absolutePath: string; readonly version: string } | undefined
  readonly failure: { readonly code: string; readonly message: string } | undefined
}

/** 平台文档插槽交给正文的属性。 */
export interface DocumentBodyProps {
  readonly resourceAddress: string
  readonly sessionId: string
  readonly content: RendererContent | { readonly kind: 'text' | 'bytes' }
  /** 预览头部换行开关的当前值。 */
  readonly wrap: boolean
  readonly useTabInfo: () => TabInfo
  readonly useResource: (address: string) => ResourceSnapshot
}

export type DocumentBody = (props: DocumentBodyProps) => ReactNode

/** root 作用域的会话表；没有「当前会话」，当前会话见 shell/current-session.ts。 */
export interface SessionsSnapshot {
  readonly byId: Readonly<Record<string, { readonly cwd?: string; readonly blank?: boolean } | undefined>>
  /** `pending` 时列表还没读完，`byId` 不全。 */
  readonly phase?: 'pending' | 'ready'
}

/** `sessions` 服务：`scope(id)` 是会话作用域 Context，`conversation.input.for` 凭它找该会话的输入门面。 */
export interface SessionsService {
  readonly list: { getSnapshot(): SessionsSnapshot; subscribe?(listener: () => void): Disposable }
  scope(sessionId: string): unknown
}

export interface ConversationService {
  readonly input: { for(sessionScope: unknown): ChatInput }
}

/** 输入触发源（`dsh-client-ui-input-trigger`）里用到的部分。 */
export interface QuoteTriggerSource {
  readonly trigger: '@'
  readonly name: string
  readonly order?: number
  readonly showGroupTitle?: boolean
  candidates(session: { readonly sessionId: string }, request: unknown): Promise<readonly never[]>
  onPick(pick: unknown): undefined
  /** 点输入框里的标签。 */
  openReference(session: { readonly sessionId: string }, reference: Pick<ReferenceInsert, 'ref' | 'appearance'>): boolean
  readonly codec: {
    clipboardText(ref: string): string
    /** 发送时逐个标签调用；失败会挡住发送。 */
    serialize(ref: string, signal: AbortSignal): Promise<string>
  }
}

export interface InputTriggersService {
  registerSource(source: QuoteTriggerSource): Disposable
}

/** 已发消息文本的匹配规则（`ctx.uiConversation.userText`）。 */
export interface UserTextRuleLike<Data> {
  readonly id: string
  readonly order: number
  match(text: string, from: number): { readonly id: string; readonly start: number; readonly end: number; readonly data: Data } | undefined
}

export interface UiConversationService {
  readonly userText: { register(rule: UserTextRuleLike<unknown>): Disposable }
  /** 会话事件 → 轮次 / 步骤数据的定义（`ConversationNodeDefinition`）。 */
  readonly events: { register(definition: object): Disposable }
}

/** 会话作用域插槽交给组件的标准属性里用到的部分。 */
export interface SessionSlotProps {
  readonly sessionId?: string
  readonly inputActions?: unknown
}

/** `shell.overlay` 插槽（root 作用域）交给组件的标准属性。 */
export interface ShellOverlayProps {
  readonly useSessions?: <T>(select: (snapshot: SessionsSnapshot) => T) => T
}
