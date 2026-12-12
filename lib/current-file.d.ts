import type { HostServices, PromptAssemblyContext, SessionsLike, SystemPromptLike } from './host-types.ts';
export declare const CURRENT_FILE_SECTION = "dsh-cursor-edit-ui.current-file";
export declare const CURRENT_FILE_ORDER = 2940;
export declare class CurrentFileStore {
    #private;
    set(cwd: string, relative: string, locale: string): void;
    clear(cwd: string): void;
    get(cwd: string | undefined): {
        readonly relative: string;
        readonly locale: string;
    } | undefined;
}
export declare function promptForAssembly(store: CurrentFileStore, cwd: string | undefined): string;
export declare function assemblyCwd(context: PromptAssemblyContext, sessions: SessionsLike): string | undefined;
export declare function registerCurrentFileSection(systemPrompt: SystemPromptLike, store: CurrentFileStore, sessions: SessionsLike): () => void;
export declare function applyCurrentFile(services: HostServices, store: CurrentFileStore, args: unknown): Promise<void>;
