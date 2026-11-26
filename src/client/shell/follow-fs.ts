import type { Documents } from '../editor/documents.ts'
import type { MonacoApi } from '../editor/runtime.ts'
import type { ReadOutcome } from '../editor/source.ts'
import { listPath } from '../explorer/tree.ts'
import { keyFolder, relativeKey } from '../explorer/tree-paths.ts'
import { tabKey, type OpenTab, type WorkbenchTabs } from './tabs.ts'

export interface FollowDeps {
  readonly tabs: Pick<WorkbenchTabs, 'getSnapshot' | 'retarget' | 'close'>
  readonly documents: Pick<Documents, 'state' | 'ensure' | 'applyDiskText' | 'dispose'>
  readonly read: (sessionId: string, path: string, signal: AbortSignal) => Promise<ReadOutcome>
  readonly load: () => Promise<MonacoApi>
}

export interface AffectedTab {
  readonly tab: OpenTab
  /** 标签文件在树里的相对键。 */
  readonly key: string
}

/** 落在这些键（文件本身或文件夹之下）里的已打开标签。 */
export function tabsUnder(tabs: readonly OpenTab[], root: string, keys: readonly string[]): AffectedTab[] {
  const fold = keyFolder(root)
  const folded = keys.map(fold)
  const out: AffectedTab[] = []
  for (const tab of tabs) {
    const key = relativeKey(root, tab.path)
    if (key === undefined) continue
    const mine = fold(key)
    if (folded.some(base => mine === base || mine.startsWith(`${base}/`))) out.push({ tab, key })
  }
  return out
}

/** `from` 改成 `to` 后标签文件的新键；Windows 根下前缀不分大小写。 */
export function movedKey(root: string, key: string, from: string, to: string): string {
  const fold = keyFolder(root)
  return fold(key) === fold(from) ? to : `${to}${key.slice(from.length)}`
}

/** 文件栏改名、移动、删除之后，让已打开的标签跟上。 */
export class FsFollow {
  readonly #deps: FollowDeps

  constructor(deps: FollowDeps) {
    this.#deps = deps
  }

  #under(root: string, keys: readonly string[]): AffectedTab[] {
    return tabsUnder(this.#deps.tabs.getSnapshot().tabs, root, keys)
  }

  /** @returns 受影响且有未写出修改的标签名。 */
  dirtyUnder(root: string, keys: readonly string[]): string[] {
    return this.#under(root, keys).filter(({ tab }) => this.#deps.documents.state(tab.key)?.dirty === true).map(({ tab }) => tab.title)
  }

  /** @returns 受影响且有未写出修改的标签 key。 */
  unsavedKeys(root: string, keys: readonly string[]): string[] {
    return this.#under(root, keys).filter(({ tab }) => this.#deps.documents.state(tab.key)?.dirty === true).map(({ tab }) => tab.key)
  }

  /** 删掉的文件：关标签、丢掉文档（未保存的修改一并丢掉）。 */
  closeUnder(root: string, keys: readonly string[]): void {
    for (const { tab } of this.#under(root, keys)) {
      this.#deps.tabs.close(tab.key)
      this.#deps.documents.dispose(tab.key)
    }
  }

  /** 改名 / 移走：按新路径重读，标签原位换过去；读不到就关掉。调用方已挡下有未保存修改的文件。 */
  async moved(root: string, from: string, to: string): Promise<void> {
    const { tabs, documents } = this.#deps
    const affected = this.#under(root, [from]).filter(({ tab }) => documents.state(tab.key)?.dirty !== true)
    if (affected.length === 0) return
    const api = await this.#deps.load()
    for (const { tab, key } of affected) {
      const outcome = await this.#deps.read(tab.sessionId, listPath(root, movedKey(root, key, from, to)), new AbortController().signal)
      if (!outcome.ok) {
        tabs.close(tab.key)
        documents.dispose(tab.key)
        continue
      }
      const next = tabKey(tab.sessionId, outcome.absolutePath)
      if (next === tab.key) continue
      // 先备好新文档再换标签，编辑器不会落到没有文档的标签上。
      documents.ensure(next, tab.sessionId, outcome.absolutePath)
      documents.applyDiskText(next, api, outcome.text, outcome.version, 0)
      tabs.retarget(tab.key, outcome.absolutePath)
      documents.dispose(tab.key)
    }
  }
}
