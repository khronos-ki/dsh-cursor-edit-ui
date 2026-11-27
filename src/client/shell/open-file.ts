import type { Documents } from '../editor/documents.ts'
import type { MonacoApi } from '../editor/runtime.ts'
import { isMissingRead, type ReadOutcome } from '../editor/source.ts'
import { joinRoot } from '../quote/reference.ts'
import { isMediaPath } from '../../shared/media.ts'
import { tabKey, type WorkbenchTabs } from './tabs.ts'
import { isTextPath } from './text-files.ts'

export interface OpenFileDeps {
  readonly load: () => Promise<MonacoApi>
  readonly read: (sessionId: string, path: string, signal: AbortSignal) => Promise<ReadOutcome>
  readonly documents: Pick<Documents, 'ensure' | 'applyDiskText' | 'dispose'>
  readonly tabs: Pick<WorkbenchTabs, 'open' | 'setError' | 'showMissing' | 'showNotText' | 'close' | 'getSnapshot'>
  /** 读失败给界面的统一文案，不带路径或底层原因。 */
  readonly readFailed: string
}

function foldPath(path: string): string {
  const normalized = path.replaceAll('\\', '/').replace(/\/+$/u, '')
  return /^[a-z]:/iu.test(normalized) ? normalized.toLowerCase() : normalized
}

/** 对话里的相对路径和标签上的绝对路径算同一个文件。 */
export function sameOpenPath(tabPath: string, requested: string): boolean {
  const left = foldPath(tabPath)
  const right = foldPath(requested)
  return left === right || left.endsWith(`/${right}`) || right.endsWith(`/${left}`)
}

function dropMissing(deps: OpenFileDeps, path: string): void {
  for (const tab of [...deps.tabs.getSnapshot().tabs]) {
    if (!sameOpenPath(tab.path, path)) continue
    deps.tabs.close(tab.key)
    deps.documents.dispose(tab.key)
  }
  deps.tabs.showMissing()
}

/**
 * 统一以读盘返回的绝对路径为键，同一文件不管从哪里点开都只有一个标签。
 * 干净的文件每次打开都重读磁盘；有未保存修改时不覆盖。
 * @returns 标签 key；读失败时 `undefined`（错误已报到标签栏；不存在则进入缺失空状态）。
 */
export function createOpenFile(deps: OpenFileDeps): (sessionId: string, path: string) => Promise<string | undefined> {
  return async (sessionId, path) => {
    if (isMediaPath(path)) {
      const absolute = joinRoot(deps.tabs.getSnapshot().cwd, path)
      deps.tabs.open(sessionId, absolute)
      return tabKey(sessionId, absolute)
    }
    if (!isTextPath(path)) {
      deps.tabs.showNotText()
      return undefined
    }
    const controller = new AbortController()
    let api: MonacoApi
    let outcome: ReadOutcome
    try {
      [api, outcome] = await Promise.all([deps.load(), deps.read(sessionId, path, controller.signal)])
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      if (isMissingRead(undefined, message)) {
        dropMissing(deps, path)
        return undefined
      }
      deps.tabs.setError(deps.readFailed)
      return undefined
    }
    if (!outcome.ok) {
      if (outcome.code === 'not-found' || isMissingRead(outcome.code, outcome.message)) {
        dropMissing(deps, path)
        return undefined
      }
      if (outcome.code === 'not-text') {
        deps.tabs.showNotText()
        return undefined
      }
      deps.tabs.setError(deps.readFailed)
      return undefined
    }
    const key = tabKey(sessionId, outcome.absolutePath)
    const state = deps.documents.ensure(key, sessionId, outcome.absolutePath)
    if (!state.dirty) deps.documents.applyDiskText(key, api, outcome.text, outcome.version, 0)
    deps.tabs.open(sessionId, outcome.absolutePath)
    return key
  }
}
