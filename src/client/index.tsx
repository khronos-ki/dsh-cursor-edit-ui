import type { Context } from '@deepseek-ai/cordis'
import { DEFAULT_EDITOR_CONFIG } from '../shared/editor-config.ts'
import { ASSET_PREFIX, PLUGIN_NAME } from '../shared/protocol.ts'
import { AppearanceStore, dshTextFont } from './editor/appearance.ts'
import { Documents } from './editor/documents.ts'
import { ExternalWatch } from './editor/external-watch.ts'
import { createForwardBody } from './editor/forward.tsx'
import { saveDocument, type SaveDeps } from './editor/save.ts'
import { ExplorerController } from './explorer/controller.ts'
import { createFileTree } from './explorer/FileTree.tsx'
import { fsCall } from './explorer/fs-client.ts'
import { MENU_KIND, menuActions, type ContextMenusLike } from './explorer/menu.ts'
import { ExplorerPrefs } from './explorer/prefs.ts'
import { MonacoRuntime, monacoLocaleFor } from './editor/runtime.ts'
import { readText, writeText, type ReadOutcome } from './editor/source.ts'
import { createWorkbenchEditor } from './editor/WorkbenchEditor.tsx'
import { en, LOCALE_NAMESPACE, zh } from './locales.ts'
import { installOverlayVars } from './overlay-vars.ts'
import { QuoteFeature } from './quote/feature.ts'
import { ReviewFeature } from './review/feature.ts'
import { bindEditorConfig, type ConfigFormsLike } from './settings/config-form.ts'
import { SettingsDraft } from './settings/settings-draft.ts'
import { createSettingsPage } from './settings/SettingsPage.tsx'
import { CloseGuard } from './shell/close-guard.ts'
import { CodeUiNotice, codeUiRegistered } from './shell/code-ui-notice.ts'
import { LayoutStore, whileCreator } from './shell/layout.ts'
import { CurrentSession } from './shell/current-session.ts'
import { createModeBar } from './shell/ModeBar.tsx'
import { FsFollow } from './shell/follow-fs.ts'
import { createOpenFile } from './shell/open-file.ts'
import { createSessionWatch } from './shell/SessionWatch.tsx'
import { installShellStyles } from './shell/styles.ts'
import { WorkbenchTabs } from './shell/tabs.ts'
import { createWorkbench } from './shell/Workbench.tsx'
import { installStyles } from './styles.ts'
import type { PlatformContext } from './types.ts'

export const name = PLUGIN_NAME

export const inject = ['slots', 'locale', 'theme', 'documentPreviews', 'remote', 'remote.workspaceFiles', 'connection']

/** 文档预览注册表里的实现 id，也是 `sidebar.right.tab.document` 插槽的键。 */
const VIEWER_ID = `${PLUGIN_NAME}/editor`

/** 任意文本。HTML / CSV / SVG 的 dsh 预览仍在下拉里，不独占。图片、PDF、Office 不注册。 */
const TEXT_EXTENSIONS = [
  'md', 'markdown', 'mdx', 'txt', 'text', 'log',
  'html', 'htm', 'xhtml', 'svg', 'csv', 'tsv',
  'json', 'jsonc', 'json5', 'yaml', 'yml', 'toml', 'ini', 'cfg', 'conf', 'env', 'properties',
  'xml', 'css', 'scss', 'less',
  'js', 'mjs', 'cjs', 'jsx', 'ts', 'mts', 'cts', 'tsx',
  'vue', 'svelte', 'astro',
  'py', 'go', 'rs', 'java', 'kt', 'c', 'h', 'cc', 'cpp', 'hpp', 'cs', 'rb', 'php', 'lua', 'swift', 'dart',
  'sh', 'bash', 'zsh', 'ps1', 'bat', 'cmd', 'sql', 'graphql', 'proto', 'dockerfile', 'gitignore',
]

export function apply(ctx: Context): void {
  const platform = ctx as unknown as PlatformContext
  const t = platform.locale.bind(LOCALE_NAMESPACE)
  const documents = new Documents()
  const runtime = new MonacoRuntime(ASSET_PREFIX.slice(0, -1), monacoLocaleFor(platform.locale.getLocale().active))
  const themeId = (): string => platform.theme.getTheme().active.colorScheme === 'dark' ? 'vs-dark' : 'vs'
  const appearance = new AppearanceStore(DEFAULT_EDITOR_CONFIG, dshTextFont(platform.theme.getTheme()))

  platform.effect(installStyles, 'dsh-cursor-edit-ui: styles')
  platform.effect(() => platform.locale.register(LOCALE_NAMESPACE, { zh, en }), 'dsh-cursor-edit-ui: dictionaries')

  const layout = new LayoutStore()
  platform.effect(() => whileCreator(layout, installOverlayVars), 'dsh-cursor-edit-ui: overlay vars while creator UI')
  const session = new CurrentSession()
  const tabs = new WorkbenchTabs()
  const read = (sessionId: string, path: string, signal: AbortSignal): Promise<ReadOutcome> =>
    readText(platform.remote.workspaceFiles, t, sessionId, path, signal)
  const openFile = createOpenFile({ load: () => runtime.load(), read, documents, tabs })
  const saveDeps: SaveDeps = { documents, logger: platform.logger, write: request => writeText(platform.connection, t, request) }
  const guard = new CloseGuard({ save: key => saveDocument(saveDeps, key, false), documents, tabs })
  const quote = new QuoteFeature({ platform, t, tabs, documents, layout, openFile })
  quote.register()
  const review = new ReviewFeature({ platform, t, tabs, documents, read, openFile, save: key => saveDocument(saveDeps, key, false) })
  review.register()
  const Editor = createWorkbenchEditor({
    ...saveDeps, runtime, tabs, guard, t, themeId, appearance, read, files: platform.remote.workspaceFiles,
    reopen: (sessionId, path) => { void openFile(sessionId, path) },
    quote,
    review,
  })
  platform.effect(() => {
    const watch = new ExternalWatch({
      changes: (sessionId, path, signal) => platform.remote.workspaceFiles.changes(sessionId, path, signal),
      read, load: () => runtime.load(), documents, logger: platform.logger,
    })
    watch.sync(tabs.getSnapshot().tabs)
    const stop = tabs.subscribe(() => { watch.sync(tabs.getSnapshot().tabs) })
    return () => { stop(); watch.dispose() }
  }, 'dsh-cursor-edit-ui: external changes of open tabs')
  const follow = new FsFollow({ tabs, documents, read, load: () => runtime.load() })
  const explorer = new ExplorerController({
    list: (sessionId, path, signal) => platform.remote.workspaceFiles.list(sessionId, path, signal),
    fs: call => fsCall(platform.connection, call),
    follow,
    open: (sessionId, path) => { void openFile(sessionId, path) },
    t,
  })
  let contextMenus: ContextMenusLike | undefined
  platform.inject(['contextMenus'], (scope) => {
    const menus = (scope as unknown as { readonly contextMenus: ContextMenusLike }).contextMenus
    scope.effect(() => {
      contextMenus = menus
      const unregister = menus.register({
        id: 'dsh-cursor-edit-ui.explorer.actions',
        target: MENU_KIND,
        order: 100,
        resolve: target => menuActions(explorer, t, target),
      })
      return () => { unregister(); contextMenus = undefined }
    }, 'dsh-cursor-edit-ui: explorer context menu')
  })
  const FileTree = createFileTree({
    controller: explorer,
    prefs: new ExplorerPrefs(),
    tabs,
    documents,
    t,
    openMenu: (target, point) => { contextMenus?.open({ kind: MENU_KIND, value: target }, point) },
  })
  platform.effect(installShellStyles, 'dsh-cursor-edit-ui: shell styles')
  // 进入 creator UI 时读一次插槽注册表；之后只跟 dsh 的注册变化通知，不碰 dsh 的 DOM。
  const codeUi = new CodeUiNotice(() => codeUiRegistered(platform.slots.entries('shell.overlay')))
  platform.effect(() => whileCreator(layout, () => {
    codeUi.check()
    return platform.slots.subscribe('shell.overlay', () => { codeUi.check() })
  }), 'dsh-cursor-edit-ui: code UI coexistence while creator UI')
  platform.effect(() => platform.slots.inject('shell.overlay', () => platform.slots.register(
    { name: 'shell.overlay', id: 'creator-ui-mode-bar', order: 5, label: t('creator.bar') },
    createModeBar(layout, t),
  )), 'dsh-cursor-edit-ui: mode bar')
  platform.effect(() => platform.slots.inject('shell.overlay', () => platform.slots.register(
    { name: 'shell.overlay', id: 'creator-ui-workbench', order: 10, label: 'creator UI' },
    createWorkbench(layout, t, {
      session,
      editor: <Editor />,
      explorer: (sessionId, root) => <FileTree sessionId={sessionId} root={root} />,
      onSession: (sessionId) => { guard.dismiss(); tabs.setSession(sessionId) },
      codeUi,
    }),
  )), 'dsh-cursor-edit-ui: workbench')
  platform.effect(() => platform.slots.inject('conversation.input.overlay', () => platform.slots.register(
    { name: 'conversation.input.overlay', id: 'creator-ui-session-watch', order: 999, label: '' },
    createSessionWatch(session, quote.reportInput),
  )), 'dsh-cursor-edit-ui: session watch')

  const ForwardBody = createForwardBody((sessionId, path) => { void openFile(sessionId, path) }, t)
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
    if (state.status === 'ready') state.api.editor.setTheme(themeId())
  }), 'dsh-cursor-edit-ui: theme sync')

  // 设置命名空间是后台条目 id，插件页详情的键是包名；两者都等于 PLUGIN_NAME。
  // configForms 缺席时编辑器用默认值照常工作。
  platform.inject(['configForms'], (scope) => {
    const forms = (scope as unknown as { readonly configForms: ConfigFormsLike }).configForms
    const form = forms.get(PLUGIN_NAME)
    scope.effect(() => bindEditorConfig(form, (config) => { appearance.setConfig(config) }), 'dsh-cursor-edit-ui: editor settings')
    const draft = new SettingsDraft(form)
    scope.effect(() => () => { draft.dispose() }, 'dsh-cursor-edit-ui: settings draft')
    const SettingsPage = createSettingsPage(draft, t)
    scope.effect(() => forms.whileServed([PLUGIN_NAME], () => scope.slots.inject('plugins.bundle.config', () => scope.slots.register(
      { name: 'plugins.bundle.config', key: PLUGIN_NAME, label: PLUGIN_NAME, locale: LOCALE_NAMESPACE },
      SettingsPage,
    ))), 'dsh-cursor-edit-ui: plugins page settings')
  })

  // Monaco 全页共享：卸载时必须释放 model，否则重新启用插件后会撞上重复 URI。
  platform.effect(() => () => { documents.disposeAll() }, 'dsh-cursor-edit-ui: model cleanup')
}
