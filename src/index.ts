import type { Context } from '@deepseek-ai/cordis'
import { CurrentFileStore, registerCurrentFileSection } from './current-file.ts'
import type { HostServices, SettingsServiceLike, SystemPromptLike } from './host-types.ts'
import { monacoVsRoot, registerAssetRoute } from './routes/assets.ts'
import { registerMediaRoute } from './routes/media.ts'
import { EditRemoteService } from './routes/write.ts'
import { PLUGIN_NAME, REMOTE_NAMESPACE } from './shared/protocol.ts'

export { Config } from './config.ts'

export const name = PLUGIN_NAME

export const inject = ['webServer', 'fs', 'sessions', 'sandboxPolicy', 'connection']

export function apply(ctx: Context): void {
  const services = ctx as unknown as HostServices
  const vsRoot = monacoVsRoot(import.meta.url)
  const currentFiles = new CurrentFileStore()

  ctx.effect(() => registerAssetRoute(services, vsRoot), 'dsh-cursor-edit-ui: monaco assets')
  ctx.effect(() => registerMediaRoute(services), 'dsh-cursor-edit-ui: media')

  ctx.effect(() => {
    const dispose = services.root.reflect.provide(REMOTE_NAMESPACE, new EditRemoteService(services, currentFiles))
    return () => { void Promise.resolve(dispose()).catch(() => {}) }
  }, 'dsh-cursor-edit-ui: remote service')

  ctx.inject(['systemPrompt'], (child) => {
    const systemPrompt = (child as unknown as { readonly systemPrompt: SystemPromptLike }).systemPrompt
    child.effect(() => {
      try {
        return registerCurrentFileSection(systemPrompt, currentFiles, services.sessions)
      } catch {
        return () => {}
      }
    }, 'dsh-cursor-edit-ui: current file prompt')
  })

  // 配置值由界面部分经 configForms 读取；设置服务缺席时插件照常运行。
  ctx.inject(['settings'], (child) => {
    const settings = (child as unknown as { readonly settings: SettingsServiceLike }).settings
    child.effect(() => settings.configure({ auto: false }, ctx.fiber), 'dsh-cursor-edit-ui: own settings page')
  })
}
