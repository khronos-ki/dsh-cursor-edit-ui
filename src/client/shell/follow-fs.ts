import type { Documents } from '../editor/documents.ts'
import type { MonacoApi } from '../editor/runtime.ts'
import type { ReadOutcome } from '../editor/source.ts'
import { listPath } from '../explorer/tree.ts'
import { keyFolder, relativeKey } from '../explorer/tree-paths.ts'
import { joinRoot } from '../quote/reference.ts'
import { isMediaPath, transferMediaPlayback } from '../../shared/media.ts'
import { tabKey, type OpenTab, type WorkbenchTabs } from './tabs.ts'

export interface FollowDeps {
  readonly tabs: Pick<WorkbenchTabs, 'getSnapshot' | 'retarget' | 'close'>
  readonly documents: Pick<Documents, 'state' | 'ensure' | 'applyDiskText' | 'dispose'> & {
    readonly retarget?: Documents['retarget']
  }
  readonly read: (sessionId: string, path: string, signal: AbortSignal) => Promise<ReadOutcome>
  readonly load: () => Promise<MonacoApi>
  readonly unwatch?: (keys: readonly string[]) => void
  readonly rewatch?: () => void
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

  /** 改名 / 移动 / 删除前暂停受影响标签的文件监听，释放所在目录的句柄。 */
  pauseUnder(root: string, keys: readonly string[]): void {
    const hit = this.#under(root, keys).map(({ tab }) => tab.key)
    if (hit.length > 0) this.#deps.unwatch?.(hit)
  }

  /** 文件操作结束后按当前标签恢复监听。 */
  resume(): void {
    this.#deps.rewatch?.()
  }

  /** 改名 / 移走：按新路径重读，标签原位换过去；读不到就关掉。调用方已挡下有未保存修改的文件。 */
  async moved(root: string, from: string, to: string): Promise<void> {
    const { tabs, documents } = this.#deps
    const affected = this.#under(root, [from]).filter(({ tab }) => documents.state(tab.key)?.dirty !== true)
    if (affected.length === 0) return
    const hasText = affected.some(({ tab }) => !isMediaPath(tab.path))
    const api = hasText ? await this.#deps.load() : undefined
    for (const { tab, key } of affected) {
      const nextKey = movedKey(root, key, from, to)
      if (isMediaPath(tab.path)) {
        const nextPath = joinRoot(root, nextKey)
        transferMediaPlayback(tab.path, nextPath)
        tabs.retarget(tab.key, nextPath)
        continue
      }
      const outcome = await this.#deps.read(tab.sessionId, listPath(root, nextKey), new AbortController().signal)
      if (!outcome.ok) {
        tabs.close(tab.key)
        documents.dispose(tab.key)
        continue
      }
      const next = tabKey(tab.sessionId, outcome.absolutePath)
      if (next === tab.key) continue
      // 优先原地迁移已加载的文档与 Monaco model（光标、滚动、撤销栈不断）；未加载过再走新建流程。
      if (documents.retarget?.(tab.key, next, outcome.absolutePath, outcome.version) === true) {
        tabs.retarget(tab.key, outcome.absolutePath)
        continue
      }
      documents.ensure(next, tab.sessionId, outcome.absolutePath)
      documents.applyDiskText(next, api!, outcome.text, outcome.version, 0)
      tabs.retarget(tab.key, outcome.absolutePath)
      documents.dispose(tab.key)
    }
  }
}
