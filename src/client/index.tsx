import type { Context } from '@deepseek-ai/cordis'
import { ASSET_PREFIX, PLUGIN_NAME } from '../shared/protocol.ts'
import { Documents } from './editor/documents.ts'
import { createEditorBody } from './editor/EditorBody.tsx'
import { createFileTree } from './explorer/FileTree.tsx'
import { MonacoRuntime, monacoLocaleFor } from './editor/runtime.ts'
import { readText, writeText, type ReadOutcome } from './editor/source.ts'
import { createWorkbenchEditor } from './editor/WorkbenchEditor.tsx'
import { en, LOCALE_NAMESPACE, zh } from './locales.ts'
import { installOverlayVars } from './overlay-vars.ts'
import { LayoutStore } from './shell/layout.ts'
import { CurrentSession } from './shell/current-session.ts'
import { createModeBar } from './shell/ModeBar.tsx'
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
  void runtime.load().catch((error: unknown) => {
    platform.logger.warn('dsh-cursor-edit-ui: 编辑器加载失败（%s），检查 /dsh-cursor-edit-ui/vs/ 是否能返回 loader.js',
      error instanceof Error ? error.message : String(error))
  })

  platform.effect(installStyles, 'dsh-cursor-edit-ui: styles')
  platform.effect(installOverlayVars, 'dsh-cursor-edit-ui: overlay vars')
  platform.effect(() => platform.locale.register(LOCALE_NAMESPACE, { zh, en }), 'dsh-cursor-edit-ui: dictionaries')

  const layout = new LayoutStore()
  const session = new CurrentSession()
  const tabs = new WorkbenchTabs()
  const read = (sessionId: string, path: string, signal: AbortSignal): Promise<ReadOutcome> =>
    readText(platform.remote.workspaceFiles, t, sessionId, path, signal)
  const openFile = createOpenFile({ load: () => runtime.load(), read, documents, tabs })
  const Editor = createWorkbenchEditor({
    documents, runtime, tabs, t, themeId, wrap: true, logger: platform.logger,
    write: request => writeText(platform.connection, t, request),
    reopen: (sessionId, path) => { void openFile(sessionId, path) },
  })
  const FileTree = createFileTree({
    files: platform.remote.workspaceFiles,
    t,
    onOpen: (sessionId, path) => { void openFile(sessionId, path) },
  })
  platform.effect(installShellStyles, 'dsh-cursor-edit-ui: shell styles')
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
      onSession: (sessionId) => { tabs.setSession(sessionId) },
    }),
  )), 'dsh-cursor-edit-ui: workbench')
  platform.effect(() => platform.slots.inject('conversation.input.overlay', () => platform.slots.register(
    { name: 'conversation.input.overlay', id: 'creator-ui-session-watch', order: 999, label: '' },
    createSessionWatch(session),
  )), 'dsh-cursor-edit-ui: session watch')

  platform.effect(() => platform.documentPreviews.register({
    id: VIEWER_ID,
    extensions: TEXT_EXTENSIONS,
    priority: 'extension',
    title: () => t('viewer.title'),
    loading: 'renderer',
    wrap: true,
  }), 'dsh-cursor-edit-ui: document claim')

  platform.effect(() => platform.slots.inject('sidebar.right.tab.document', () => platform.slots.register(
    { name: 'sidebar.right.tab.document', key: VIEWER_ID, locale: LOCALE_NAMESPACE },
    createEditorBody({
      documents,
      runtime,
      t,
      logger: platform.logger,
      read,
      write: request => writeText(platform.connection, t, request),
      themeId,
    }),
  )), 'dsh-cursor-edit-ui: editor body')

  platform.effect(() => platform.on('theme/change', () => {
    const state = runtime.getState()
    if (state.status === 'ready') state.api.editor.setTheme(themeId())
  }), 'dsh-cursor-edit-ui: theme sync')

  // Monaco 全页共享：卸载时必须释放 model，否则重新启用插件后会撞上重复 URI。
  platform.effect(() => () => { documents.disposeAll() }, 'dsh-cursor-edit-ui: model cleanup')
}
