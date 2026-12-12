import * as nodePath from 'node:path';
import { RemoteError } from '@deepseek-ai/dsh-typert-protocol';
import { currentFilePrompt } from "./shared/current-file.js";
import { containedPath } from "./shared/paths.js";
import { parseCurrentRequest } from "./shared/protocol.js";
export const CURRENT_FILE_SECTION = 'dsh-cursor-edit-ui.current-file';
export const CURRENT_FILE_ORDER = 2940;
function normalizeCwd(cwd) {
    return cwd.replaceAll('\\', '/').replace(/\/+$/u, '');
}
export class CurrentFileStore {
    #byCwd = new Map();
    set(cwd, relative, locale) {
        this.#byCwd.set(normalizeCwd(cwd), { relative: relative.replaceAll('\\', '/'), locale });
    }
    clear(cwd) {
        this.#byCwd.delete(normalizeCwd(cwd));
    }
    get(cwd) {
        if (cwd === undefined || cwd === '')
            return undefined;
        return this.#byCwd.get(normalizeCwd(cwd));
    }
}
export function promptForAssembly(store, cwd) {
    const entry = store.get(cwd);
    if (entry === undefined)
        return '';
    return currentFilePrompt(entry.relative, entry.locale === '' ? 'zh' : entry.locale);
}
export function assemblyCwd(context, sessions) {
    const header = context.agent?.session?.header ?? context.scope?.session?.header;
    if (header?.cwd !== undefined && header.cwd !== '')
        return header.cwd;
    const id = header?.id;
    if (id === undefined || id === '')
        return undefined;
    return sessions.get(id)?.header.cwd;
}
export function registerCurrentFileSection(systemPrompt, store, sessions) {
    if (typeof systemPrompt.section !== 'function')
        return () => { };
    return systemPrompt.section({
        name: CURRENT_FILE_SECTION,
        order: CURRENT_FILE_ORDER,
        interpolate: false,
        text: (context) => promptForAssembly(store, assemblyCwd(context, sessions)),
    });
}
export async function applyCurrentFile(services, store, args) {
    const parsed = parseCurrentRequest(args);
    if (!parsed.ok)
        throw new RemoteError('bad-request', parsed.message, {});
    const { sessionId, relative, locale } = parsed.value;
    const session = services.sessions.get(sessionId);
    const cwd = session?.header.cwd;
    if (session === undefined || cwd === undefined) {
        throw new RemoteError('bad-request', `session "${sessionId}" is not live or has no working directory`, {});
    }
    if (relative === '') {
        store.clear(cwd);
        return;
    }
    if (containedPath(cwd, relative, nodePath) === undefined) {
        throw new RemoteError('sandbox', `"${relative}" is outside the session working directory`, {});
    }
    store.set(cwd, relative, locale);
}
