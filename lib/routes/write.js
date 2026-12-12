var __runInitializers = (this && this.__runInitializers) || function (thisArg, initializers, value) {
    var useValue = arguments.length > 2;
    for (var i = 0; i < initializers.length; i++) {
        value = useValue ? initializers[i].call(thisArg, value) : initializers[i].call(thisArg);
    }
    return useValue ? value : void 0;
};
var __esDecorate = (this && this.__esDecorate) || function (ctor, descriptorIn, decorators, contextIn, initializers, extraInitializers) {
    function accept(f) { if (f !== void 0 && typeof f !== "function") throw new TypeError("Function expected"); return f; }
    var kind = contextIn.kind, key = kind === "getter" ? "get" : kind === "setter" ? "set" : "value";
    var target = !descriptorIn && ctor ? contextIn["static"] ? ctor : ctor.prototype : null;
    var descriptor = descriptorIn || (target ? Object.getOwnPropertyDescriptor(target, contextIn.name) : {});
    var _, done = false;
    for (var i = decorators.length - 1; i >= 0; i--) {
        var context = {};
        for (var p in contextIn) context[p] = p === "access" ? {} : contextIn[p];
        for (var p in contextIn.access) context.access[p] = contextIn.access[p];
        context.addInitializer = function (f) { if (done) throw new TypeError("Cannot add initializers after decoration has completed"); extraInitializers.push(accept(f || null)); };
        var result = (0, decorators[i])(kind === "accessor" ? { get: descriptor.get, set: descriptor.set } : descriptor[key], context);
        if (kind === "accessor") {
            if (result === void 0) continue;
            if (result === null || typeof result !== "object") throw new TypeError("Object expected");
            if (_ = accept(result.get)) descriptor.get = _;
            if (_ = accept(result.set)) descriptor.set = _;
            if (_ = accept(result.init)) initializers.unshift(_);
        }
        else if (_ = accept(result)) {
            if (kind === "field") initializers.unshift(_);
            else descriptor[key] = _;
        }
    }
    if (target) Object.defineProperty(target, contextIn.name, descriptor);
    done = true;
};
import * as nodePath from 'node:path';
import { bindTypertRemote, Remote, RemoteError } from '@deepseek-ai/dsh-typert-protocol';
import { applyCurrentFile, CurrentFileStore } from "../current-file.js";
import { containedPath } from "../shared/paths.js";
import { runFsOp } from "./fs-ops.js";
import { runReveal } from "./reveal.js";
import { MAX_WRITE_BYTES, parseWriteRequest, REMOTE_NAMESPACE, } from "../shared/protocol.js";
const FAILURE_BY_FS_CODE = {
    FS_STALE_VERSION: 'stale-version',
    FS_NOT_FOUND: 'not-found',
    FS_NOT_REGULAR_FILE: 'not-regular-file',
    FS_TOO_LARGE: 'too-large',
    FS_PERMISSION_DENIED: 'sandbox',
    FS_SANDBOX_DENIED: 'sandbox',
};
function fsCodeOf(error) {
    if (typeof error !== 'object' || error === null || !('code' in error))
        return undefined;
    const { code } = error;
    return typeof code === 'string' ? code : undefined;
}
function fail(code, message) {
    return new RemoteError(code, message, {});
}
/**
 * 经 dsh 的 `/api` 通道暴露给本插件界面部分的服务。
 *
 * 第三方插件没有 Typert 生成步骤，Gateway 按方法源码推断参数名作为 wire 字段，
 * 所以每个方法只收一个名为 `args` 的对象，界面以 `{ args: { args: payload } }` 调用。
 */
let EditRemoteService = (() => {
    let _instanceExtraInitializers = [];
    let _write_decorators;
    let _fs_decorators;
    let _reveal_decorators;
    let _current_decorators;
    return class EditRemoteService {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
            _write_decorators = [Remote('write')];
            _fs_decorators = [Remote('fs')];
            _reveal_decorators = [Remote('reveal')];
            _current_decorators = [Remote('current')];
            __esDecorate(this, null, _write_decorators, { kind: "method", name: "write", static: false, private: false, access: { has: obj => "write" in obj, get: obj => obj.write }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _fs_decorators, { kind: "method", name: "fs", static: false, private: false, access: { has: obj => "fs" in obj, get: obj => obj.fs }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _reveal_decorators, { kind: "method", name: "reveal", static: false, private: false, access: { has: obj => "reveal" in obj, get: obj => obj.reveal }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _current_decorators, { kind: "method", name: "current", static: false, private: false, access: { has: obj => "current" in obj, get: obj => obj.current }, metadata: _metadata }, null, _instanceExtraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        typertRemote = (__runInitializers(this, _instanceExtraInitializers), bindTypertRemote(this, REMOTE_NAMESPACE));
        #services;
        #currentFiles;
        constructor(services, currentFiles) {
            this.#services = services;
            this.#currentFiles = currentFiles;
        }
        async write(args) {
            const parsed = parseWriteRequest(args);
            if (!parsed.ok)
                throw fail('bad-request', parsed.message);
            const { sessionId, path, text, baseVersion } = parsed.value;
            if (Buffer.byteLength(text, 'utf8') > MAX_WRITE_BYTES) {
                throw fail('too-large', `text exceeds the ${String(MAX_WRITE_BYTES)} byte write limit`);
            }
            const { fs, sessions, sandboxPolicy, logger } = this.#services;
            const session = sessions.get(sessionId);
            const cwd = session?.header.cwd;
            if (session === undefined || cwd === undefined) {
                throw fail('bad-request', `session "${sessionId}" is not live or has no working directory`);
            }
            const absolute = containedPath(cwd, path, nodePath);
            if (absolute === undefined)
                throw fail('sandbox', `"${path}" is outside the session working directory`);
            const entry = await fs.lstat(absolute);
            if (entry === undefined)
                throw fail('not-found', `no file at "${absolute}"`);
            if (entry.type !== 'file')
                throw fail('not-regular-file', `"${absolute}" is a ${entry.type}, not a regular file`);
            let target;
            try {
                target = await fs.resolve(absolute);
                const outcome = await fs.writeText(target, text, { kind: 'replaceIfVersion', version: baseVersion }, undefined, sandboxPolicy.resolve({ session }));
                return { version: outcome.version };
            }
            catch (error) {
                const fsCode = fsCodeOf(error);
                const code = (fsCode === undefined ? undefined : FAILURE_BY_FS_CODE[fsCode]) ?? 'write-failed';
                const message = error instanceof Error ? error.message : String(error);
                if (code !== 'stale-version') {
                    logger.warn('dsh-cursor-edit-ui: 写入 %s 失败（%s）：%s', absolute, fsCode ?? 'unknown', message);
                    throw fail(code, message);
                }
                const current = target === undefined ? undefined : await fs.stat(target).catch(() => undefined);
                const details = { currentVersion: current?.version };
                throw new RemoteError(code, message, details);
            }
        }
        async fs(args) {
            await runFsOp(this.#services, args);
        }
        async reveal(args) {
            await runReveal(this.#services, args);
        }
        async current(args) {
            await applyCurrentFile(this.#services, this.#currentFiles, args);
        }
    };
})();
export { EditRemoteService };
