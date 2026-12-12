/**
 * 后台用到的 dsh 宿主服务外观。
 *
 * dsh 内部服务签名随小版本变化，这里只声明实际调用的成员，由入口做一次窄化转换；
 * 升级 dsh 时只核对这一个文件。
 */
export interface FsTargetLike {
    readonly targetKey: string;
    readonly displayPath: string;
}
export interface FsPathInfoLike {
    readonly version: string;
    readonly type: 'file' | 'directory' | 'symlink' | 'other';
    readonly size?: number;
}
export interface FsInfoLike {
    readonly version: string;
    readonly type: 'file' | 'directory' | 'other';
}
export type FsWriteIntentLike = {
    readonly kind: 'createIfAbsent';
} | {
    readonly kind: 'replaceIfVersion';
    readonly version: string;
};
export interface SandboxExecutionPolicyLike {
    readonly mode: 'read-only' | 'workspace-write' | 'danger-full-access';
    readonly workspaceRoot: string;
    /** `workspace-write` 下额外可写的目录。 */
    readonly additionalWritableRoots?: readonly string[];
}
export interface SessionLike {
    readonly header: {
        readonly id?: string;
        readonly cwd?: string;
    };
}
export interface HostFsLike {
    resolve(path: string, options?: {
        readonly cwd?: string;
    }): Promise<FsTargetLike>;
    /** 不跟随最后一段符号链接。 */
    lstat(path: string, options?: {
        readonly cwd?: string;
    }): Promise<FsPathInfoLike | undefined>;
    stat(target: FsTargetLike): Promise<FsInfoLike | undefined>;
    writeText(target: FsTargetLike, content: string, expected?: FsWriteIntentLike, signal?: AbortSignal, sandboxPolicy?: SandboxExecutionPolicyLike): Promise<{
        readonly version: string;
    }>;
}
export interface SandboxPolicyLike {
    resolve(request?: {
        readonly session?: SessionLike;
    }): SandboxExecutionPolicyLike;
}
export interface SessionsLike {
    get(id: string): SessionLike | undefined;
}
export interface RequestLike {
    readonly method?: string;
    readonly url?: string;
    readonly headers: Readonly<Record<string, string | string[] | undefined>>;
}
export interface ResponseLike {
    writeHead(status: number, headers?: Readonly<Record<string, string | number>>): unknown;
    end(body?: string | Uint8Array): unknown;
}
export interface WebServerLike {
    register(route: {
        readonly kind: 'exact' | 'prefix';
        readonly path: string;
        readonly handler: (req: RequestLike, res: ResponseLike) => void | Promise<void>;
    }): () => void;
}
export interface ConnectionLike {
    /** 未认证或来源不可信时给出应返回的状态码。 */
    requestRejection(request: {
        readonly headers: RequestLike['headers'];
    }): 401 | 403 | undefined;
}
export interface LoggerLike {
    info(format: unknown, ...params: unknown[]): void;
    warn(format: unknown, ...params: unknown[]): void;
}
/** 只用来声明「本插件自带设置页」：`auto: false` 让将来按 schema 自动出表单的客户端不再重复画一份。 */
export interface SettingsServiceLike {
    configure(policy: {
        readonly auto: boolean;
    }, fiber: unknown): () => void;
}
export interface PromptAssemblyContext {
    readonly agent?: {
        readonly session?: SessionLike;
    };
    readonly scope?: {
        readonly session?: SessionLike;
    };
}
export interface SystemPromptLike {
    section(definition: {
        readonly name: string;
        readonly order: number;
        readonly interpolate?: boolean;
        readonly text: string | ((context: PromptAssemblyContext) => string);
    }): () => void;
}
export interface HostServices {
    readonly webServer: WebServerLike;
    readonly fs: HostFsLike;
    readonly sessions: SessionsLike;
    readonly sandboxPolicy: SandboxPolicyLike;
    readonly connection: ConnectionLike;
    readonly logger: LoggerLike;
    /** api-gateway 只在根 Context 的 reflect 表里发现 Remote 服务。 */
    readonly root: {
        readonly reflect: {
            provide(name: string, value: unknown): () => unknown;
        };
    };
    effect(callback: () => (() => void) | void, label: string): () => void;
}
