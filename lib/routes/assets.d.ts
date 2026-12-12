import type { HostServices } from '../host-types.ts';
export interface AssetPath {
    readonly relativePath: string;
    readonly contentType: string;
}
/** `pathname` 是去掉前缀后的部分；百分号转义只解码一次，解码后再做段校验。 */
export declare function resolveAssetPath(pathname: string): AssetPath | undefined;
/** 从 `monaco-editor` 的入口上溯到含 `min/vs/editor/editor.main.js` 的包根。 */
export declare function monacoVsRoot(fromUrl: string): string;
export declare function registerAssetRoute(services: HostServices, vsRoot: string): () => void;
