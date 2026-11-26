import type { Autosave } from '../editor/autosave.ts'
import { isMarkdownPath } from '../editor/markdown.ts'
import { fsFailureText, type FsOutcome } from '../explorer/fs-client.ts'
import type { MenuActionLike } from '../explorer/menu.ts'
import { relativeKey, tabClipboardPath } from '../explorer/tree-paths.ts'
import type { Translate } from '../types.ts'
import type { CloseGuard } from './close-guard.ts'
import type { WorkbenchTabs } from './tabs.ts'

export const TAB_MENU_KIND = 'dsh-cursor-edit-ui.tab'

export interface TabMenuTarget {
  readonly key: string
}

export interface TabMenuDeps {
  readonly tabs: Pick<WorkbenchTabs, 'getSnapshot' | 'activate' | 'setView' | 'setError'>
  readonly guard: Pick<CloseGuard, 'request' | 'requestMany'>
  readonly autosave: Pick<Autosave, 'flush'>
  readonly clipboard: { writeText(text: string): Promise<void> }
  readonly reveal: (sessionId: string, path: string) => Promise<FsOutcome>
  readonly revealInTree: (path: string) => Promise<void>
  readonly t: Translate
}

export function tabMenuActions(deps: TabMenuDeps, target: TabMenuTarget): MenuActionLike[] {
  const { tabs, guard, autosave, clipboard, reveal, revealInTree, t } = deps
  const snap = tabs.getSnapshot()
  const index = snap.tabs.findIndex(item => item.key === target.key)
  const tab = snap.tabs[index]
  if (tab === undefined) return []

  const allKeys = snap.tabs.map(item => item.key)
  const otherKeys = allKeys.filter(key => key !== tab.key)
  const leftKeys = snap.tabs.slice(0, index).map(item => item.key)
  const rightKeys = snap.tabs.slice(index + 1).map(item => item.key)
  const inWorkspace = snap.cwd !== undefined && relativeKey(snap.cwd, tab.path) !== undefined

  const copy = async (kind: 'absolute' | 'relative'): Promise<void> => {
    try {
      await clipboard.writeText(tabClipboardPath(snap.cwd, tab.path, kind))
    } catch (error) {
      tabs.setError(t('fs.failed', { message: error instanceof Error ? error.message : String(error) }))
    }
  }

  const revealInOs = async (): Promise<void> => {
    const outcome = await reveal(tab.sessionId, tab.path)
    if (!outcome.ok) tabs.setError(fsFailureText(t, outcome.code, tab.title, outcome.message))
  }

  const actions: MenuActionLike[] = [
    { id: 'close', label: t('tabs.close'), run: () => { void guard.request(tab.key) } },
    {
      id: 'close-others',
      label: t('tabs.closeOthers'),
      disabled: otherKeys.length === 0,
      run: () => { void guard.requestMany(otherKeys) },
    },
    {
      id: 'close-left',
      label: t('tabs.closeLeft'),
      disabled: leftKeys.length === 0,
      run: () => { void guard.requestMany(leftKeys) },
    },
    {
      id: 'close-right',
      label: t('tabs.closeRight'),
      disabled: rightKeys.length === 0,
      run: () => { void guard.requestMany(rightKeys) },
    },
    { id: 'close-all', label: t('tabs.closeAll'), run: () => { void guard.requestMany(allKeys) } },
    { id: 'copy-path', label: t('menu.copyPath'), separatorBefore: true, run: () => { void copy('absolute') } },
    {
      id: 'copy-relative',
      label: t('menu.copyRelative'),
      disabled: !inWorkspace,
      run: () => { void copy('relative') },
    },
  ]

  if (isMarkdownPath(tab.path)) {
    const nextView = tab.view === 'preview' ? 'edit' : 'preview'
    actions.push({
      id: 'toggle-preview',
      label: t(tab.view === 'preview' ? 'tabs.openEdit' : 'tabs.openPreview'),
      separatorBefore: true,
      run: () => {
        if (nextView === 'preview') void autosave.flush(tab.key)
        tabs.activate(tab.key)
        tabs.setView(tab.key, nextView)
      },
    })
  }

  actions.push(
    { id: 'reveal', label: t('menu.reveal'), separatorBefore: true, run: () => { void revealInOs() } },
    {
      id: 'reveal-in-tree',
      label: t('tabs.revealInTree'),
      disabled: !inWorkspace,
      run: () => { void revealInTree(tab.path) },
    },
  )

  return actions
}
