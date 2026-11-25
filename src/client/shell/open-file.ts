import type { Documents } from '../editor/documents.ts'
import type { MonacoApi } from '../editor/runtime.ts'
import type { ReadOutcome } from '../editor/source.ts'
import { tabKey, type WorkbenchTabs } from './tabs.ts'

export interface OpenFileDeps {
  readonly load: () => Promise<MonacoApi>
  readonly read: (sessionId: string, path: string, signal: AbortSignal) => Promise<ReadOutcome>
  readonly documents: Pick<Documents, 'ensure' | 'applyDiskText'>
  readonly tabs: Pick<WorkbenchTabs, 'open' | 'setError'>
}

/**
 * 统一以读盘返回的绝对路径为键，同一文件不管从哪里点开都只有一个标签。
 * 干净的文件每次打开都重读磁盘；有未保存修改时不覆盖。
 */
export function createOpenFile(deps: OpenFileDeps): (sessionId: string, path: string) => Promise<void> {
  return async (sessionId, path) => {
    const controller = new AbortController()
    let api: MonacoApi
    let outcome: ReadOutcome
    try {
      [api, outcome] = await Promise.all([deps.load(), deps.read(sessionId, path, controller.signal)])
    } catch (error) {
      deps.tabs.setError(error instanceof Error ? error.message : String(error))
      return
    }
    if (!outcome.ok) {
      deps.tabs.setError(outcome.message)
      return
    }
    const key = tabKey(sessionId, outcome.absolutePath)
    const state = deps.documents.ensure(key, sessionId, outcome.absolutePath)
    if (!state.dirty) deps.documents.applyDiskText(key, api, outcome.text, outcome.version, 0)
    deps.tabs.open(sessionId, outcome.absolutePath)
  }
}
