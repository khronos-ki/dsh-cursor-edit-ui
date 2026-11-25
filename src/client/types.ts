/**
 * 界面部分用到的 dsh 客户端服务外观。
 *
 * 不在构建期依赖 dsh 内部包：只声明实际用到的成员，入口做一次窄化转换；
 * dsh 升级时只核对这一个文件。
 */
import type { ReactNode } from 'react'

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
  getTheme(): { readonly active: { readonly colorScheme: 'light' | 'dark' } }
}

export interface SlotService {
  register(definition: { readonly name: string; readonly key?: string; readonly locale?: string }, component: unknown): Disposable
  inject(slot: string, callback: () => Disposable): Disposable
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

export interface WorkspaceFilesRemote {
  readBytes(
    sessionId: string,
    path: string,
    options: Record<string, never>,
    signal?: AbortSignal,
  ): Promise<RemoteResult<{ readonly absolutePath: string; readonly version: string; readonly data: Uint8Array }>>
}

export interface ConnectionService {
  readonly rpc: {
    /** 协议失败经 `ok: false` 返回，只有传输层失败才 reject。 */
    call(route: '/api', endpoint: string, payload: { readonly args: unknown }, signal?: AbortSignal): Promise<RemoteResult<unknown>>
  }
}

export interface ObservableSnapshot<Value> {
  getSnapshot(): Value
  subscribe(listener: () => void): Disposable
}

/** `ctx.sidebarRight` 打开 / 分栏时用到的落位。 */
export interface SidebarRightPlacement {
  readonly paneId?: string
  readonly preferNewPane?: boolean
  readonly replaceTab?: string
  readonly revealIfOpened?: boolean
  readonly destination?: 'sidebar' | 'float'
  readonly params?: unknown
}

export interface SidebarRightTarget {
  readonly paneId: string
  readonly tabId?: string
}

export interface SidebarRightTabRef {
  readonly id: string
  readonly kind: string
}

export interface SidebarRightService {
  readonly mounted: ObservableSnapshot<string | undefined>
  openTab(kind: string, options?: SidebarRightPlacement): void
  openResource(address: string, options?: SidebarRightPlacement): void
  /** 分栏失败（已两栏或宽度不够）时返回 `undefined`。 */
  split(paneId?: string): string | undefined
  commandTarget?(element?: Element | null): SidebarRightTarget | undefined
  /** Tab 自己的打开走这条，不经过 `openTab` / `openResource`。 */
  openTabIn?(sessionId: string, kind: string, options?: SidebarRightPlacement): void
  openResourceIn?(sessionId: string, address: string, options?: SidebarRightPlacement): void
  closeIn?(sessionId: string, tabId: string): void
  /** 该会话已打开的 tab；分栏后用来认出新栏种下的引导页。 */
  tabsIn?(sessionId: string): readonly SidebarRightTabRef[]
}

export interface PlatformContext {
  readonly slots: SlotService
  readonly locale: LocaleService
  readonly theme: ThemeService
  readonly documentPreviews: DocumentPreviews
  readonly sidebarRight: SidebarRightService
  readonly remote: { readonly workspaceFiles: WorkspaceFilesRemote }
  readonly connection: ConnectionService
  readonly logger: PlatformLogger
  on(event: 'theme/change', listener: () => void): Disposable
  effect(callback: () => Disposable | void, label: string): Disposable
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
