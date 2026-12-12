import { CurrentFileStore, registerCurrentFileSection } from "./current-file.js";
import { monacoVsRoot, registerAssetRoute } from "./routes/assets.js";
import { registerMediaRoute } from "./routes/media.js";
import { EditRemoteService } from "./routes/write.js";
import { PLUGIN_NAME, REMOTE_NAMESPACE } from "./shared/protocol.js";
export { Config } from "./config.js";
export const name = PLUGIN_NAME;
export const inject = ['webServer', 'fs', 'sessions', 'sandboxPolicy', 'connection'];
export function apply(ctx) {
    const services = ctx;
    const vsRoot = monacoVsRoot(import.meta.url);
    const currentFiles = new CurrentFileStore();
    ctx.effect(() => registerAssetRoute(services, vsRoot), 'dsh-cursor-edit-ui: monaco assets');
    ctx.effect(() => registerMediaRoute(services), 'dsh-cursor-edit-ui: media');
    ctx.effect(() => {
        const dispose = services.root.reflect.provide(REMOTE_NAMESPACE, new EditRemoteService(services, currentFiles));
        return () => { void Promise.resolve(dispose()).catch(() => { }); };
    }, 'dsh-cursor-edit-ui: remote service');
    ctx.inject(['systemPrompt'], (child) => {
        const systemPrompt = child.systemPrompt;
        child.effect(() => {
            try {
                return registerCurrentFileSection(systemPrompt, currentFiles, services.sessions);
            }
            catch {
                return () => { };
            }
        }, 'dsh-cursor-edit-ui: current file prompt');
    });
    // 配置值由界面部分经 configForms 读取；设置服务缺席时插件照常运行。
    ctx.inject(['settings'], (child) => {
        const settings = child.settings;
        child.effect(() => settings.configure({ auto: false }, ctx.fiber), 'dsh-cursor-edit-ui: own settings page');
    });
}
