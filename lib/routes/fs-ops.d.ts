import type { HostServices, SandboxExecutionPolicyLike } from '../host-types.ts';
declare module '@deepseek-ai/dsh-typert-protocol/types' {
    interface RemoteErrorDetailsMap {
        'exists': {};
        'fs-failed': {};
    }
}
export type FsOpsServices = Pick<HostServices, 'sessions' | 'sandboxPolicy' | 'logger'>;
export interface FsOpsOptions {
    /** `workspace-write` 下与 dsh 一样放行的临时目录；测试里换掉，好验证工作目录之外被拒。 */
    readonly tempRoots?: readonly string[];
}
/** `path` 是 `root` 本身或在它下面。 */
export declare function isUnder(path: string, root: string): boolean;
/**
 * 与 dsh 文件服务写盘前的沙箱判断一致：只读模式全拒；完全访问全放；
 * 工作区写入只放行工作区根、额外可写目录与系统临时目录。
 */
export declare function sandboxAllows(policy: SandboxExecutionPolicyLike, absolute: string, tempRoots?: readonly string[]): Promise<boolean>;
/**
 * 新建文件 / 文件夹、重命名、移动、删除。dsh 的文件服务只管普通文件、没有建目录，
 * 这里直接用 node:fs，路径校验与沙箱判断和写文件一致。删除是永久的（见 `FS_DELETE_TO_TRASH`）。
 */
export declare function runFsOp(services: FsOpsServices, args: unknown, options?: FsOpsOptions): Promise<void>;
