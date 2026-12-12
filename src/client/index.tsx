import type { Context } from '@deepseek-ai/cordis'
import { DEFAULT_EDITOR_CONFIG } from '../shared/editor-config.ts'
import { ASSET_PREFIX, PLUGIN_NAME } from '../shared/protocol.ts'
import { AppearanceStore, dshTextFont } from './editor/appearance.ts'
import { Autosave } from './editor/autosave.ts'
import { Documents } from './editor/documents.ts'
import { ExternalWatch } from './editor/external-watch.ts'
import { createForwardBody } from './editor/forward.tsx'
import { saveDocument, type SaveDeps } from './editor/save.ts'
import { ExplorerController } from './explorer/controller.ts'
import { createFileTree } from './explorer/FileTree.tsx'
import { fsCall, revealCall } from './explorer/fs-client.ts'
import { bindMenuDismiss, MENU_KIND, menuActions, type ContextMenusLike } from './explorer/menu.ts'
import { MonacoRuntime, monacoLocaleFor, type MonacoApi } from './editor/runtime.ts'
import { applyEditorTheme } from './editor/theme.ts'
import { readText, writeText, type ReadOutcome } from './editor/source.ts'
import { createWorkbenchEditor } from './editor/WorkbenchEditor.tsx'
import { en, LOCALE_NAMESPACE, zh } from './locales.ts'
import { installOverlayVars } from './overlay-vars.ts'
import { QuoteFeature } from './quote/feature.ts'
import { ReviewFeature } from './review/feature.ts'
import { bindEditorConfig, resetEditorConfig, type ConfigFormsLike } from './settings/config-form.ts'
import { SettingsDraft } from './settings/settings-draft.ts'
import { createSettingsPage } from './settings/SettingsPage.tsx'
import { CloseGuard } from './shell/close-guard.ts'
import { CodeUiNotice, codeUiRegistered } from './shell/code-ui-notice.ts'
import {
  isOurUninstall,
  listenPagehide,
  UNINSTALL_POLL_MS,
  UNINSTALL_POLL_TRIES,
  waitUntilGone,
} from './shell/habits.ts'
import { LayoutStore, whileCreator } from './shell/layout.ts'
import { watchCurrentFile } from './shell/current-file.ts'
import { CurrentSession } from './shell/current-session.ts'
import { createModeBar } from './shell/ModeBar.tsx'
import { FsFollow } from './shell/follow-fs.ts'
import { claimCreatorOpen } from './shell/claim-open.ts'
import { SessionInherit, type SidebarInherit } from './shell/inherit-session.ts'
import { createOpenFile } from './shell/open-file.ts'
import { installOpenIntercept, type SidebarOpenLike } from './shell/open-intercept.ts'
import { createSessionWatch } from './shell/SessionWatch.tsx'
import { installShellStyles } from './shell/styles.ts'
import { TAB_MENU_KIND, tabMenuActions, type TabMenuTarget } from './shell/tab-menu.ts'
import { WorkbenchTabs } from './shell/tabs.ts'
import { TEXT_EXTENSIONS } from './shell/text-files.ts'
import { createWorkbench } from './shell/Workbench.tsx'
import { installStyles } from './styles.ts'
import type { PlatformContext } from './types.ts'

export const name = PLUGIN_NAME

export const inject = ['slots', 'locale', 'theme', 'documentPreviews', 'remote', 'remote.workspaceFiles', 'remote.pluginManager', 'connection']

/** 文档预览注册表里的实现 id，也是 `sidebar.right.tab.document` 插槽的键。 */
const VIEWER_ID = `${PLUGIN_NAME}/editor`

export function apply(ctx: Context): void {
  const platform = ctx as unknown as PlatformContext
  const t = platform.locale.bind(LOCALE_NAMESPACE)
  const documents = new Documents()
  const runtime = new MonacoRuntime(ASSET_PREFIX.slice(0, -1), monacoLocaleFor(platform.locale.getLocale().active))
  const applyTheme = (api: MonacoApi): string =>
    applyEditorTheme(api, platform.theme.getTheme().active.colorScheme)
  const appearance = new AppearanceStore(DEFAULT_EDITOR_CONFIG, dshTextFont(platform.theme.getTheme()))

  platform.effect(installStyles, 'dsh-cursor-edit-ui: styles')
  platform.effect(() => platform.locale.register(LOCALE_NAMESPACE, { zh, en }), 'dsh-cursor-edit-ui: dictionaries')

  const layout = new LayoutStore()
  platform.effect(() => whileCreator(layout, installOverlayVars), 'dsh-cursor-edit-ui: overlay vars while creator UI')
  const session = new CurrentSession()
  const tabs = new WorkbenchTabs()
  const read = (sessionId: string, path: string, signal: AbortSignal): Promise<ReadOutcome> =>
    readText(platform.remote.workspaceFiles, t, sessionId, path, signal)
  const openFile = createOpenFile({ load: () => runtime.load(), read, documents, tabs, readFailed: t('error.readFailed') })
  const sessionInherit = new SessionInherit()
  let sidebar: SidebarInherit | undefined
  platform.inject(['sidebarRight'], (scope) => {
    const sidebarRight = (scope as unknown as { readonly sidebarRight: SidebarOpenLike & SidebarInherit }).sidebarRight
    sidebar = sidebarRight
    scope.effect(() => whileCreator(layout, () => installOpenIntercept(
      sidebarRight,
      address => claimCreatorOpen(address, session.getSnapshot()),
      (sessionId, path) => { void openFile(sessionId, path) },
    )), 'dsh-cursor-edit-ui: file open while creator UI')
    scope.effect(() => () => { if (sidebar === sidebarRight) sidebar = undefined }, 'dsh-cursor-edit-ui: drop sidebar inherit')
  })
  const saveDeps: SaveDeps = { documents, logger: platform.logger, write: request => writeText(platform.connection, t, request) }
  const autosave = new Autosave({ documents, save: key => saveDocument(saveDeps, key, false) })
  platform.effect(() => autosave.watch(), 'dsh-cursor-edit-ui: autosave')
  platform.effect(() => autosave.bindTabs(tabs), 'dsh-cursor-edit-ui: autosave flush on tab switch')
  const guard = new CloseGuard({ save: key => autosave.flush(key), documents, tabs })
  const quote = new QuoteFeature({ platform, t, tabs, documents, layout, openFile })
  quote.register()
  platform.effect(() => watchCurrentFile({
    layout,
    tabs,
    session,
    connection: platform.connection,
    locale: () => platform.locale.getLocale().active,
    logger: platform.logger,
  }), 'dsh-cursor-edit-ui: current displayed file')
  const review = new ReviewFeature({
    platform,
    t,
    tabs,
    documents,
    layout,
    session,
    read,
    write: request => writeText(platform.connection, t, request),
    openFile,
    save: key => saveDocument(saveDeps, key, false),
  })
  review.register()
  let contextMenus: ContextMenusLike | undefined
  const Editor = createWorkbenchEditor({
    ...saveDeps, runtime, tabs, guard, autosave, t, applyTheme, appearance, files: platform.remote.workspaceFiles,
    reopen: (sessionId, path) => { void openFile(sessionId, path) },
    quote,
    review,
    openTabMenu: (key, point) => { contextMenus?.open<TabMenuTarget>({ kind: TAB_MENU_KIND, value: { key } }, point) },
  })
  const watch = new ExternalWatch({
    changes: (sessionId, path, signal) => platform.remote.workspaceFiles.changes(sessionId, path, signal),
    read, load: () => runtime.load(), documents, logger: platform.logger,
    onAbsent: (tab) => {
      const wasActive = tabs.getSnapshot().active === tab.key
      review.pending.drop(tab.sessionId, tab.path)
      tabs.close(tab.key)
      documents.dispose(tab.key)
      if (wasActive && tabs.getSnapshot().active === undefined) tabs.showMissing()
    },
  })
  const watched = () => tabs.getSnapshot().tabs.filter(tab => documents.state(tab.key) !== undefined)
  platform.effect(() => {
    watch.sync(watched())
    const stop = tabs.subscribe(() => { watch.sync(watched()) })
    return () => { stop(); watch.dispose() }
  }, 'dsh-cursor-edit-ui: external changes of open tabs')
  const follow = new FsFollow({
    tabs,
    documents,
    read,
    load: () => runtime.load(),
    unwatch: keys => { watch.drop(keys) },
    rewatch: () => { watch.sync(watched()) },
  })
  const clipboard = { writeText: (text: string) => navigator.clipboard.writeText(text) }
  const reveal = (sessionId: string, path: string) => revealCall(platform.connection, sessionId, path)
  const explorer = new ExplorerController({
    list: (sessionId, path, signal) => platform.remote.workspaceFiles.list(sessionId, path, signal),
    fs: call => fsCall(platform.connection, call),
    follow,
    flush: keys => autosave.flushAll(keys),
    open: (sessionId, path) => { void openFile(sessionId, path) },
    clipboard,
    reveal,
    t,
    changes: (sessionId, path, signal) => platform.remote.workspaceFiles.changes(sessionId, path, signal),
    logger: platform.logger,
  })
  platform.inject(['contextMenus'], (scope) => {
    const menus = (scope as unknown as { readonly contextMenus: ContextMenusLike }).contextMenus
    scope.effect(() => {
      contextMenus = menus
      const unregisterExplorer = menus.register({
        id: 'dsh-cursor-edit-ui.explorer.actions',
        target: MENU_KIND,
        order: 100,
        resolve: target => menuActions(explorer, t, target),
      })
      const unregisterTab = menus.register<TabMenuTarget>({
        id: 'dsh-cursor-edit-ui.tab.actions',
        target: TAB_MENU_KIND,
        order: 100,
        resolve: target => tabMenuActions({
          tabs,
          guard,
          autosave,
          clipboard,
          reveal,
          revealInTree: path => explorer.revealInTree(path),
          t,
        }, target),
      })
      const unbindDismiss = bindMenuDismiss(() => { menus.close() })
      return () => { unbindDismiss(); unregisterTab(); unregisterExplorer(); contextMenus = undefined }
    }, 'dsh-cursor-edit-ui: context menus')
  })
  const FileTree = createFileTree({
    controller: explorer,
    tabs,
    t,
    openMenu: (target, point) => { contextMenus?.open({ kind: MENU_KIND, value: target }, point) },
    addFilesToChat: (sessionId, items) => { quote.addFiles(sessionId, items) },
  })
  platform.effect(installShellStyles, 'dsh-cursor-edit-ui: shell styles')
  // 进入 creator UI 时读一次插槽注册表；之后只跟 dsh 的注册变化通知，不碰 dsh 的 DOM。
  const codeUi = new CodeUiNotice(() => codeUiRegistered(platform.slots.entries('shell.overlay')))
  platform.effect(() => whileCreator(layout, () => {
    codeUi.check()
    return platform.slots.subscribe('shell.overlay', () => { codeUi.check() })
  }), 'dsh-cursor-edit-ui: code UI coexistence while creator UI')
  platform.effect(() => platform.slots.inject('conversation.input.overlay', () => platform.slots.register(
    { name: 'conversation.input.overlay', id: 'creator-ui-mode-toggle', order: 50, label: t('creator.bar') },
    createModeBar(layout, t),
  )), 'dsh-cursor-edit-ui: mode toggle')
  platform.effect(() => platform.slots.inject('shell.overlay', () => platform.slots.register(
    { name: 'shell.overlay', id: 'creator-ui-workbench', order: 10, label: t('creator.mode.creator') },
    createWorkbench(layout, t, {
      session,
      editor: <Editor />,
      explorer: (sessionId, root) => <FileTree sessionId={sessionId} root={root} />,
      onSession: (sessionId, meta) => {
        guard.dismiss()
        sessionInherit.apply({ sessionId, ...meta }, tabs, {
          openFile: (id, path) => openFile(id, path),
          creator: layout.getSnapshot().mode === 'creator',
          ...(sidebar === undefined ? {} : { sidebar }),
        })
        for (const tab of tabs.getSnapshot().tabs) documents.update(tab.key, { sessionId: tab.sessionId })
      },
      codeUi,
    }),
  )), 'dsh-cursor-edit-ui: workbench')
  platform.effect(() => platform.slots.inject('conversation.input.overlay', () => platform.slots.register(
    { name: 'conversation.input.overlay', id: 'creator-ui-session-watch', order: 999, label: '' },
    createSessionWatch(session, quote.reportInput),
  )), 'dsh-cursor-edit-ui: session watch')

  const ForwardBody = createForwardBody(
    (sessionId, path) => { void openFile(sessionId, path) },
    () => { tabs.showMissing() },
    t,
  )
  platform.effect(() => whileCreator(layout, () => {
    const claim = platform.documentPreviews.register({
      id: VIEWER_ID,
      extensions: TEXT_EXTENSIONS,
      priority: 'extension',
      title: () => t('viewer.title'),
      loading: 'renderer',
      wrap: true,
    })
    const body = platform.slots.inject('sidebar.right.tab.document', () => platform.slots.register(
      { name: 'sidebar.right.tab.document', key: VIEWER_ID, locale: LOCALE_NAMESPACE },
      ForwardBody,
    ))
    return () => { body(); claim() }
  }), 'dsh-cursor-edit-ui: forward while creator UI')

  platform.effect(() => platform.on('theme/change', () => {
    appearance.setDshFont(dshTextFont(platform.theme.getTheme()))
    const state = runtime.getState()
    if (state.status === 'ready') applyTheme(state.api)
  }), 'dsh-cursor-edit-ui: theme sync')

  // 设置命名空间是后台条目 id，插件页详情的键是包名；两者都等于 PLUGIN_NAME。
  // configForms 缺席时编辑器用默认值照常工作。
  let resetSettings: (() => void) | undefined
  platform.inject(['configForms'], (scope) => {
    const forms = (scope as unknown as { readonly configForms: ConfigFormsLike }).configForms
    const form = forms.get(PLUGIN_NAME)
    resetSettings = () => { void resetEditorConfig(form) }
    scope.effect(() => bindEditorConfig(form, (config) => { appearance.setConfig(config) }), 'dsh-cursor-edit-ui: editor settings')
    const draft = new SettingsDraft(form)
    scope.effect(() => () => { draft.dispose() }, 'dsh-cursor-edit-ui: settings draft')
    const SettingsPage = createSettingsPage(draft, t)
    scope.effect(() => forms.whileServed([PLUGIN_NAME], () => scope.slots.inject('plugins.bundle.config', () => scope.slots.register(
      { name: 'plugins.bundle.config', key: PLUGIN_NAME, label: PLUGIN_NAME, locale: LOCALE_NAMESPACE },
      SettingsPage,
    ))), 'dsh-cursor-edit-ui: plugins page settings')
  })

  platform.effect(() => {
    const ended = listenPagehide(globalThis)
    let removing = false
    const forget = (): void => {
      layout.forget()
      resetSettings?.()
    }
    const stopOp = platform.remote.$on?.('plugin-manager/operation', (operation) => {
      if (!isOurUninstall(operation, PLUGIN_NAME)) return
      removing = true
      forget()
    })
    return () => {
      if (ended()) {
        stopOp?.()
        return
      }
      if (removing) {
        stopOp?.()
        return
      }
      const manager = platform.remote.pluginManager
      if (manager === undefined) return
      void waitUntilGone({
        stillInstalled: async () => (await manager.listBundles()).some(item => item.name === PLUGIN_NAME && item.installed),
        wait: ms => new Promise(resolve => { setTimeout(resolve, ms) }),
        delayMs: UNINSTALL_POLL_MS,
        tries: UNINSTALL_POLL_TRIES,
      }).then(gone => {
        if (gone) forget()
      })
    }
  }, 'dsh-cursor-edit-ui: forget habits on uninstall')

  // Monaco 全页共享：卸载时必须释放 model，否则重新启用插件后会撞上重复 URI。
  platform.effect(() => () => { documents.disposeAll() }, 'dsh-cursor-edit-ui: model cleanup')
}
