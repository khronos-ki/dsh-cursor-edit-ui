import z from '@deepseek-ai/schemastery';
import { DEFAULT_EDITOR_CONFIG, EDITOR_CONFIG_DESCRIPTIONS } from "./shared/editor-config.js";
const { zh, en } = EDITOR_CONFIG_DESCRIPTIONS;
// dsh 设置服务只把 `.volatile()` 字段交给表单，且 volatile 字段改了就地更新、不重启插件。
export const Config = z.object({
    wordWrap: z.boolean().default(DEFAULT_EDITOR_CONFIG.wordWrap).volatile(),
    followDshFont: z.boolean().default(DEFAULT_EDITOR_CONFIG.followDshFont).volatile(),
}).i18n({ '': en, zh, en });
