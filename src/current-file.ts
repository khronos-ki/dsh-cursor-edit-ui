import * as nodePath from 'node:path'
import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'
import type { HostServices, PromptAssemblyContext, SessionsLike, SystemPromptLike } from './host-types.ts'
import { currentFilePrompt } from './shared/current-file.ts'
import { containedPath } from './shared/paths.ts'
import { parseCurrentRequest } from './shared/protocol.ts'

export const CURRENT_FILE_SECTION = 'dsh-cursor-edit-ui.current-file'
export const CURRENT_FILE_ORDER = 2940

function normalizeCwd(cwd: string): string {
  return cwd.replaceAll('\\', '/').replace(/\/+$/u, '')
}

export class CurrentFileStore {
  readonly #byCwd = new Map<string, { readonly relative: string; readonly locale: string }>()

  set(cwd: string, relative: string, locale: string): void {
    this.#byCwd.set(normalizeCwd(cwd), { relative: relative.replaceAll('\\', '/'), locale })
  }

  clear(cwd: string): void {
    this.#byCwd.delete(normalizeCwd(cwd))
  }

  get(cwd: string | undefined): { readonly relative: string; readonly locale: string } | undefined {
    if (cwd === undefined || cwd === '') return undefined
    return this.#byCwd.get(normalizeCwd(cwd))
  }
}

export function promptForAssembly(store: CurrentFileStore, cwd: string | undefined): string {
  const entry = store.get(cwd)
  if (entry === undefined) return ''
  return currentFilePrompt(entry.relative, entry.locale === '' ? 'zh' : entry.locale)
}

export function assemblyCwd(context: PromptAssemblyContext, sessions: SessionsLike): string | undefined {
  const header = context.agent?.session?.header ?? context.scope?.session?.header
  if (header?.cwd !== undefined && header.cwd !== '') return header.cwd
  const id = header?.id
  if (id === undefined || id === '') return undefined
  return sessions.get(id)?.header.cwd
}

export function registerCurrentFileSection(
  systemPrompt: SystemPromptLike,
  store: CurrentFileStore,
  sessions: SessionsLike,
): () => void {
  if (typeof systemPrompt.section !== 'function') return () => {}
  return systemPrompt.section({
    name: CURRENT_FILE_SECTION,
    order: CURRENT_FILE_ORDER,
    interpolate: false,
    text: (context) => promptForAssembly(store, assemblyCwd(context, sessions)),
  })
}

export async function applyCurrentFile(
  services: HostServices,
  store: CurrentFileStore,
  args: unknown,
): Promise<void> {
  const parsed = parseCurrentRequest(args)
  if (!parsed.ok) throw new RemoteError('bad-request', parsed.message, {})
  const { sessionId, relative, locale } = parsed.value
  const session = services.sessions.get(sessionId)
  const cwd = session?.header.cwd
  if (session === undefined || cwd === undefined) {
    throw new RemoteError('bad-request', `session "${sessionId}" is not live or has no working directory`, {})
  }
  if (relative === '') {
    store.clear(cwd)
    return
  }
  if (containedPath(cwd, relative, nodePath) === undefined) {
    throw new RemoteError('sandbox', `"${relative}" is outside the session working directory`, {})
  }
  store.set(cwd, relative, locale)
}
