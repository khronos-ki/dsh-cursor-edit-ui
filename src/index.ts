import type { Context } from '@deepseek-ai/cordis'
import type { HostServices } from './host-types.ts'
import { monacoVsRoot, registerAssetRoute } from './routes/assets.ts'
import { EditRemoteService } from './routes/write.ts'
import { PLUGIN_NAME, REMOTE_NAMESPACE } from './shared/protocol.ts'

export const name = PLUGIN_NAME

export const inject = ['webServer', 'fs', 'sessions', 'sandboxPolicy', 'connection']

export function apply(ctx: Context): void {
  const services = ctx as unknown as HostServices
  const vsRoot = monacoVsRoot(import.meta.url)

  ctx.effect(() => registerAssetRoute(services, vsRoot), 'dsh-cursor-edit-ui: monaco assets')

  ctx.effect(() => {
    const dispose = services.root.reflect.provide(REMOTE_NAMESPACE, new EditRemoteService(services))
    return () => { void Promise.resolve(dispose()).catch(() => {}) }
  }, 'dsh-cursor-edit-ui: remote service')
}
