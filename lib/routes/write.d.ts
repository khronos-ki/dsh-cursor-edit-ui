import { CurrentFileStore } from '../current-file.ts';
import type { HostServices } from '../host-types.ts';
import { type StaleVersionDetails, type WriteResult } from '../shared/protocol.ts';
declare module '@deepseek-ai/dsh-typert-protocol/types' {
    interface RemoteErrorDetailsMap {
        'bad-request': {};
        'sandbox': {};
        'stale-version': StaleVersionDetails;
        'not-found': {};
        'not-regular-file': {};
        'too-large': {};
        'write-failed': {};
    }
}
/**
 * 经 dsh 的 `/api` 通道暴露给本插件界面部分的服务。
 *
 * 第三方插件没有 Typert 生成步骤，Gateway 按方法源码推断参数名作为 wire 字段，
 * 所以每个方法只收一个名为 `args` 的对象，界面以 `{ args: { args: payload } }` 调用。
 */
export declare class EditRemoteService {
    #private;
    readonly typertRemote: import("@deepseek-ai/dsh-typert-protocol").TypertGatewayBinding<this>;
    constructor(services: HostServices, currentFiles: CurrentFileStore);
    write(args: unknown): Promise<WriteResult>;
    fs(args: unknown): Promise<void>;
    reveal(args: unknown): Promise<void>;
    current(args: unknown): Promise<void>;
}
