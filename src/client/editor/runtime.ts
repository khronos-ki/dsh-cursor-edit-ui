import type * as Monaco from 'monaco-editor'

export type MonacoApi = typeof Monaco

interface AmdRequire {
  (modules: readonly string[], onLoad: () => void, onError: (error: unknown) => void): void
  config(options: ReturnType<typeof monacoAmdConfig>): void
}

/** Electron 默认会用 Node 读盘；资源其实在 HTTP 路由上，必须改走 script 标签。 */
export function monacoAmdConfig(vsBaseUrl: string) {
  return {
    paths: { vs: vsBaseUrl },
    preferScriptTags: true,
  }
}

/** 0.57 语言包只写 `_VSCODE_NLS_MESSAGES`，没有 `define()`，必须当普通脚本预加载。 */
export function monacoNlsUrl(vsBaseUrl: string, locale: string | undefined): string | undefined {
  return locale === undefined ? undefined : `${vsBaseUrl}/nls/lang/${locale}.js`
}

export type RuntimeState =
  | { readonly status: 'idle' | 'loading' }
  | { readonly status: 'ready'; readonly api: MonacoApi }
  | { readonly status: 'failed'; readonly message: string }

/** 页面里只能有一份 Monaco：AMD loader 与全局 `monaco` 跨插件热重载共享。 */
const SHARED_KEY = Symbol.for('dsh-cursor-edit-ui/monaco')

function sharedLoad(): { promise?: Promise<MonacoApi> } {
  const holder = globalThis as unknown as Record<symbol, { promise?: Promise<MonacoApi> } | undefined>
  return holder[SHARED_KEY] ??= {}
}

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url, { credentials: 'same-origin' })
  if (!response.ok) throw new Error(`${url} 返回 ${String(response.status)}`)
  return response.text()
}

async function injectFetchedScript(url: string): Promise<void> {
  const source = await fetchText(url)
  const script = document.createElement('script')
  script.textContent = source
  document.head.appendChild(script)
}

function settleOrTimeout<T>(work: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { reject(new Error(message)) }, ms)
    work.then((value) => { clearTimeout(timer); resolve(value) }, (error: unknown) => {
      clearTimeout(timer)
      reject(error)
    })
  })
}

async function bootstrap(vsBaseUrl: string, locale: string | undefined): Promise<MonacoApi> {
  const existing = (globalThis as { monaco?: MonacoApi }).monaco
  if (existing !== undefined && existing.editor !== undefined) return existing
  await settleOrTimeout(injectFetchedScript(`${vsBaseUrl}/loader.js`), 10_000, `timed out loading ${vsBaseUrl}/loader.js`)
  const nlsUrl = monacoNlsUrl(vsBaseUrl, locale)
  if (nlsUrl !== undefined) {
    await settleOrTimeout(injectFetchedScript(nlsUrl), 10_000, `timed out loading ${nlsUrl}`)
  }
  const amd = (globalThis as { require?: AmdRequire }).require
  if (amd === undefined || typeof amd.config !== 'function') {
    throw new Error('Monaco loader did not install an AMD require')
  }
  // 不要在 AMD 里配 `vs/nls`：nls.messages-loader 会再 require 语言包，
  // 而 `nls/lang/*.js` 没有 define()，加载器会一直等，界面停在「正在加载编辑器」。
  amd.config(monacoAmdConfig(vsBaseUrl))
  await settleOrTimeout(new Promise<void>((resolve, reject) => {
    amd(['vs/editor/editor.main'], resolve, (error) => { reject(error instanceof Error ? error : new Error(String(error))) })
  }), 30_000, 'timed out loading vs/editor/editor.main')
  const api = (globalThis as { monaco?: MonacoApi }).monaco
  if (api === undefined) throw new Error('Monaco did not publish its namespace')
  return api
}

export class MonacoRuntime {
  #state: RuntimeState = { status: 'idle' }
  readonly #listeners = new Set<() => void>()
  readonly #vsBaseUrl: string
  readonly #locale: string | undefined
  readonly #boot: (vsBaseUrl: string, locale: string | undefined) => Promise<MonacoApi>

  constructor(
    vsBaseUrl: string,
    locale: string | undefined,
    boot: (vsBaseUrl: string, locale: string | undefined) => Promise<MonacoApi> = bootstrap,
  ) {
    this.#vsBaseUrl = vsBaseUrl
    this.#locale = locale
    this.#boot = boot
  }

  readonly getState = (): RuntimeState => this.#state

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => { this.#listeners.delete(listener) }
  }

  async load(): Promise<MonacoApi> {
    // 切会话会重订磁盘监听并再 load；已经 ready 时不能发 loading，否则编辑器会被卸掉重挂，闪一帧空内容。
    if (this.#state.status === 'ready') return this.#state.api
    const shared = sharedLoad()
    if (this.#state.status !== 'loading') this.#publish({ status: 'loading' })
    shared.promise ??= this.#boot(this.#vsBaseUrl, this.#locale)
    try {
      const api = await shared.promise
      this.#publish({ status: 'ready', api })
      return api
    } catch (error) {
      // 失败的加载不能留着，否则之后每次重试都拿到同一个 rejection。
      delete shared.promise
      this.#publish({ status: 'failed', message: error instanceof Error ? error.message : String(error) })
      throw error
    }
  }

  #publish(next: RuntimeState): void {
    this.#state = next
    for (const listener of this.#listeners) listener()
  }
}

/** dsh 的语言 id（如 `zh-CN`）换成 Monaco 消息包名；英文用内置默认，不加载语言包。 */
export function monacoLocaleFor(active: string): string | undefined {
  const lower = active.toLowerCase()
  if (lower.startsWith('zh')) return lower.includes('tw') || lower.includes('hant') ? 'zh-tw' : 'zh-cn'
  if (lower.startsWith('pt')) return 'pt-br'
  for (const locale of ['cs', 'de', 'es', 'fr', 'it', 'ja', 'ko', 'pl', 'ru', 'tr']) {
    if (lower.startsWith(locale)) return locale
  }
  return undefined
}
