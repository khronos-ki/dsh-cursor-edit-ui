import type { HostServices } from '../host-types.ts';
export type RevealSpawn = (command: string, args: readonly string[]) => {
    unref(): void;
};
export type RevealServices = Pick<HostServices, 'sessions' | 'logger'>;
export interface RevealOptions {
    readonly spawn?: RevealSpawn;
    /** Electron `shell.showItemInFolder`：会把已打开的资源管理器提到前台。 */
    readonly showItemInFolder?: (absolute: string) => void;
    readonly platform?: NodeJS.Platform;
}
export interface ExplorerSpawnOptions {
    readonly stdio: 'ignore';
    readonly detached?: boolean;
    readonly windowsVerbatimArguments?: boolean;
}
/** 只打开系统文件管理器，不改文件。只读会话也可以。 */
export declare function explorerCommand(platform: NodeJS.Platform, absolute: string, isDirectory: boolean): {
    readonly command: string;
    readonly args: readonly string[];
};
/** Windows 不能 hide / detach：子进程没有前台权限，窗口会开在 dsh 后面。 */
export declare function explorerSpawnOptions(platform: NodeJS.Platform): ExplorerSpawnOptions;
export declare function runReveal(services: RevealServices, args: unknown, options?: RevealOptions): Promise<void>;
