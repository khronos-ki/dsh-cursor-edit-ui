window.__ModuleLoader__.load({
	id: "dsh-cursor-edit-ui",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		// \0rolldown/runtime.js
		var __create = Object.create;
		var __defProp = Object.defineProperty;
		var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
		var __getOwnPropNames = Object.getOwnPropertyNames;
		var __getProtoOf = Object.getPrototypeOf;
		var __hasOwnProp = Object.prototype.hasOwnProperty;
		var __copyProps = (to, from, except, desc) => {
			if (from && typeof from === "object" || typeof from === "function") for (var keys = __getOwnPropNames(from), i = 0, n = keys.length, key; i < n; i++) {
				key = keys[i];
				if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
					get: ((k) => from[k]).bind(null, key),
					enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
				});
			}
			return to;
		};
		var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
			value: mod,
			enumerable: true
		}) : target, mod));
		let react = require("react");
		let react_jsx_runtime = require("react/jsx-runtime");
		let _deepseek_ai_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
		let react_dom = require("react-dom");
		_deepseek_ai_dsh_client_ui_primitives = __toESM(_deepseek_ai_dsh_client_ui_primitives, 1);
		// src/shared/editor-config.ts
		const EDITOR_CONFIG_FIELDS = ["wordWrap", "followDshFont"];
		const DEFAULT_EDITOR_CONFIG = {
			wordWrap: true,
			followDshFont: true
		};
		/** 键是 dsh 的界面语言 id；schema 的字段说明和插件页表单的提示共用这一份。 */
		const EDITOR_CONFIG_DESCRIPTIONS = {
			zh: {
				wordWrap: "长行在编辑器宽度处自动折行，不出现横向滚动。",
				followDshFont: "使用 dsh「外观」里的正文字体与字号；关闭后改用等宽字体、14px。"
			},
			en: {
				wordWrap: "Long lines wrap at the editor width instead of scrolling sideways.",
				followDshFont: "Use the text font and size from dsh Appearance; when off, use a monospace font at 14px."
			}
		};
		function decodeEditorConfig(value) {
			if (typeof value !== "object" || value === null || Array.isArray(value)) return DEFAULT_EDITOR_CONFIG;
			const { wordWrap, followDshFont } = value;
			return {
				wordWrap: typeof wordWrap === "boolean" ? wordWrap : DEFAULT_EDITOR_CONFIG.wordWrap,
				followDshFont: typeof followDshFont === "boolean" ? followDshFont : DEFAULT_EDITOR_CONFIG.followDshFont
			};
		}
		function sameEditorConfig(a, b) {
			return EDITOR_CONFIG_FIELDS.every((field) => a[field] === b[field]);
		}
		// src/shared/protocol.ts
		const PLUGIN_NAME = "dsh-cursor-edit-ui";
		const REMOTE_NAMESPACE = PLUGIN_NAME;
		const WRITE_ENDPOINT = `${REMOTE_NAMESPACE}/write`;
		const CURRENT_ENDPOINT = `${REMOTE_NAMESPACE}/current`;
		/** Monaco `min/vs` 目录挂在这个前缀下，以 `/` 结尾。 */
		const ASSET_PREFIX = `/${PLUGIN_NAME}/vs/`;
		const FS_ENDPOINT = `${REMOTE_NAMESPACE}/fs`;
		const REVEAL_ENDPOINT = `${REMOTE_NAMESPACE}/reveal`;
		// src/client/editor/appearance.ts
		const PLUGIN_FONT = {
			family: "ui-monospace, Consolas, \"Courier New\", monospace",
			size: 14
		};
		/** Cursor / VS Code 默认编辑器字体：Consolas，汉字回退微软雅黑。 */
		const MARKDOWN_EDITOR_FAMILY = "Consolas, \"Courier New\", \"Microsoft YaHei\", \"微软雅黑\", monospace";
		/** Cursor / VS Code 在 Windows 上的默认行距倍数（14px 时 19px）。 */
		const EDITOR_LINE_HEIGHT = 1.35;
		function lineHeightPx(fontSize) {
			return Math.round(fontSize * EDITOR_LINE_HEIGHT);
		}
		/** dsh 正文字号的可选范围（ui-theme 的 FONT_SIZE_SPECS.text）。 */
		const TEXT_SIZE_MIN = 10;
		const TEXT_SIZE_MAX = 22;
		const DSH_TEXT_STACK = "var(--dsw-font-family)";
		function dshTextFont(theme) {
			const size = theme.fontSizes?.text;
			const family = theme.fontFamilies?.text ?? "";
			return {
				family: family === "" ? DSH_TEXT_STACK : `${family}, ${DSH_TEXT_STACK}`,
				size: typeof size === "number" && Number.isInteger(size) && size >= TEXT_SIZE_MIN && size <= TEXT_SIZE_MAX ? size : PLUGIN_FONT.size
			};
		}
		/** 用户仍用 dsh 默认无衬线 14px 时，Markdown 编辑器用 Cursor 默认等宽；改过字体、字号或关掉跟随后不改。 */
		function fontFamilyForFile(markdown, appearance) {
			if (!markdown) return appearance.fontFamily;
			if (appearance.fontSize !== PLUGIN_FONT.size) return appearance.fontFamily;
			if (appearance.fontFamily !== "var(--dsw-font-family)") return appearance.fontFamily;
			return MARKDOWN_EDITOR_FAMILY;
		}
		function resolveAppearance(config, dsh) {
			const font = config.followDshFont ? dsh : PLUGIN_FONT;
			return {
				wordWrap: config.wordWrap ? "on" : "off",
				fontFamily: font.family,
				fontSize: font.size,
				lineHeight: lineHeightPx(font.size)
			};
		}
		function sameAppearance(a, b) {
			return a.wordWrap === b.wordWrap && a.fontFamily === b.fontFamily && a.fontSize === b.fontSize && a.lineHeight === b.lineHeight;
		}
		/** 插件页设置与 dsh 字体合成编辑器外观；结果不变时不通知，快照引用保持不变。 */
		var AppearanceStore = class {
			#config;
			#dsh;
			#snapshot;
			#listeners = /* @__PURE__ */ new Set();
			constructor(config, dsh) {
				this.#config = config;
				this.#dsh = dsh;
				this.#snapshot = resolveAppearance(config, dsh);
			}
			getSnapshot = () => this.#snapshot;
			subscribe = (listener) => {
				this.#listeners.add(listener);
				return () => {
					this.#listeners.delete(listener);
				};
			};
			setConfig(config) {
				this.#config = config;
				this.#publish();
			}
			setDshFont(font) {
				this.#dsh = font;
				this.#publish();
			}
			#publish() {
				const next = resolveAppearance(this.#config, this.#dsh);
				if (sameAppearance(next, this.#snapshot)) return;
				this.#snapshot = next;
				for (const listener of this.#listeners) listener();
			}
		};
		/** 人打字停手后写盘；冲突或刚失败的同一稿不自动重试。 */
		var Autosave = class {
			#deps;
			#delay;
			#timers = /* @__PURE__ */ new Map();
			#blocked = /* @__PURE__ */ new Set();
			constructor(deps) {
				this.#deps = deps;
				this.#delay = deps.delay ?? 500;
			}
			watch() {
				const stopContent = this.#deps.documents.onContent((key) => {
					this.#blocked.delete(key);
					this.#schedule(key);
				});
				const stopState = this.#deps.documents.subscribe(() => {
					for (const key of this.#deps.documents.keys()) this.#schedule(key);
				});
				return () => {
					stopContent();
					stopState();
					this.#clear();
				};
			}
			/** 切到另一个标签或第 4 个标签被第 5 个替换时，把上一份还脏着的稿立刻写出。关标签由 CloseGuard 写。 */
			bindTabs(tabs) {
				let previous = tabs.getSnapshot().active;
				return tabs.subscribe(() => {
					const snap = tabs.getSnapshot();
					const prev = previous;
					previous = snap.active;
					if (prev === void 0 || prev === snap.active) return;
					if (!snap.tabs.some((tab) => tab.key === prev) && this.#deps.documents.state(prev)?.dirty !== true) return;
					this.flush(prev);
				});
			}
			/** 人选择保留本地稿、不覆盖磁盘：在下次改字之前不要自动写。 */
			defer(key) {
				this.#cancel(key);
				this.#blocked.add(key);
			}
			async flush(key) {
				this.#cancel(key);
				const version = await this.#deps.save(key);
				const state = this.#deps.documents.state(key);
				if (version === void 0) {
					if (state?.dirty === true) this.#blocked.add(key);
					return;
				}
				this.#blocked.delete(key);
				if (state?.dirty === true && state.conflict === void 0) this.#schedule(key);
				return version;
			}
			async flushAll(keys) {
				for (const key of keys) await this.flush(key);
				return keys.every((key) => this.#deps.documents.state(key)?.dirty !== true);
			}
			#schedule(key) {
				if (this.#blocked.has(key) || this.#deps.documents.isApplyingDisk(key)) return;
				const state = this.#deps.documents.state(key);
				if (state?.dirty !== true || state.conflict !== void 0 || state.saving) return;
				this.#cancel(key);
				this.#timers.set(key, setTimeout(() => {
					this.flush(key);
				}, this.#delay));
			}
			#cancel(key) {
				const timer = this.#timers.get(key);
				if (timer === void 0) return;
				clearTimeout(timer);
				this.#timers.delete(key);
			}
			#clear() {
				for (const key of this.#timers.keys()) this.#cancel(key);
				this.#blocked.clear();
			}
		};
		// src/client/editor/text-diff.ts
		function isHighSurrogate(code) {
			return code >= 55296 && code <= 56319;
		}
		function isLowSurrogate(code) {
			return code >= 56320 && code <= 57343;
		}
		/** 去掉公共前后缀后的单段替换：只动变了的地方，光标和撤销步骤不被整篇替换打乱。 */
		function minimalEdit(before, after) {
			if (before === after) return void 0;
			const limit = Math.min(before.length, after.length);
			let prefix = 0;
			while (prefix < limit && before.charCodeAt(prefix) === after.charCodeAt(prefix)) prefix++;
			if (prefix > 0 && isHighSurrogate(before.charCodeAt(prefix - 1))) prefix--;
			let suffix = 0;
			while (suffix < limit - prefix && before.charCodeAt(before.length - 1 - suffix) === after.charCodeAt(after.length - 1 - suffix)) suffix++;
			if (suffix > 0 && isLowSurrogate(before.charCodeAt(before.length - suffix))) suffix--;
			return {
				start: prefix,
				end: before.length - suffix,
				text: after.slice(prefix, after.length - suffix)
			};
		}
		// src/client/editor/documents.ts
		/** 只把变了的一段以一次编辑替换进去，用户可以撤销回原来的版本。 */
		function applyText(model, text) {
			const edit = minimalEdit(model.getValue(), text);
			if (edit === void 0) return;
			const start = model.getPositionAt(edit.start);
			const end = model.getPositionAt(edit.end);
			const range = {
				startLineNumber: start.lineNumber,
				startColumn: start.column,
				endLineNumber: end.lineNumber,
				endColumn: end.column
			};
			model.pushEditOperations([], [{
				range,
				text: edit.text
			}], () => null);
		}
		function languageFor(api, path) {
			const name = path.replaceAll("\\", "/").split("/").pop()?.toLowerCase() ?? "";
			for (const language of api.languages.getLanguages()) {
				if (language.filenames?.some((filename) => filename.toLowerCase() === name)) return language.id;
				if (language.extensions?.some((extension) => name.endsWith(extension.toLowerCase()))) return language.id;
			}
			return "plaintext";
		}
		/**
		* 按标签页 id 保存文档状态与 Monaco model。
		*
		* 正文组件切走（换标签、切到 Markdown 预览）会卸载，model 留在这里，
		* 撤销历史、光标与滚动位置因此保留；标签页关闭时才释放。
		*/
		var Documents = class {
			#entries = /* @__PURE__ */ new Map();
			#listeners = /* @__PURE__ */ new Set();
			#content = /* @__PURE__ */ new Set();
			#applyingDisk;
			subscribe = (listener) => {
				this.#listeners.add(listener);
				return () => {
					this.#listeners.delete(listener);
				};
			};
			/** 正文变了（含已是 dirty 时继续打字），不经过 React 订阅。 */
			onContent = (listener) => {
				this.#content.add(listener);
				return () => {
					this.#content.delete(listener);
				};
			};
			keys() {
				return [...this.#entries.keys()];
			}
			state(tabId) {
				return this.#entries.get(tabId)?.state;
			}
			model(tabId) {
				return this.#entries.get(tabId)?.model;
			}
			/** 内容变化是不是正在载入磁盘内容（不是用户打字）。 */
			isApplyingDisk(tabId) {
				return this.#applyingDisk === tabId;
			}
			loadedRevision(tabId) {
				return this.#entries.get(tabId)?.loadedRevision ?? -1;
			}
			ensure(tabId, sessionId, path) {
				const existing = this.#entries.get(tabId);
				if (existing !== void 0) return existing.state;
				const state = {
					sessionId,
					path,
					phase: "idle",
					version: void 0,
					dirty: false,
					saving: false,
					conflict: void 0,
					message: void 0
				};
				this.#entries.set(tabId, {
					key: tabId,
					state,
					model: void 0,
					savedAlternativeVersionId: 0,
					loadedRevision: -1,
					viewState: null
				});
				this.#emit();
				return state;
			}
			update(tabId, patch) {
				const entry = this.#entries.get(tabId);
				if (entry === void 0) return;
				entry.state = {
					...entry.state,
					...patch
				};
				this.#emit();
			}
			beginLoad(tabId) {
				const entry = this.#entries.get(tabId);
				if (entry === void 0 || entry.model !== void 0) return;
				this.update(tabId, {
					phase: "loading",
					message: void 0
				});
			}
			loadFailed(tabId, revision, message) {
				const entry = this.#entries.get(tabId);
				if (entry === void 0) return;
				entry.loadedRevision = revision;
				this.update(tabId, entry.model === void 0 ? {
					phase: "failed",
					message
				} : { message });
			}
			/** 平台要求重读、但本地有未保存修改：不覆盖，只记下冲突。 */
			deferExternal(tabId, revision, currentVersion) {
				const entry = this.#entries.get(tabId);
				if (entry === void 0) return;
				entry.loadedRevision = revision;
				this.update(tabId, { conflict: {
					kind: "external",
					currentVersion
				} });
			}
			/** 首次读入建 model；之后只把变了的一段以一次编辑替换进去，用户可以撤销回自己的版本。 */
			applyDiskText(tabId, api, text, version, revision) {
				const entry = this.#entries.get(tabId);
				if (entry === void 0) return;
				entry.loadedRevision = revision;
				if (entry.model === void 0) {
					const uri = api.Uri.from({
						scheme: "dsh-cursor-edit-ui",
						path: `/${encodeURIComponent(tabId)}`
					});
					const model = api.editor.createModel(text, languageFor(api, entry.state.path), uri);
					model.onDidChangeContent(() => {
						this.#refreshDirty(entry.key);
					});
					entry.model = model;
				} else {
					const model = entry.model;
					this.#applyingDisk = tabId;
					try {
						applyText(model, text);
					} finally {
						this.#applyingDisk = void 0;
					}
				}
				entry.savedAlternativeVersionId = entry.model.getAlternativeVersionId();
				this.update(tabId, {
					phase: "ready",
					version,
					dirty: false,
					conflict: void 0,
					message: void 0
				});
			}
			/** `alternativeVersionId` 取自发出保存请求的那一刻：保存期间继续打的字仍算未保存。 */
			markSaved(tabId, version, alternativeVersionId) {
				const entry = this.#entries.get(tabId);
				if (entry?.model === void 0) return;
				entry.savedAlternativeVersionId = alternativeVersionId;
				this.update(tabId, {
					version,
					saving: false,
					conflict: void 0,
					message: void 0,
					dirty: entry.model.getAlternativeVersionId() !== alternativeVersionId
				});
			}
			/** 放弃本地修改：下一次平台重读会直接覆盖 model。 */
			discardLocal(tabId) {
				const entry = this.#entries.get(tabId);
				if (entry === void 0) return;
				entry.loadedRevision = -1;
				this.update(tabId, {
					dirty: false,
					conflict: void 0,
					message: void 0
				});
			}
			saveViewState(tabId, viewState) {
				const entry = this.#entries.get(tabId);
				if (entry !== void 0) entry.viewState = viewState;
			}
			viewState(tabId) {
				return this.#entries.get(tabId)?.viewState ?? null;
			}
			/** 文件改名 / 移走：原地把条目与 Monaco model 挪到新键，保留光标、滚动与撤销历史。 */
			retarget(fromKey, toKey, path, version) {
				const entry = this.#entries.get(fromKey);
				if (entry === void 0) return false;
				if (fromKey !== toKey) {
					const existing = this.#entries.get(toKey);
					if (existing !== void 0) existing.model?.dispose();
					this.#entries.delete(fromKey);
					entry.key = toKey;
					this.#entries.set(toKey, entry);
				}
				entry.state = {
					...entry.state,
					path,
					...version === void 0 ? {} : { version }
				};
				this.#emit();
				return true;
			}
			dispose(tabId) {
				const entry = this.#entries.get(tabId);
				if (entry === void 0) return;
				this.#entries.delete(tabId);
				entry.model?.dispose();
				this.#emit();
			}
			disposeAll() {
				for (const tabId of [...this.#entries.keys()]) this.dispose(tabId);
			}
			#refreshDirty(tabId) {
				const entry = this.#entries.get(tabId);
				if (entry?.model === void 0) return;
				const dirty = entry.model.getAlternativeVersionId() !== entry.savedAlternativeVersionId;
				if (dirty !== entry.state.dirty) this.update(tabId, { dirty });
				for (const listener of this.#content) listener(tabId);
			}
			#emit() {
				for (const listener of this.#listeners) listener();
			}
		};
		// src/client/editor/external-watch.ts
		/** 磁盘版本是否已经反映在文档里：自己刚保存的、冲突里记着的、用户已经处理过的。 */
		function isKnown(state, version, noticed) {
			return version === state.version || version === state.conflict?.currentVersion || version === noticed;
		}
		/**
		* 每个打开的标签订阅一路磁盘变化：干净的文档静默载入新内容，
		* 有未保存改动的只记外部改动、由编辑器上方的提示条交给用户。
		*/
		var ExternalWatch = class {
			#deps;
			#watches = /* @__PURE__ */ new Map();
			#unsubscribe;
			constructor(deps) {
				this.#deps = deps;
				this.#unsubscribe = deps.documents.subscribe(() => {
					this.#resumePending();
				});
			}
			/** 与当前会话的标签对齐：新标签开始订阅，不在列表里的退订。 */
			sync(tabs) {
				const wanted = new Set(tabs.map((tab) => tab.key));
				for (const [key, watch] of this.#watches) {
					if (wanted.has(key)) continue;
					watch.controller.abort();
					this.#watches.delete(key);
				}
				for (const tab of tabs) {
					const existing = this.#watches.get(tab.key);
					if (existing !== void 0) {
						if (existing.sessionId === tab.sessionId) continue;
						existing.controller.abort();
						this.#watches.delete(tab.key);
					}
					const watch = {
						...tab,
						controller: new AbortController(),
						generation: 0,
						noticed: void 0,
						pending: void 0
					};
					this.#watches.set(tab.key, watch);
					this.#follow(watch);
				}
			}
			dispose() {
				this.#unsubscribe();
				this.sync([]);
			}
			/** 改名 / 移动 / 删除前先退订受影响标签的监听，释放 Windows 目录句柄。 */
			drop(keys) {
				for (const key of keys) {
					const watch = this.#watches.get(key);
					if (watch === void 0) continue;
					watch.controller.abort();
					this.#watches.delete(key);
				}
			}
			async #follow(watch) {
				const { signal } = watch.controller;
				let ready = false;
				try {
					for await (const frame of this.#deps.changes(watch.sessionId, watch.path, signal)) {
						if (signal.aborted) return;
						if (frame.kind === "ready") {
							if (!ready) this.#check(watch, null);
							ready = true;
						} else if ("absent" in frame.change) {
							if (this.#deps.documents.state(watch.key)?.dirty !== true) this.#deps.onAbsent?.(watch);
						} else this.#check(watch, frame.change.version);
					}
					if (!signal.aborted) this.#deps.logger.info("dsh-cursor-edit-ui: %s 的磁盘变化订阅已结束", watch.path);
				} catch (error) {
					if (signal.aborted) return;
					this.#deps.logger.warn("dsh-cursor-edit-ui: 订阅 %s 的磁盘变化失败：%s", watch.path, error instanceof Error ? error.message : String(error));
				}
			}
			async #check(watch, version) {
				const { documents } = this.#deps;
				const state = documents.state(watch.key);
				if (state === void 0 || state.phase !== "ready") return;
				if (state.saving) {
					watch.pending = version;
					return;
				}
				if (version !== null && isKnown(state, version, watch.noticed)) return;
				const generation = ++watch.generation;
				const { signal } = watch.controller;
				let api;
				let outcome;
				try {
					[api, outcome] = await Promise.all([this.#deps.load(), this.#deps.read(watch.sessionId, watch.path, signal)]);
				} catch (error) {
					if (!signal.aborted) this.#deps.logger.warn("dsh-cursor-edit-ui: 重读 %s 失败：%s", watch.path, String(error));
					return;
				}
				if (signal.aborted || generation !== watch.generation) return;
				if (!outcome.ok) {
					this.#deps.logger.warn("dsh-cursor-edit-ui: 重读 %s 失败：%s", watch.path, outcome.message);
					return;
				}
				const now = documents.state(watch.key);
				if (now === void 0) return;
				if (now.saving) {
					watch.pending = outcome.version;
					return;
				}
				if (isKnown(now, outcome.version, watch.noticed)) return;
				if (now.dirty) {
					watch.noticed = outcome.version;
					documents.deferExternal(watch.key, 0, outcome.version);
				} else documents.applyDiskText(watch.key, api, outcome.text, outcome.version, 0);
			}
			#resumePending() {
				for (const watch of this.#watches.values()) {
					if (watch.pending === void 0 || this.#deps.documents.state(watch.key)?.saving === true) continue;
					const version = watch.pending;
					watch.pending = void 0;
					this.#check(watch, version);
				}
			}
		};
		// src/shared/media.ts
		const MEDIA_PREFIX = `/${PLUGIN_NAME}/media`;
		const AUDIO_EXTENSIONS = [
			"mp3",
			"wav",
			"flac",
			"aac",
			"ogg",
			"m4a",
			"opus",
			"weba"
		];
		const VIDEO_EXTENSIONS = [
			"mp4",
			"webm",
			"mov",
			"m4v",
			"ogv"
		];
		function extensionOf(path) {
			const name = path.replaceAll("\\", "/").split("/").pop() ?? "";
			const dot = name.lastIndexOf(".");
			if (dot <= 0) return void 0;
			return name.slice(dot + 1).toLowerCase();
		}
		function mediaKind(path) {
			const extension = extensionOf(path);
			if (extension === void 0) return void 0;
			if (AUDIO_EXTENSIONS.includes(extension)) return "audio";
			if (VIDEO_EXTENSIONS.includes(extension)) return "video";
		}
		function isMediaPath(path) {
			return mediaKind(path) !== void 0;
		}
		/** 工作台 `<video>` / `<audio>` 的同源地址；带会话与路径，由后台按段读盘。 */
		function mediaFileUrl(sessionId, path) {
			return `${MEDIA_PREFIX}?${new URLSearchParams({
				sessionId,
				path
			}).toString()}`;
		}
		const mediaPlaybackByPath = /* @__PURE__ */ new Map();
		function playbackKey(path) {
			return path.replaceAll("\\", "/");
		}
		function saveMediaPlayback(path, state) {
			mediaPlaybackByPath.set(playbackKey(path), state);
		}
		function readMediaPlayback(path) {
			return mediaPlaybackByPath.get(playbackKey(path));
		}
		function transferMediaPlayback(fromPath, toPath) {
			const fromKey = playbackKey(fromPath);
			const toKey = playbackKey(toPath);
			if (fromKey === toKey) return;
			const saved = mediaPlaybackByPath.get(fromKey);
			if (saved === void 0) return;
			mediaPlaybackByPath.delete(fromKey);
			mediaPlaybackByPath.set(toKey, saved);
		}
		// src/client/shell/file-address.ts
		const FILE_ADDRESS_PREFIX = "dsh-resource://file/";
		function isDriveSegment(segment) {
			return segment !== void 0 && /^[A-Za-z]:$/.test(segment);
		}
		function parseFileAddress(address) {
			try {
				if (!address.startsWith(FILE_ADDRESS_PREFIX)) return void 0;
				const end = address.search(/[?#]/);
				const [scope, ...rest] = address.slice(20, end === -1 ? void 0 : end).split("/");
				if (scope === "session") {
					const [id, ...segments] = rest;
					if (id === void 0 || id === "" || segments.length === 0) return void 0;
					return {
						scope,
						sessionId: decodeURIComponent(id),
						path: segments.map(decodeURIComponent).join("/")
					};
				}
				if (scope === "absolute") {
					const unc = rest[0] === "" && rest.length > 1;
					const segments = (unc ? rest.slice(1) : rest).map(decodeURIComponent);
					if (segments.length === 0 || segments[0] === "") return void 0;
					if (unc) return {
						scope,
						path: `//${segments.join("/")}`
					};
					return {
						scope,
						path: isDriveSegment(segments[0]) ? segments.join("/") : `/${segments.join("/")}`
					};
				}
				return;
			} catch {
				return;
			}
		}
		/** 把会话作用域的文件地址改到另一个会话；绝对路径原样返回。 */
		function retargetFileAddress(address, sessionId) {
			const parsed = parseFileAddress(address);
			if (parsed === void 0) return void 0;
			if (parsed.scope === "absolute") return address;
			return `${FILE_ADDRESS_PREFIX}session/${encodeURIComponent(sessionId)}/${parsed.path.split("/").map(encodeURIComponent).join("/")}`;
		}
		// src/client/shell/text-files.ts
		/** 任意文本。HTML / CSV / SVG 的 dsh 预览仍在下拉里，不独占。图片、PDF、Office 不接管。 */
		const TEXT_EXTENSIONS = [
			"md",
			"markdown",
			"mdx",
			"txt",
			"text",
			"log",
			"html",
			"htm",
			"xhtml",
			"svg",
			"csv",
			"tsv",
			"json",
			"jsonc",
			"json5",
			"yaml",
			"yml",
			"toml",
			"ini",
			"cfg",
			"conf",
			"env",
			"properties",
			"xml",
			"css",
			"scss",
			"less",
			"js",
			"mjs",
			"cjs",
			"jsx",
			"ts",
			"mts",
			"cts",
			"tsx",
			"vue",
			"svelte",
			"astro",
			"py",
			"go",
			"rs",
			"java",
			"kt",
			"c",
			"h",
			"cc",
			"cpp",
			"hpp",
			"cs",
			"rb",
			"php",
			"lua",
			"swift",
			"dart",
			"sh",
			"bash",
			"zsh",
			"ps1",
			"bat",
			"cmd",
			"sql",
			"graphql",
			"proto",
			"dockerfile",
			"gitignore"
		];
		/** 文件名（含 `.gitignore` 这种点开头）是否落在文本接管范围。没有后缀的（Makefile、LICENSE）也当文本。 */
		function isTextPath(path) {
			const normalized = path.replaceAll("\\", "/").toLowerCase();
			const name = normalized.slice(normalized.lastIndexOf("/") + 1);
			if (name === "" || name === "." || name === "..") return false;
			if (TEXT_EXTENSIONS.some((extension) => name.endsWith(`.${extension}`))) return true;
			const rest = name.startsWith(".") ? name.slice(1) : name;
			return rest !== "" && !rest.includes(".");
		}
		// src/client/shell/claim-open.ts
		/**
		* creator UI 开着时，对话里点开的文本和音视频只进工作台。
		* 图片、PDF、Office、非文件地址不截获，仍走 dsh 原预览。
		*/
		function claimCreatorOpen(address, currentSessionId) {
			const parsed = parseFileAddress(address);
			if (parsed === void 0) return void 0;
			if (!isTextPath(parsed.path) && !isMediaPath(parsed.path)) return void 0;
			if (parsed.scope === "session") return {
				sessionId: parsed.sessionId,
				path: parsed.path
			};
			if (currentSessionId === void 0) return void 0;
			return {
				sessionId: currentSessionId,
				path: parsed.path
			};
		}
		/**
		* 原右栏恢复出来的文档标签转交工作台后随即关掉自身，
		* 免得隐藏的原右栏一直占着该文件所在目录的 `changes` 监听句柄。
		*/
		function forwardToWorkbench(input, deps) {
			if (input.absolutePath !== void 0) {
				deps.open(input.sessionId, input.absolutePath);
				deps.close?.();
			} else if (input.status === "failed") {
				deps.missing();
				deps.close?.();
			}
		}
		// src/client/editor/forward.tsx
		/**
		* 只在 creator UI 模式下登记。dsh 把它挂进原右栏；它不渲染编辑器，
		* 只把文件交给工作台并关掉原右栏里那张隐藏标签，释放原右栏持有的目录监听句柄。
		*/
		function createForwardBody(open, missing, t) {
			return function ForwardToCreator(props) {
				const { sessionId } = props;
				const meta = props.useResource(props.resourceAddress);
				const absolutePath = meta.value?.absolutePath;
				const { tab } = props.useTabInfo();
				const revision = tab.navigation.revision;
				(0, react.useEffect)(() => {
					forwardToWorkbench({
						sessionId,
						absolutePath,
						status: meta.status
					}, {
						open,
						missing,
						close: () => {
							tab.actions?.close?.();
						}
					});
				}, [
					absolutePath,
					sessionId,
					revision,
					meta.status,
					tab.actions
				]);
				return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dce-overlay",
					children: t("forward.opened")
				});
			};
		}
		// src/client/editor/save.ts
		/** @returns 写入后的磁盘版本；没写或失败时为 `undefined`。 */
		async function saveDocument(deps, key, force) {
			const { documents } = deps;
			const state = documents.state(key);
			const model = documents.model(key);
			if (state === void 0 || model === void 0 || state.saving) return void 0;
			if (!force && !state.dirty) return void 0;
			const baseVersion = force ? state.conflict?.currentVersion ?? state.version : state.version;
			if (baseVersion === void 0) return void 0;
			const alternativeVersionId = model.getAlternativeVersionId();
			documents.update(key, {
				saving: true,
				message: void 0
			});
			const outcome = await deps.write({
				protocol: 1,
				sessionId: state.sessionId,
				path: state.path,
				text: model.getValue(),
				baseVersion
			});
			if (outcome.ok) {
				documents.markSaved(key, outcome.version, alternativeVersionId);
				return outcome.version;
			}
			if (outcome.code === "stale-version" && "currentVersion" in outcome) documents.update(key, {
				saving: false,
				conflict: {
					kind: "stale",
					currentVersion: outcome.currentVersion
				}
			});
			else if ("message" in outcome) {
				deps.logger.warn("dsh-cursor-edit-ui: 保存 %s 失败（%s）：%s", state.path, outcome.code, outcome.message);
				documents.update(key, {
					saving: false,
					message: outcome.message
				});
			}
		}
		// src/client/explorer/selection.ts
		const EMPTY_SELECTION = {
			items: [],
			anchor: void 0
		};
		/** 只有不按修饰键的单击才打开文件、展开文件夹。 */
		function opensOnClick(mods) {
			return !mods.toggle && !mods.range;
		}
		/** @param order 当前可见的行，自上而下。 */
		function clickSelection(current, order, path, mods) {
			if (mods.range) {
				const { anchor } = current;
				const from = anchor === void 0 ? -1 : order.indexOf(anchor);
				const to = order.indexOf(path);
				if (from < 0 || to < 0) return {
					items: [path],
					anchor
				};
				return {
					items: order.slice(Math.min(from, to), Math.max(from, to) + 1),
					anchor
				};
			}
			if (mods.toggle) return {
				items: current.items.includes(path) ? current.items.filter((item) => item !== path) : [...current.items, path],
				anchor: path
			};
			return {
				items: [path],
				anchor: path
			};
		}
		/** 右键：点在选中项上保持多选；点在别处只选这一项，锚点不动。 */
		function contextSelection(current, path) {
			return current.items.includes(path) ? current : {
				items: [path],
				anchor: current.anchor
			};
		}
		/** 文件或文件夹改名 / 移走后，选中项与锚点跟着换键。 */
		function remapSelection(current, remap) {
			const items = [];
			for (const item of current.items) {
				const next = remap(item);
				if (next !== void 0 && !items.includes(next)) items.push(next);
			}
			return {
				items,
				anchor: current.anchor === void 0 ? void 0 : remap(current.anchor)
			};
		}
		// src/client/explorer/tree-paths.ts
		/** 树内相对键：根为空串，只用 `/` 分隔。 */
		function parentKey(key) {
			const slash = key.lastIndexOf("/");
			return slash < 0 ? "" : key.slice(0, slash);
		}
		function baseName$2(key) {
			return key.slice(key.lastIndexOf("/") + 1);
		}
		/** 工作区顶栏标题：绝对路径最后一段。 */
		function workspaceLabel(root) {
			return baseName$2(root.replaceAll("\\", "/").replace(/\/+$/u, ""));
		}
		/** `key` 是 `ancestor` 本身或在它下面；根包含一切。 */
		function isWithin(key, ancestor) {
			return ancestor === "" || key === ancestor || key.startsWith(`${ancestor}/`);
		}
		/** `from` 改成 `to` 后，`key` 的新键；不受影响时原样返回。 */
		function remapKey(key, from, to) {
			if (key === from) return to;
			return key.startsWith(`${from}/`) ? `${to}${key.slice(from.length)}` : key;
		}
		/** 去掉已被别的选中文件夹包含的项：拖拽、删除只对最外层动手。 */
		function topLevel(keys) {
			return keys.filter((key) => !keys.some((other) => other !== key && isWithin(key, other)));
		}
		/** 能不能把这些项拖进 `dir`：不能拖进自己或子目录；全都已在 `dir` 里也不算。 */
		function canDropInto(sources, dir) {
			if (sources.length === 0) return false;
			if (sources.some((source) => dir !== "" && isWithin(dir, source))) return false;
			return sources.some((source) => parentKey(source) !== dir);
		}
		function isHiddenName(name) {
			return name.startsWith(".");
		}
		/** 路径分隔符、Windows 文件名禁用字符、控制字符。 */
		const FORBIDDEN = /[\\/:*?"<>|\p{Cc}]/u;
		/** @returns 不能用的原因；能用时为 `undefined`。 */
		function nameProblem(name) {
			const trimmed = name.trim();
			if (trimmed === "") return "empty";
			if (trimmed === "." || trimmed === ".." || FORBIDDEN.test(trimmed)) return "invalid";
		}
		function normalized(path) {
			return path.replaceAll("\\", "/").replace(/\/+$/u, "");
		}
		/** Windows 盘符路径不分大小写。 */
		function caseInsensitiveRoot(root) {
			return /^[a-z]:/iu.test(root);
		}
		/** 宿主绝对路径 → 树内相对键；不在根下时为 `undefined`。 */
		function relativeKey(root, absolute) {
			const base = normalized(root);
			const path = normalized(absolute);
			const fold = caseInsensitiveRoot(root) ? (value) => value.toLowerCase() : (value) => value;
			if (fold(path) === fold(base)) return "";
			if (!fold(path).startsWith(`${fold(base)}/`)) return void 0;
			return path.slice(base.length + 1);
		}
		/** 比较两个键用的形式：Windows 根下折成小写。 */
		function keyFolder(root) {
			return caseInsensitiveRoot(root) ? (key) => key.toLowerCase() : (key) => key;
		}
		/** 剪贴板里的路径跟工作目录用同一套分隔符。 */
		function pathSep(root) {
			return caseInsensitiveRoot(root) || root.includes("\\") ? "\\" : "/";
		}
		function withSep(key, sep) {
			return sep === "/" ? key : key.split("/").join("\\");
		}
		function nativeAbsolute(root, key) {
			const sep = pathSep(root);
			const base = root.replace(/[\\/]+$/u, "");
			if (key === "") return base === "" ? root : base;
			return `${base}${sep}${withSep(key, sep)}`;
		}
		function nativeRelative(root, key) {
			return key === "" ? "." : withSep(key, pathSep(root));
		}
		function clipboardPaths(root, keys, kind) {
			const line = kind === "absolute" ? (key) => nativeAbsolute(root, key) : (key) => nativeRelative(root, key);
			return keys.map(line).join("\n");
		}
		function tabClipboardPath(root, absolute, kind) {
			if (root === void 0 || root === "") return absolute;
			const key = relativeKey(root, absolute);
			if (key === void 0) return absolute;
			return kind === "absolute" ? nativeAbsolute(root, key) : nativeRelative(root, key);
		}
		// src/client/explorer/tree.ts
		/** 空目录画新建入口；正在该目录新建时不画（行内输入框已经在）。 */
		function showEmptyCreateActions(node, creatingHere) {
			return node !== void 0 && node.status === "ready" && node.entries.length === 0 && !creatingHere;
		}
		function joinPath(dir, name) {
			return dir === "" ? name : `${dir}/${name}`;
		}
		/** 树内相对键 → `list` / 打开文件要的绝对路径。 */
		function listPath(root, dir) {
			if (dir === "") return root;
			return root.endsWith("/") || root.endsWith("\\") ? `${root}${dir}` : `${root}/${dir}`;
		}
		const collator = new Intl.Collator(void 0, {
			numeric: true,
			sensitivity: "base"
		});
		function sortEntries(entries) {
			return [...entries].sort((a, b) => {
				return (a.type === "directory" ? 0 : 1) - (b.type === "directory" ? 0 : 1) || collator.compare(a.name, b.name);
			});
		}
		function remapKeys(map, from, to) {
			const out = /* @__PURE__ */ new Map();
			for (const [key, value] of map) if (!isWithin(key, from)) out.set(key, value);
			for (const [key, value] of map) if (isWithin(key, from)) out.set(remapKey(key, from, to), value);
			return out;
		}
		var TreeModel = class {
			#version = 0;
			#children = /* @__PURE__ */ new Map();
			#expanded = /* @__PURE__ */ new Set();
			#selection = EMPTY_SELECTION;
			#listeners = /* @__PURE__ */ new Set();
			getSnapshot = () => this.#version;
			subscribe = (listener) => {
				this.#listeners.add(listener);
				return () => {
					this.#listeners.delete(listener);
				};
			};
			reset() {
				this.#children = /* @__PURE__ */ new Map();
				this.#expanded = /* @__PURE__ */ new Set();
				this.#selection = EMPTY_SELECTION;
				this.#emit();
			}
			take() {
				return {
					children: new Map(this.#children),
					expanded: new Set(this.#expanded),
					selection: this.#selection
				};
			}
			restore(snap) {
				this.#children = new Map(snap.children);
				this.#expanded = new Set(snap.expanded);
				this.#selection = snap.selection;
				this.#emit();
			}
			children(dir) {
				return this.#children.get(dir);
			}
			setChildren(dir, children) {
				this.#children.set(dir, children);
				this.#emit();
			}
			isExpanded(dir) {
				return this.#expanded.has(dir);
			}
			/** @returns 切换后是否展开 */
			toggle(dir) {
				const open = !this.#expanded.has(dir);
				if (open) this.#expanded.add(dir);
				else this.#expanded.delete(dir);
				this.#emit();
				return open;
			}
			expand(dir) {
				if (dir === "" || this.#expanded.has(dir)) return;
				this.#expanded.add(dir);
				this.#emit();
			}
			/** 已展开、且祖先链也都展开、已读过的目录（含根）；文件操作与目录监听按它们工作。 */
			loadedDirs() {
				return ["", ...this.#expanded].filter((dir) => this.#children.has(dir) && this.#ancestorsExpanded(dir));
			}
			#ancestorsExpanded(dir) {
				let cur = dir;
				while (cur !== "") {
					if (!this.#expanded.has(cur)) return false;
					const slash = cur.lastIndexOf("/");
					cur = slash < 0 ? "" : cur.slice(0, slash);
				}
				return true;
			}
			/** 文件或文件夹改名 / 移走：父目录条目、展开状态、已读的子项、选择都换到新键下。 */
			remap(from, to) {
				this.#remapParentEntries(from, to);
				this.#children = remapKeys(this.#children, from, to);
				this.#expanded = new Set([...this.#expanded].map((key) => remapKey(key, from, to)));
				this.#selection = remapSelection(this.#selection, (key) => remapKey(key, from, to));
				this.#emit();
			}
			#remapParentEntries(from, to) {
				const fromDir = parentKey(from);
				const fromName = baseName$2(from);
				const toDir = parentKey(to);
				const toName = baseName$2(to);
				const srcNode = this.#children.get(fromDir);
				const movedEntry = srcNode?.status === "ready" ? srcNode.entries.find((entry) => entry.name === fromName) : void 0;
				const fallbackType = this.#children.has(from) || this.#expanded.has(from) ? "directory" : "file";
				const nextEntry = movedEntry === void 0 ? {
					name: toName,
					type: fallbackType
				} : {
					...movedEntry,
					name: toName
				};
				if (fromDir === toDir) {
					if (srcNode?.status === "ready") {
						const entries = srcNode.entries.filter((entry) => entry.name !== toName || entry.name === fromName).map((entry) => entry.name === fromName ? nextEntry : entry);
						this.#children.set(fromDir, {
							...srcNode,
							entries
						});
					}
					return;
				}
				if (srcNode?.status === "ready") this.#children.set(fromDir, {
					...srcNode,
					entries: srcNode.entries.filter((entry) => entry.name !== fromName)
				});
				const dstNode = this.#children.get(toDir);
				if (dstNode?.status === "ready" && !dstNode.entries.some((entry) => entry.name === toName)) this.#children.set(toDir, {
					...dstNode,
					entries: [...dstNode.entries, nextEntry]
				});
			}
			/** 删掉的项：连同下面的展开状态、子项与选择一起忘掉。 */
			forget(key) {
				for (const dir of [...this.#children.keys()]) if (isWithin(dir, key)) this.#children.delete(dir);
				for (const dir of [...this.#expanded]) if (isWithin(dir, key)) this.#expanded.delete(dir);
				this.#selection = remapSelection(this.#selection, (item) => isWithin(item, key) ? void 0 : item);
				this.#emit();
			}
			selection() {
				return this.#selection;
			}
			setSelection(selection) {
				if (selection === this.#selection) return;
				this.#selection = selection;
				this.#emit();
			}
			rows() {
				const out = [];
				const walk = (dir, depth) => {
					const node = this.#children.get(dir);
					if (node?.status !== "ready") return;
					for (const entry of sortEntries(node.entries)) {
						const path = joinPath(dir, entry.name);
						const expanded = entry.type === "directory" && this.#expanded.has(path);
						out.push({
							path,
							name: entry.name,
							type: entry.type,
							depth,
							expanded,
							hidden: isHiddenName(entry.name)
						});
						if (expanded) walk(path, depth + 1);
					}
				};
				walk("", 0);
				return out;
			}
			#emit() {
				this.#version += 1;
				for (const listener of this.#listeners) listener();
			}
		};
		// src/client/explorer/dir-watch.ts
		/**
		* 根目录和已展开文件夹各订一路 `changes`。
		* 目录每帧都要重列（子项变化不一定改目录 version）；`absent` 单独通知。
		*/
		var TreeDirWatch = class {
			#deps;
			#watches = /* @__PURE__ */ new Map();
			constructor(deps) {
				this.#deps = deps;
			}
			sync(input) {
				if (input === void 0) {
					this.#clear();
					return;
				}
				const wanted = new Set(input.dirs);
				for (const [dir, watch] of this.#watches) {
					if (wanted.has(dir) && watch.sessionId === input.sessionId && watch.root === input.root) continue;
					watch.controller.abort();
					this.#watches.delete(dir);
				}
				for (const dir of input.dirs) {
					if (this.#watches.has(dir)) continue;
					const watch = {
						sessionId: input.sessionId,
						root: input.root,
						path: listPath(input.root, dir),
						controller: new AbortController()
					};
					this.#watches.set(dir, watch);
					this.#follow(dir, watch);
				}
			}
			dispose() {
				this.#clear();
			}
			#clear() {
				for (const watch of this.#watches.values()) watch.controller.abort();
				this.#watches.clear();
			}
			async #follow(dir, watch) {
				const { signal } = watch.controller;
				try {
					for await (const frame of this.#deps.changes(watch.sessionId, watch.path, signal)) {
						if (signal.aborted) return;
						if (frame.kind === "change" && "absent" in frame.change) this.#deps.onAbsent(dir);
						else this.#deps.onInvalidate(dir);
					}
				} catch (error) {
					if (signal.aborted) return;
					this.#deps.logger?.warn("dsh-cursor-edit-ui: 订阅目录 %s 的磁盘变化失败：%s", watch.path, error instanceof Error ? error.message : String(error));
				} finally {
					if (this.#watches.get(dir) === watch) this.#watches.delete(dir);
				}
			}
		};
		// src/client/explorer/fs-client.ts
		/** 失败码 → 给人看的话。`name` 是出事的那一项：重名时是目标名，找不到时是原来那一项。 */
		function fsFailureText(t, code, name, message) {
			if (code === "exists") return t("fs.exists", { name });
			if (code === "sandbox") return t("fs.sandbox");
			if (code === "not-found") return t("fs.notFound", { name });
			return t("fs.failed", { message });
		}
		async function fsCall(connection, call) {
			return rpcVoid(connection, FS_ENDPOINT, {
				protocol: 1,
				...call
			});
		}
		async function revealCall(connection, sessionId, path) {
			return rpcVoid(connection, REVEAL_ENDPOINT, {
				protocol: 1,
				sessionId,
				path
			});
		}
		async function rpcVoid(connection, endpoint, request) {
			try {
				const result = await connection.rpc.call("/api", endpoint, { args: { args: request } });
				if (result.ok) return { ok: true };
				return {
					ok: false,
					code: result.error.code,
					message: result.error.message
				};
			} catch (error) {
				return {
					ok: false,
					code: "transport",
					message: error instanceof Error ? error.message : String(error)
				};
			}
		}
		// src/client/explorer/controller.ts
		const IDLE = {
			edit: void 0,
			notice: void 0,
			dropTarget: void 0,
			revealed: void 0,
			busy: false
		};
		/** 文件栏的状态与文件操作；界面只管画和转发事件。 */
		var ExplorerController = class {
			tree = new TreeModel();
			#deps;
			#stash = /* @__PURE__ */ new Map();
			#sessionId;
			#root;
			#abort;
			#view = IDLE;
			#dragging = [];
			#seq = 0;
			#locateSeq = 0;
			#listeners = /* @__PURE__ */ new Set();
			#watch;
			#dirty = /* @__PURE__ */ new Set();
			#reading = /* @__PURE__ */ new Map();
			constructor(deps) {
				this.#deps = deps;
				this.#watch = new TreeDirWatch({
					changes: (sessionId, path, signal) => {
						const follow = this.#deps.changes;
						if (follow === void 0) return (async function* () {})();
						return follow(sessionId, path, signal);
					},
					onInvalidate: (dir) => {
						this.#invalidate(dir);
					},
					onAbsent: (dir) => {
						this.#dirGone(dir);
					},
					...deps.logger === void 0 ? {} : { logger: deps.logger }
				});
			}
			getSnapshot = () => this.#view;
			subscribe = (listener) => {
				this.#listeners.add(listener);
				return () => {
					this.#listeners.delete(listener);
				};
			};
			get sessionId() {
				return this.#sessionId;
			}
			/** 换项目换一份树；同一项目只换会话 id，展开状态留下。 */
			bind(sessionId, root) {
				const nextRoot = root === "" ? void 0 : root;
				if (sessionId === this.#sessionId && nextRoot === this.#root) return;
				if (nextRoot === this.#root && nextRoot !== void 0) {
					this.#sessionId = sessionId;
					this.#dragging = [];
					this.#patch({
						dropTarget: void 0,
						edit: void 0
					});
					this.#syncWatches();
					return;
				}
				this.#stashCurrent();
				this.#abort?.abort();
				this.#abort = void 0;
				this.#sessionId = sessionId;
				this.#root = nextRoot;
				this.#dragging = [];
				this.#set(IDLE);
				if (this.#sessionId === void 0 || this.#root === void 0) {
					this.tree.reset();
					this.#syncWatches();
					return;
				}
				const saved = this.#stash.get(this.#root);
				this.#abort = new AbortController();
				if (saved !== void 0) {
					this.tree.restore(saved);
					this.#syncWatches();
					this.#refresh(this.tree.loadedDirs());
					return;
				}
				this.tree.reset();
				this.load("");
			}
			#stashCurrent() {
				if (this.#root === void 0) return;
				this.#stash.set(this.#root, this.tree.take());
			}
			unbind() {
				this.bind(void 0, void 0);
			}
			/** `quiet`：文件操作后的重读，旧子项留着直到新结果到，不闪「正在读取」。 */
			async load(dir, quiet = false) {
				const sessionId = this.#sessionId;
				const root = this.#root;
				const signal = this.#abort?.signal;
				if (sessionId === void 0 || root === void 0 || signal === void 0) return;
				if (!quiet || this.tree.children(dir) === void 0) this.tree.setChildren(dir, { status: "loading" });
				this.#syncWatches();
				const failed = (message) => {
					this.tree.setChildren(dir, {
						status: "failed",
						message: this.#deps.t("explorer.loadFailed", { message })
					});
				};
				try {
					const result = await this.#deps.list(sessionId, listPath(root, dir), signal);
					if (signal.aborted) return;
					if (result.ok) this.tree.setChildren(dir, {
						status: "ready",
						entries: result.value.entries,
						truncated: result.value.truncated
					});
					else failed(result.error.message);
				} catch (error) {
					if (signal.aborted) return;
					failed(error instanceof Error ? error.message : String(error));
				}
				if (!signal.aborted) this.#syncWatches();
			}
			async #refresh(dirs) {
				const loaded = new Set(this.tree.loadedDirs());
				await Promise.all([...new Set(dirs)].filter((dir) => loaded.has(dir) || this.tree.isExpanded(dir)).map((dir) => this.load(dir, true)));
			}
			async refresh() {
				await this.#refresh(["", ...this.tree.loadedDirs()]);
			}
			#abs(key) {
				return listPath(this.#root ?? "", key);
			}
			click(row, mods, order) {
				this.tree.setSelection(clickSelection(this.tree.selection(), order, row.path, mods));
				if (!opensOnClick(mods) || this.#sessionId === void 0) return;
				if (row.type === "directory") {
					const open = this.tree.toggle(row.path);
					this.#syncWatches();
					if (open) this.load(row.path, this.tree.children(row.path) !== void 0);
				} else if (row.type === "file") this.#deps.open(this.#sessionId, this.#abs(row.path));
			}
			clearSelection() {
				this.tree.setSelection(EMPTY_SELECTION);
			}
			/**
			* 切到标签或从对话打开文件时，展开祖先文件夹、列出并选中该文件，好滚入视野。
			* `absolute` 是宿主绝对路径。
			*/
			async locate(absolute) {
				const sessionId = this.#sessionId;
				const root = this.#root;
				if (sessionId === void 0 || root === void 0) return void 0;
				const key = relativeKey(root, absolute);
				if (key === void 0 || key === "") return void 0;
				const seq = ++this.#locateSeq;
				const fold = keyFolder(root);
				const parts = key.split("/");
				let dir = "";
				for (let i = 0; i < parts.length - 1; i++) {
					if (seq !== this.#locateSeq || this.#sessionId !== sessionId) return void 0;
					if (this.tree.children(dir)?.status !== "ready") {
						await this.load(dir, this.tree.children(dir) !== void 0);
						if (seq !== this.#locateSeq || this.#sessionId !== sessionId) return void 0;
					}
					const node = this.tree.children(dir);
					const segment = parts[i];
					if (segment === void 0) return void 0;
					const name = node?.status === "ready" ? node.entries.find((entry) => fold(entry.name) === fold(segment))?.name ?? segment : segment;
					dir = joinPath(dir, name);
					this.tree.expand(dir);
					this.#syncWatches();
				}
				if (dir !== "" && this.tree.children(dir)?.status !== "ready") {
					if (seq !== this.#locateSeq || this.#sessionId !== sessionId) return void 0;
					await this.load(dir, this.tree.children(dir) !== void 0);
					if (seq !== this.#locateSeq || this.#sessionId !== sessionId) return void 0;
				}
				const last = parts.at(-1);
				if (last === void 0) return void 0;
				const node = this.tree.children(dir);
				const exact = node?.status === "ready" ? node.entries.find((entry) => fold(entry.name) === fold(last))?.name ?? last : last;
				const target = joinPath(dir, exact);
				this.tree.setSelection({
					items: [target],
					anchor: target
				});
				return target;
			}
			/** 标签右键「在文件栏中定位」：展开祖先文件夹、单选该文件并通知视图滚到中间。 */
			async revealInTree(absolute) {
				const key = await this.locate(absolute);
				if (key === void 0) return;
				this.#seq += 1;
				this.#patch({ revealed: {
					seq: this.#seq,
					key
				} });
			}
			/** 右键：先按规则改选择，再给出菜单目标。 */
			menuTarget(row) {
				if (this.#sessionId === void 0) return void 0;
				if (row === void 0) {
					this.clearSelection();
					return {
						sessionId: this.#sessionId,
						key: null,
						keys: [],
						dir: ""
					};
				}
				const selection = contextSelection(this.tree.selection(), row.path);
				this.tree.setSelection(selection);
				const dir = row.type === "directory" ? row.path : parentKey(row.path);
				return {
					sessionId: this.#sessionId,
					key: row.path,
					keys: selection.items,
					dir
				};
			}
			beginCreate(dir, entry) {
				if (dir !== "") {
					this.tree.expand(dir);
					this.#syncWatches();
					if (this.tree.children(dir) === void 0) this.load(dir);
				}
				this.#patch({ edit: {
					kind: "create",
					entry,
					dir
				} });
			}
			async beginRename(key) {
				if (!await this.#ensureClean([key])) return;
				this.#patch({ edit: {
					kind: "rename",
					key
				} });
			}
			cancelEdit() {
				if (this.#view.edit !== void 0) this.#patch({ edit: void 0 });
			}
			/** @returns 编辑是否结束（失败时留着输入框让人改）。 */
			async commitEdit(name) {
				const edit = this.#view.edit;
				const sessionId = this.#sessionId;
				if (edit === void 0 || sessionId === void 0 || this.#view.busy) return true;
				const trimmed = name.trim();
				const problem = nameProblem(trimmed);
				const unchanged = edit.kind === "rename" && trimmed === baseName$2(edit.key);
				if (problem === "empty" || unchanged) {
					this.cancelEdit();
					return true;
				}
				if (problem === "invalid") {
					this.#notify(this.#deps.t("fs.badName", { name: trimmed }));
					return false;
				}
				const dir = edit.kind === "create" ? edit.dir : parentKey(edit.key);
				const key = joinPath(dir, trimmed);
				const snapshot = edit.kind === "rename" ? this.tree.take() : void 0;
				if (edit.kind === "rename") {
					this.#pauseWatchesUnder([edit.key]);
					this.tree.remap(edit.key, key);
					this.tree.setSelection({
						items: [key],
						anchor: key
					});
					this.#patch({
						busy: true,
						edit: void 0
					});
				} else this.#patch({ busy: true });
				const outcome = edit.kind === "create" ? await this.#deps.fs({
					sessionId,
					op: edit.entry === "file" ? "create" : "mkdir",
					path: this.#abs(key)
				}) : await this.#deps.fs({
					sessionId,
					op: "rename",
					path: this.#abs(edit.key),
					to: this.#abs(key)
				});
				if (sessionId !== this.#sessionId) return true;
				if (!outcome.ok) {
					if (snapshot !== void 0) this.tree.restore(snapshot);
					this.#patch({
						busy: false,
						edit
					});
					if (edit.kind === "rename") this.#resumeWatches();
					this.#fail(outcome, edit.kind === "rename" && outcome.code === "not-found" ? baseName$2(edit.key) : trimmed);
					if (outcome.code === "not-found") this.#refresh([dir]);
					return false;
				}
				this.#patch({
					busy: false,
					edit: void 0
				});
				if (edit.kind === "rename") {
					await this.#deps.follow.moved(this.#root ?? "", edit.key, key);
					this.#resumeWatches();
				}
				await this.#refresh([dir]);
				this.tree.setSelection({
					items: [key],
					anchor: key
				});
				if (edit.kind === "create" && edit.entry === "file") this.#deps.open(sessionId, this.#abs(key));
				return true;
			}
			async copyPaths(keys, kind) {
				if (keys.length === 0 || this.#root === void 0) return;
				try {
					await this.#deps.clipboard.writeText(clipboardPaths(this.#root, keys, kind));
				} catch (error) {
					this.#notify(this.#deps.t("fs.failed", { message: error instanceof Error ? error.message : String(error) }));
				}
			}
			async reveal(key) {
				const sessionId = this.#sessionId;
				if (sessionId === void 0 || this.#root === void 0) return;
				const outcome = await this.#deps.reveal(sessionId, this.#abs(key));
				if (sessionId !== this.#sessionId) return;
				if (!outcome.ok) this.#fail(outcome, baseName$2(key));
			}
			/** 立刻删，不确认。 */
			async requestDelete(keys) {
				const top = topLevel(keys);
				const sessionId = this.#sessionId;
				if (top.length === 0 || sessionId === void 0 || this.#view.busy) return;
				this.#patch({ busy: true });
				this.#pauseWatchesUnder(top);
				let failure;
				for (const key of top) {
					const outcome = await this.#deps.fs({
						sessionId,
						op: "delete",
						path: this.#abs(key)
					});
					if (sessionId !== this.#sessionId) return;
					if (outcome.ok || outcome.code === "not-found") {
						this.tree.forget(key);
						this.#deps.follow.closeUnder(this.#root ?? "", [key]);
					}
					if (!outcome.ok) failure ??= {
						outcome,
						key
					};
				}
				this.#patch({ busy: false });
				this.#resumeWatches();
				if (failure !== void 0) this.#fail(failure.outcome, baseName$2(failure.key));
				await this.#refresh(top.map(parentKey));
			}
			/** @returns 拖走哪些项：拖的是选中项就拖全部选中项，否则只拖这一项并选中它。 */
			startDrag(key) {
				const selection = contextSelection(this.tree.selection(), key);
				this.tree.setSelection(selection);
				this.#dragging = topLevel(selection.items);
				return this.#dragging;
			}
			/** 正在拖的是不是本文件栏里的项（外面拖进来的文件不管）。 */
			isDragging() {
				return this.#dragging.length > 0;
			}
			/** @returns 能不能放进 `dir`。 */
			dragOver(dir) {
				const ok = canDropInto(this.#dragging, dir);
				const target = ok ? dir : void 0;
				if (target !== this.#view.dropTarget) this.#patch({ dropTarget: target });
				return ok;
			}
			dragLeave() {
				if (this.#view.dropTarget !== void 0) this.#patch({ dropTarget: void 0 });
			}
			endDrag() {
				this.#dragging = [];
				this.dragLeave();
			}
			async drop(dir) {
				const sources = this.#dragging.filter((source) => parentKey(source) !== dir);
				const valid = canDropInto(this.#dragging, dir);
				this.endDrag();
				const sessionId = this.#sessionId;
				if (!valid || sessionId === void 0 || this.#view.busy || !await this.#ensureClean(sources)) return;
				this.#patch({ busy: true });
				this.#pauseWatchesUnder(sources);
				const touched = /* @__PURE__ */ new Set([dir]);
				for (const source of sources) {
					const to = joinPath(dir, baseName$2(source));
					const outcome = await this.#deps.fs({
						sessionId,
						op: "move",
						path: this.#abs(source),
						to: this.#abs(to)
					});
					if (sessionId !== this.#sessionId) return;
					touched.add(parentKey(source));
					if (!outcome.ok) {
						this.#fail(outcome, outcome.code === "exists" ? baseName$2(to) : baseName$2(source));
						continue;
					}
					this.tree.remap(source, to);
					await this.#deps.follow.moved(this.#root ?? "", source, to);
				}
				this.#patch({ busy: false });
				if (dir !== "") this.tree.expand(dir);
				this.#resumeWatches();
				await this.#refresh(touched);
			}
			dismissNotice(seq) {
				if (this.#view.notice?.seq === seq) this.#patch({ notice: void 0 });
			}
			/** 改名、移动前先写出还在编辑器里的字。 */
			async #ensureClean(keys) {
				const unsaved = this.#deps.follow.unsavedKeys(this.#root ?? "", keys);
				if (unsaved.length === 0) return true;
				return await this.#deps.flush(unsaved);
			}
			#syncWatches() {
				if (this.#deps.changes === void 0 || this.#sessionId === void 0 || this.#root === void 0) {
					this.#watch.sync(void 0);
					return;
				}
				this.#watch.sync({
					sessionId: this.#sessionId,
					root: this.#root,
					dirs: this.tree.loadedDirs()
				});
			}
			/** 改名 / 移动 / 删除前先退订该文件夹与子文件夹、以及其下已打开标签的监听。 */
			#pauseWatchesUnder(keys) {
				if (this.#root === void 0) return;
				const fold = keyFolder(this.#root);
				const folded = keys.map(fold);
				const under = (dir) => {
					const mine = fold(dir);
					return folded.some((base) => mine === base || mine.startsWith(`${base}/`));
				};
				if (this.#deps.changes !== void 0 && this.#sessionId !== void 0) this.#watch.sync({
					sessionId: this.#sessionId,
					root: this.#root,
					dirs: this.tree.loadedDirs().filter((dir) => !under(dir))
				});
				this.#deps.follow.pauseUnder?.(this.#root, keys);
			}
			#resumeWatches() {
				this.#syncWatches();
				this.#deps.follow.resume?.();
			}
			#invalidate(dir) {
				if (this.#sessionId === void 0 || this.#root === void 0) return;
				this.#dirty.add(dir);
				if (this.#reading.has(dir)) return;
				const run = this.#drain(dir);
				this.#reading.set(dir, run);
			}
			async #drain(dir) {
				try {
					while (this.#dirty.has(dir) && this.#sessionId !== void 0) {
						this.#dirty.delete(dir);
						await this.load(dir, true);
					}
				} finally {
					this.#reading.delete(dir);
				}
			}
			#dirGone(dir) {
				if (dir === "") {
					this.#invalidate("");
					return;
				}
				this.tree.forget(dir);
				this.#syncWatches();
				this.#invalidate(parentKey(dir));
			}
			#fail(outcome, name) {
				this.#notify(fsFailureText(this.#deps.t, outcome.code, name, outcome.message));
			}
			#notify(text) {
				this.#seq += 1;
				this.#patch({ notice: {
					seq: this.#seq,
					text
				} });
			}
			#patch(patch) {
				this.#set({
					...this.#view,
					...patch
				});
			}
			#set(view) {
				if (view === this.#view) return;
				this.#view = view;
				for (const listener of this.#listeners) listener();
			}
		};
		// src/client/explorer/icons.tsx
		function SketchFolder({ open }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
				className: "cui-icon cui-icon-folder",
				width: "16",
				height: "16",
				viewBox: "0 0 16 16",
				"aria-hidden": "true",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
					fill: "none",
					stroke: "currentColor",
					strokeWidth: "1.2",
					strokeLinejoin: "round",
					d: open ? "M1.5 4.5v8h11l2-5.5H4l-2.5 5.5M1.5 4.5V3h4l1.5 1.5h5.5V7" : "M1.5 3h4l1.5 1.5h7.5v8h-13z"
				})
			});
		}
		function SketchFile() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
				className: "cui-icon cui-icon-file",
				width: "16",
				height: "16",
				viewBox: "0 0 16 16",
				"aria-hidden": "true",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
					fill: "none",
					stroke: "currentColor",
					strokeWidth: "1.2",
					strokeLinejoin: "round",
					d: "M3.5 1.5h6l3 3v10h-9zM9.5 1.5v3h3"
				})
			});
		}
		/** 与 dsh 自带文件树同款：文件夹开 / 合两种，文件按类型着色。 */
		function EntryIcon({ name, type, expanded }) {
			if (type === "directory") {
				const Folder = expanded ? _deepseek_ai_dsh_client_ui_primitives.IconFolderOpenRegular : _deepseek_ai_dsh_client_ui_primitives.IconFolderCloseRegular;
				return Folder === void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(SketchFolder, { open: expanded }) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Folder, {
					size: 16,
					className: "cui-icon cui-icon-folder"
				});
			}
			const { FileTypeIcon, classifyFileType } = _deepseek_ai_dsh_client_ui_primitives;
			if (FileTypeIcon === void 0 || classifyFileType === void 0) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(SketchFile, {});
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(FileTypeIcon, {
				kind: classifyFileType(name),
				size: 16,
				className: "cui-icon"
			});
		}
		function RefreshIcon() {
			const Refresh = _deepseek_ai_dsh_client_ui_primitives.IconRefreshOutlineRegular;
			if (Refresh !== void 0) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Refresh, {
				size: 14,
				className: "cui-icon"
			});
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
				className: "cui-icon",
				width: "14",
				height: "14",
				viewBox: "0 0 16 16",
				fill: "none",
				"aria-hidden": "true",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
					stroke: "currentColor",
					strokeWidth: "1.2",
					strokeLinecap: "round",
					strokeLinejoin: "round",
					d: "M14.5 8A6.5 6.5 0 1 1 13 3.6L14.5 5.1M14.5 1.5V5.1H10.9"
				})
			});
		}
		// src/client/explorer/scroll-row.ts
		/** 行已在可视区（含贴边）时不跳；否则滚到容器中间。 */
		function centeredScrollTop(scrollTop, clientHeight, rowTop, rowHeight, margin = 12) {
			const viewBottom = scrollTop + clientHeight;
			const rowBottom = rowTop + rowHeight;
			if (rowTop >= scrollTop + margin && rowBottom <= viewBottom - margin) return scrollTop;
			return Math.max(0, rowTop - (clientHeight - rowHeight) / 2);
		}
		/** 改文件树自己的 scrollTop，不走 scrollIntoView（会滚错祖先或贴边看不见）。 */
		function scrollRowIntoScroller(scroller, row) {
			const s = scroller.getBoundingClientRect();
			const r = row.getBoundingClientRect();
			const rowTop = r.top - s.top + scroller.scrollTop;
			scroller.scrollTop = centeredScrollTop(scroller.scrollTop, scroller.clientHeight, rowTop, r.height);
		}
		// src/client/explorer/paths-drag.ts
		/** 文件栏拖到对话输入框用的载荷；树内搬家仍读同一份。 */
		const PATHS_DRAG_TYPE = "application/x-dsh-cursor-edit-ui-paths";
		const VERSION$1 = 1;
		function serializePathsDrag(items) {
			return JSON.stringify({
				v: VERSION$1,
				items
			});
		}
		function asItem(value) {
			if (typeof value === "string" && value !== "") return {
				path: value,
				type: "file"
			};
			if (typeof value !== "object" || value === null) return void 0;
			const { path, type } = value;
			if (typeof path !== "string" || path === "") return void 0;
			if (type !== "file" && type !== "directory") return void 0;
			return {
				path,
				type
			};
		}
		function parsePathsDrag(raw) {
			let value;
			try {
				value = JSON.parse(raw);
			} catch {
				return;
			}
			if (Array.isArray(value)) {
				const items = value.map(asItem).filter((item) => item !== void 0);
				return items.length === value.length && items.length > 0 ? items : void 0;
			}
			if (typeof value !== "object" || value === null) return void 0;
			const { v, items } = value;
			if (v !== VERSION$1 || !Array.isArray(items)) return void 0;
			const parsed = items.map(asItem);
			if (parsed.some((item) => item === void 0)) return void 0;
			const ok = parsed.filter((item) => item !== void 0);
			return ok.length > 0 ? ok : void 0;
		}
		function dragItemsFor(keys, types) {
			return keys.map((path) => ({
				path,
				type: types.get(path) === "directory" ? "directory" : "file"
			}));
		}
		function shouldCopyOntoComposer(input) {
			return input.overComposer && input.types.includes("application/x-dsh-cursor-edit-ui-paths");
		}
		function isComposerElement(el) {
			return el !== null && el.closest("[data-composer-card], [data-composer-input]") != null;
		}
		/** 输入框里落下的常常是文本节点，closest 要从父元素走。 */
		function dropElement(target) {
			if (target === null || target === void 0) return null;
			if (typeof target === "object" && "closest" in target && typeof target.closest === "function") return target;
			return ("parentElement" in target ? target.parentElement : null) ?? null;
		}
		// src/client/explorer/composer-drop.ts
		/**
		* 在捕获阶段接住拖到输入卡片的文件栏项，避免 Lexical 先把路径当纯文本贴进去。
		* 树内搬家不经过这里：落点不是输入卡片。
		*/
		function installComposerPathDrop(target, onDrop) {
			const typesOf = (event) => {
				const dt = event.dataTransfer;
				return dt === null ? void 0 : [...dt.types];
			};
			const accept = (event) => {
				const types = typesOf(event);
				if (types === void 0) return false;
				return shouldCopyOntoComposer({
					types,
					overComposer: isComposerElement(dropElement(event.target))
				});
			};
			const onDragOver = (event) => {
				if (!accept(event)) return;
				event.preventDefault();
				const dt = event.dataTransfer;
				if (dt !== null) dt.dropEffect = "copy";
			};
			const onDropEvent = (event) => {
				if (!accept(event)) return;
				event.preventDefault();
				event.stopPropagation();
				const dt = event.dataTransfer;
				if (dt === null) return;
				const items = parsePathsDrag(dt.getData(PATHS_DRAG_TYPE));
				if (items !== void 0 && items.length > 0) onDrop(items);
			};
			target.addEventListener("dragover", onDragOver, true);
			target.addEventListener("drop", onDropEvent, true);
			return () => {
				target.removeEventListener("dragover", onDragOver, true);
				target.removeEventListener("drop", onDropEvent, true);
			};
		}
		// src/client/explorer/FileTree.tsx
		const NOTICE_MS = 5e3;
		/** 右键菜单关闭时会把焦点还给行按钮；刚出现的输入框这段时间里失焦不算放弃。 */
		const BLUR_GRACE_MS = 300;
		const indent = (depth) => ({ paddingLeft: `${String(10 + depth * 18)}px` });
		function modifiers(event) {
			return {
				toggle: event.ctrlKey || event.metaKey,
				range: event.shiftKey
			};
		}
		/** 行内输入框：Enter 确定、Esc 放弃、点别处按当前内容确定。 */
		function NameInput({ initial, depth, icon, label, onCommit, onCancel }) {
			const ref = (0, react.useRef)(null);
			const [value, setValue] = (0, react.useState)(initial);
			const mountedAt = (0, react.useRef)(Date.now());
			const settled = (0, react.useRef)(false);
			const focus = () => {
				const input = ref.current;
				if (input === null) return;
				input.focus();
				const dot = initial.lastIndexOf(".");
				input.setSelectionRange(0, dot > 0 ? dot : initial.length);
			};
			(0, react.useEffect)(() => {
				const frame = requestAnimationFrame(focus);
				return () => {
					cancelAnimationFrame(frame);
				};
			}, []);
			const commit = async (fromBlur) => {
				if (settled.current) return;
				settled.current = true;
				if (await onCommit(value)) return;
				if (fromBlur) {
					onCancel();
					return;
				}
				settled.current = false;
				ref.current?.focus();
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "cui-row cui-row-edit",
				style: indent(depth),
				onClick: (event) => {
					event.stopPropagation();
				},
				children: [icon, /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
					ref,
					className: "cui-row-input",
					value,
					"aria-label": label,
					spellCheck: false,
					onChange: (event) => {
						setValue(event.target.value);
					},
					onKeyDown: (event) => {
						event.stopPropagation();
						if (event.key === "Enter") commit(false);
						else if (event.key === "Escape") {
							settled.current = true;
							onCancel();
						}
					},
					onBlur: () => {
						if (Date.now() - mountedAt.current < BLUR_GRACE_MS) {
							requestAnimationFrame(focus);
							return;
						}
						commit(true);
					}
				})]
			});
		}
		function Hint({ tree, dir, depth, creating, t, onCreate }) {
			const node = tree.children(dir);
			const style = indent(depth);
			if (node === void 0 || node.status === "loading") return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "cui-row-hint",
				style,
				children: t("explorer.loading")
			});
			if (node.status === "failed") return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "cui-row-hint",
				style,
				children: node.message
			});
			if (showEmptyCreateActions(node, creating)) {
				const pane = dir === "";
				return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: pane ? "cui-empty-actions cui-empty-actions-pane" : "cui-empty-actions",
					style: pane ? void 0 : style,
					onClick: (event) => {
						event.stopPropagation();
					},
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: "cui-empty-action",
						"data-empty-create": "file",
						onClick: () => {
							onCreate("file");
						},
						children: t("menu.newFile")
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: "cui-empty-action",
						"data-empty-create": "directory",
						onClick: () => {
							onCreate("directory");
						},
						children: t("menu.newFolder")
					})]
				});
			}
			if (node.status === "ready" && node.truncated) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "cui-row-hint",
				style,
				children: t("explorer.truncated")
			});
			return null;
		}
		function createFileTree(deps) {
			const { controller, tabs, t } = deps;
			const tree = controller.tree;
			return function CreatorFileTree({ sessionId, root }) {
				const treeVersion = (0, react.useSyncExternalStore)(tree.subscribe, tree.getSnapshot, tree.getSnapshot);
				const view = (0, react.useSyncExternalStore)(controller.subscribe, controller.getSnapshot, controller.getSnapshot);
				const snap = (0, react.useSyncExternalStore)(tabs.subscribe, tabs.getSnapshot, tabs.getSnapshot);
				const treeRef = (0, react.useRef)(null);
				const pendingLocate = (0, react.useRef)(void 0);
				(0, react.useEffect)(() => {
					controller.bind(sessionId, root);
					return () => {
						controller.unbind();
					};
				}, [sessionId, root]);
				(0, react.useEffect)(() => {
					if (sessionId === void 0) return void 0;
					return installComposerPathDrop(document, (items) => {
						deps.addFilesToChat(sessionId, items);
					});
				}, [sessionId]);
				const notice = view.notice;
				(0, react.useEffect)(() => {
					if (notice === void 0) return void 0;
					const timer = setTimeout(() => {
						controller.dismissNotice(notice.seq);
					}, NOTICE_MS);
					return () => {
						clearTimeout(timer);
					};
				}, [notice]);
				const activePath = snap.tabs.find((tab) => tab.key === snap.active)?.path;
				const revealCurrent = () => {
					const tree = treeRef.current;
					const el = tree?.querySelector("[data-current=\"true\"]");
					if (tree instanceof HTMLElement && el instanceof HTMLElement) scrollRowIntoScroller(tree, el);
				};
				(0, react.useEffect)(() => {
					if (activePath === void 0 || sessionId === void 0 || root === void 0 || root === "") {
						pendingLocate.current = void 0;
						return;
					}
					let cancelled = false;
					pendingLocate.current = activePath;
					controller.locate(activePath).then(() => {
						if (cancelled) return;
						requestAnimationFrame(() => {
							if (cancelled) return;
							revealCurrent();
							pendingLocate.current = void 0;
						});
					});
					return () => {
						cancelled = true;
					};
				}, [
					activePath,
					snap.locateAt,
					sessionId,
					root
				]);
				(0, react.useLayoutEffect)(() => {
					if (pendingLocate.current === void 0) return;
					revealCurrent();
				}, [
					activePath,
					treeVersion,
					snap.locateAt
				]);
				(0, react.useLayoutEffect)(() => {
					const key = view.revealed?.key;
					const tree = treeRef.current;
					if (key === void 0 || !(tree instanceof HTMLElement)) return;
					const el = Array.from(tree.querySelectorAll("[data-path]")).find((node) => node.dataset.path === key);
					if (el !== void 0) scrollRowIntoScroller(tree, el);
				}, [view.revealed]);
				if (sessionId === void 0 || root === void 0 || root === "") return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "cui-row-hint",
					children: t("creator.noSession")
				});
				const fold = keyFolder(root);
				const foldedKey = (path) => {
					const key = relativeKey(root, path);
					return key === void 0 ? void 0 : fold(key);
				};
				const current = activePath === void 0 ? void 0 : foldedKey(activePath);
				const rows = tree.rows();
				const order = rows.map((row) => row.path);
				const selected = new Set(tree.selection().items);
				const openMenu = (event, row) => {
					event.preventDefault();
					event.stopPropagation();
					const target = controller.menuTarget(row);
					if (target !== void 0) deps.openMenu(target, {
						x: event.clientX,
						y: event.clientY
					});
				};
				const dragOver = (event, dir) => {
					if (!controller.isDragging()) return;
					event.stopPropagation();
					if (!controller.dragOver(dir)) return;
					event.preventDefault();
					event.dataTransfer.dropEffect = "move";
				};
				const drop = (event, dir) => {
					if (!controller.isDragging()) return;
					event.preventDefault();
					event.stopPropagation();
					controller.drop(dir);
				};
				const createRow = (dir, depth) => {
					const edit = view.edit;
					if (edit?.kind !== "create" || edit.dir !== dir) return null;
					return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(NameInput, {
						initial: "",
						depth,
						icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(EntryIcon, {
							name: "",
							type: edit.entry,
							expanded: false
						}),
						label: t(edit.entry === "file" ? "menu.newFile" : "menu.newFolder"),
						onCommit: (name) => controller.commitEdit(name),
						onCancel: () => {
							controller.cancelEdit();
						}
					}, `create:${dir}:${edit.entry}`);
				};
				const renderRow = (row) => {
					const edit = view.edit;
					const icon = /* @__PURE__ */ (0, react_jsx_runtime.jsx)(EntryIcon, {
						name: row.name,
						type: row.type,
						expanded: row.expanded
					});
					if (edit?.kind === "rename" && edit.key === row.path) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(NameInput, {
						initial: row.name,
						depth: row.depth,
						icon,
						label: t("menu.rename"),
						onCommit: (name) => controller.commitEdit(name),
						onCancel: () => {
							controller.cancelEdit();
						}
					});
					const dir = row.type === "directory" ? row.path : parentKey(row.path);
					return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
						type: "button",
						role: "treeitem",
						className: "cui-row",
						style: indent(row.depth),
						draggable: true,
						"data-path": row.path,
						"data-type": row.type,
						"aria-selected": selected.has(row.path),
						"aria-expanded": row.type === "directory" ? row.expanded : void 0,
						"data-selected": selected.has(row.path) ? "true" : "false",
						"data-current": row.type === "file" && current === fold(row.path) ? "true" : "false",
						"data-hidden": row.hidden ? "true" : "false",
						"data-drop": row.type === "directory" && view.dropTarget === row.path ? "true" : "false",
						onClick: (event) => {
							event.stopPropagation();
							controller.click(row, modifiers(event), order);
						},
						onContextMenu: (event) => {
							openMenu(event, row);
						},
						onDragStart: (event) => {
							const keys = controller.startDrag(row.path);
							const types = new Map(tree.rows().map((entry) => [entry.path, entry.type]));
							event.dataTransfer.setData(PATHS_DRAG_TYPE, serializePathsDrag(dragItemsFor(keys, types)));
							event.dataTransfer.effectAllowed = "copyMove";
						},
						onDragOver: (event) => {
							dragOver(event, dir);
						},
						onDrop: (event) => {
							drop(event, dir);
						},
						onDragEnd: () => {
							controller.endDrag();
						},
						children: [icon, /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "cui-row-name",
							children: row.name
						})]
					});
				};
				return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "cui-explorer-head",
						title: root,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(EntryIcon, {
								name: "",
								type: "directory",
								expanded: true
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "cui-explorer-title",
								children: workspaceLabel(root)
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "cui-explorer-refresh",
								"aria-label": t("explorer.refresh"),
								title: t("explorer.refresh"),
								onClick: () => {
									controller.refresh();
								},
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(RefreshIcon, {})
							})
						]
					}),
					notice === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "cui-notice cui-explorer-notice",
						role: "status",
						children: notice.text
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						ref: treeRef,
						className: "cui-tree",
						role: "tree",
						"aria-multiselectable": "true",
						tabIndex: -1,
						"data-drop": view.dropTarget === "" ? "true" : "false",
						onClick: () => {
							controller.clearSelection();
						},
						onContextMenu: (event) => {
							openMenu(event, void 0);
						},
						onKeyDown: (event) => {
							const items = tree.selection().items;
							if (event.key === "F2" && items.length === 1 && items[0] !== void 0) controller.beginRename(items[0]);
							else if (event.key === "Delete" && items.length > 0) controller.requestDelete(items);
						},
						onDragOver: (event) => {
							dragOver(event, "");
						},
						onDrop: (event) => {
							drop(event, "");
						},
						onDragLeave: (event) => {
							if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) controller.dragLeave();
						},
						children: [
							createRow("", 0),
							rows.map((row) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react.Fragment, { children: [
								renderRow(row),
								row.expanded ? createRow(row.path, row.depth + 1) : null,
								row.expanded ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Hint, {
									tree,
									dir: row.path,
									depth: row.depth + 1,
									creating: view.edit?.kind === "create" && view.edit.dir === row.path,
									t,
									onCreate: (entry) => {
										controller.beginCreate(row.path, entry);
									}
								}) : null
							] }, row.path)),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Hint, {
								tree,
								dir: "",
								depth: 0,
								creating: view.edit?.kind === "create" && view.edit.dir === "",
								t,
								onCreate: (entry) => {
									controller.beginCreate("", entry);
								}
							})
						]
					})
				] });
			};
		}
		// src/client/explorer/menu.ts
		/** 左键点菜单外要关；右键留给打开/换目标；点在菜单里交给 dsh 自己处理。 */
		function shouldCloseMenuOnPointer(event) {
			return event.button !== 2 && !event.insideMenu;
		}
		function pointerIsInsideMenu(target) {
			return target instanceof Element && target.closest("[role=\"menu\"]") !== null;
		}
		/** dsh 只在冒泡阶段听 pointerdown，失焦也不关。捕获阶段 + blur 补上。 */
		function bindMenuDismiss(close) {
			const onPointerDown = (event) => {
				if (!shouldCloseMenuOnPointer({
					button: event.button,
					insideMenu: pointerIsInsideMenu(event.target)
				})) return;
				close();
			};
			const onBlur = () => {
				close();
			};
			document.addEventListener("pointerdown", onPointerDown, true);
			window.addEventListener("blur", onBlur);
			return () => {
				document.removeEventListener("pointerdown", onPointerDown, true);
				window.removeEventListener("blur", onBlur);
			};
		}
		/** 本插件自己的目标类别：菜单里只有文件栏的几项，不混进 dsh 对 `file` 的通用操作。 */
		const MENU_KIND = "dsh-cursor-edit-ui.explorer";
		/** 多选：复制路径 + 删除。单项再加新建、重命名、在资源管理器中显示。删除单独一组、永远在最底。空白处只有两个新建。 */
		function menuActions(controller, t, target) {
			if (target.sessionId !== controller.sessionId) return [];
			const remove = (keys) => ({
				id: "delete",
				label: t("menu.delete"),
				danger: true,
				separatorBefore: true,
				run: () => {
					controller.requestDelete(keys);
				}
			});
			const copy = [{
				id: "copy-path",
				label: t("menu.copyPath"),
				run: () => {
					controller.copyPaths(target.keys, "absolute");
				}
			}, {
				id: "copy-relative",
				label: t("menu.copyRelative"),
				run: () => {
					controller.copyPaths(target.keys, "relative");
				}
			}];
			if (target.keys.length > 1) return [...copy, remove(target.keys)];
			const create = [{
				id: "new-file",
				label: t("menu.newFile"),
				run: () => {
					controller.beginCreate(target.dir, "file");
				}
			}, {
				id: "new-folder",
				label: t("menu.newFolder"),
				run: () => {
					controller.beginCreate(target.dir, "directory");
				}
			}];
			const key = target.key;
			if (key === null) return create;
			return [
				...create,
				{
					id: "rename",
					label: t("menu.rename"),
					separatorBefore: true,
					run: () => {
						controller.beginRename(key);
					}
				},
				{
					id: "copy-path",
					label: t("menu.copyPath"),
					separatorBefore: true,
					run: () => {
						controller.copyPaths([key], "absolute");
					}
				},
				{
					id: "copy-relative",
					label: t("menu.copyRelative"),
					run: () => {
						controller.copyPaths([key], "relative");
					}
				},
				{
					id: "reveal",
					label: t("menu.reveal"),
					run: () => {
						controller.reveal(key);
					}
				},
				remove([key])
			];
		}
		// src/client/editor/runtime.ts
		/** Electron 默认会用 Node 读盘；资源其实在 HTTP 路由上，必须改走 script 标签。 */
		function monacoAmdConfig(vsBaseUrl) {
			return {
				paths: { vs: vsBaseUrl },
				preferScriptTags: true
			};
		}
		/** 0.57 语言包只写 `_VSCODE_NLS_MESSAGES`，没有 `define()`，必须当普通脚本预加载。 */
		function monacoNlsUrl(vsBaseUrl, locale) {
			return locale === void 0 ? void 0 : `${vsBaseUrl}/nls/lang/${locale}.js`;
		}
		/** 页面里只能有一份 Monaco：AMD loader 与全局 `monaco` 跨插件热重载共享。 */
		const SHARED_KEY = Symbol.for("dsh-cursor-edit-ui/monaco");
		function sharedLoad() {
			const holder = globalThis;
			return holder[SHARED_KEY] ??= {};
		}
		async function fetchText(url) {
			const response = await fetch(url, { credentials: "same-origin" });
			if (!response.ok) throw new Error(`${url} 返回 ${String(response.status)}`);
			return response.text();
		}
		async function injectFetchedScript(url) {
			const source = await fetchText(url);
			const script = document.createElement("script");
			script.textContent = source;
			document.head.appendChild(script);
		}
		function settleOrTimeout(work, ms, message) {
			return new Promise((resolve, reject) => {
				const timer = setTimeout(() => {
					reject(new Error(message));
				}, ms);
				work.then((value) => {
					clearTimeout(timer);
					resolve(value);
				}, (error) => {
					clearTimeout(timer);
					reject(error);
				});
			});
		}
		async function bootstrap(vsBaseUrl, locale) {
			const existing = globalThis.monaco;
			if (existing !== void 0 && existing.editor !== void 0) return existing;
			await settleOrTimeout(injectFetchedScript(`${vsBaseUrl}/loader.js`), 1e4, `timed out loading ${vsBaseUrl}/loader.js`);
			const nlsUrl = monacoNlsUrl(vsBaseUrl, locale);
			if (nlsUrl !== void 0) await settleOrTimeout(injectFetchedScript(nlsUrl), 1e4, `timed out loading ${nlsUrl}`);
			const amd = globalThis.require;
			if (amd === void 0 || typeof amd.config !== "function") throw new Error("Monaco loader did not install an AMD require");
			amd.config(monacoAmdConfig(vsBaseUrl));
			await settleOrTimeout(new Promise((resolve, reject) => {
				amd(["vs/editor/editor.main"], resolve, (error) => {
					reject(error instanceof Error ? error : new Error(String(error)));
				});
			}), 3e4, "timed out loading vs/editor/editor.main");
			const api = globalThis.monaco;
			if (api === void 0) throw new Error("Monaco did not publish its namespace");
			return api;
		}
		var MonacoRuntime = class {
			#state = { status: "idle" };
			#listeners = /* @__PURE__ */ new Set();
			#vsBaseUrl;
			#locale;
			#boot;
			constructor(vsBaseUrl, locale, boot = bootstrap) {
				this.#vsBaseUrl = vsBaseUrl;
				this.#locale = locale;
				this.#boot = boot;
			}
			getState = () => this.#state;
			subscribe = (listener) => {
				this.#listeners.add(listener);
				return () => {
					this.#listeners.delete(listener);
				};
			};
			async load() {
				if (this.#state.status === "ready") return this.#state.api;
				const shared = sharedLoad();
				if (this.#state.status !== "loading") this.#publish({ status: "loading" });
				shared.promise ??= this.#boot(this.#vsBaseUrl, this.#locale);
				try {
					const api = await shared.promise;
					this.#publish({
						status: "ready",
						api
					});
					return api;
				} catch (error) {
					delete shared.promise;
					this.#publish({
						status: "failed",
						message: error instanceof Error ? error.message : String(error)
					});
					throw error;
				}
			}
			#publish(next) {
				this.#state = next;
				for (const listener of this.#listeners) listener();
			}
		};
		/** dsh 的语言 id（如 `zh-CN`）换成 Monaco 消息包名；英文用内置默认，不加载语言包。 */
		function monacoLocaleFor(active) {
			const lower = active.toLowerCase();
			if (lower.startsWith("zh")) return lower.includes("tw") || lower.includes("hant") ? "zh-tw" : "zh-cn";
			if (lower.startsWith("pt")) return "pt-br";
			for (const locale of [
				"cs",
				"de",
				"es",
				"fr",
				"it",
				"ja",
				"ko",
				"pl",
				"ru",
				"tr"
			]) if (lower.startsWith(locale)) return locale;
		}
		// src/client/editor/theme.ts
		const THEME_PREFIX = "dsh-cursor-edit-ui-";
		const HEX = /^#([0-9a-f]{3,8})$/iu;
		const SENTINEL = "rgb(1, 2, 3)";
		const VARS = {
			base: "--dsw-alias-bg-base",
			layer2: "--dsw-alias-bg-layer-2",
			layer3: "--dsw-alias-bg-layer-3",
			border1: "--dsw-alias-border-l1",
			border2: "--dsw-alias-border-l2",
			selection: "--dsw-alias-bg-document-selection",
			hover: "--dsw-alias-interactive-bg-hover",
			accent: "--dsw-alias-brand-primary",
			accentAlt: "--dsw-alias-brand-primary-new-colorprimary-new-color",
			primary: "--dsw-alias-label-primary",
			secondary: "--dsw-alias-label-secondary",
			link: "--dsw-alias-link",
			error: "--dsw-alias-state-error-primary",
			warn: "--dsw-alias-state-warn-primary"
		};
		function schemeThemeId(scheme) {
			return `${THEME_PREFIX}${scheme}`;
		}
		function byteHex(value) {
			return Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, "0");
		}
		function splitChannels(body) {
			const slash = body.indexOf("/");
			const rgbPart = slash < 0 ? body : body.slice(0, slash);
			const alphaPart = slash < 0 ? void 0 : body.slice(slash + 1).trim();
			const parts = rgbPart.trim().split(/[\s,]+/u).filter((part) => part.length > 0);
			const rgb = (parts.length === 4 && alphaPart === void 0 ? parts.slice(0, 3) : parts).map((part) => Number.parseFloat(part));
			if (rgb.length !== 3 || rgb.some((channel) => !Number.isFinite(channel))) return void 0;
			const alphaRaw = alphaPart ?? (parts.length === 4 ? parts[3] : void 0);
			const alpha = alphaRaw === void 0 ? 1 : Number.parseFloat(alphaRaw);
			if (!Number.isFinite(alpha)) return void 0;
			return {
				rgb,
				alpha
			};
		}
		function hexFromRgb(rgb, alpha, scale) {
			const body = rgb.map((channel) => byteHex(channel * scale)).join("");
			return alpha < 1 ? `#${body}${byteHex(alpha * 255)}` : `#${body}`;
		}
		function toHexColor(value) {
			const text = value.trim();
			if (text.length === 0) return void 0;
			const hex = HEX.exec(text);
			if (hex !== null) {
				const digits = (hex[1] ?? "").toLowerCase();
				if (digits.length === 3 || digits.length === 4) return `#${[...digits].map((digit) => digit + digit).join("")}`;
				if (digits.length === 6 || digits.length === 8) return `#${digits}`;
				return;
			}
			const rgb = /^(?:rgb|rgba)\((.+)\)$/iu.exec(text);
			if (rgb !== null) {
				const channels = splitChannels(rgb[1] ?? "");
				return channels === void 0 ? void 0 : hexFromRgb(channels.rgb, channels.alpha, 1);
			}
			const srgb = /^color\(srgb\s+(.+)\)$/iu.exec(text);
			if (srgb !== null) {
				const channels = splitChannels(srgb[1] ?? "");
				return channels === void 0 ? void 0 : hexFromRgb(channels.rgb, channels.alpha, 255);
			}
		}
		function tokenForeground(hex) {
			return hex.startsWith("#") ? hex.slice(1).toLowerCase() : hex.toLowerCase();
		}
		/** 用探针元素让浏览器把 `var(--x)` / `color-mix()` 算成最终色。 */
		function resolveCssColor(variable) {
			if (typeof document === "undefined") return void 0;
			const host = document.body;
			if (host === null) return void 0;
			const probe = document.createElement("span");
			probe.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;color:var(${variable}, ${SENTINEL})`;
			host.appendChild(probe);
			try {
				const value = getComputedStyle(probe).color.trim();
				return value.length === 0 || value.replace(/\s+/gu, "") === SENTINEL.replace(/\s+/gu, "") ? void 0 : value;
			} finally {
				probe.remove();
			}
		}
		function readPalette(resolveColor) {
			const hex = (variable) => {
				const raw = resolveColor(variable);
				return raw === void 0 ? void 0 : toHexColor(raw);
			};
			return {
				base: hex(VARS.base),
				layer2: hex(VARS.layer2),
				layer3: hex(VARS.layer3),
				border1: hex(VARS.border1),
				border2: hex(VARS.border2),
				selection: hex(VARS.selection),
				hover: hex(VARS.hover) ?? hex(VARS.layer2),
				accent: hex(VARS.accent) ?? hex(VARS.accentAlt),
				primary: hex(VARS.primary),
				secondary: hex(VARS.secondary),
				link: hex(VARS.link),
				error: hex(VARS.error),
				warn: hex(VARS.warn)
			};
		}
		function themeColors(palette) {
			const colors = {};
			const set = (key, value) => {
				if (value !== void 0) colors[key] = value;
			};
			const widget = palette.layer3 ?? palette.layer2;
			set("editor.background", palette.base);
			set("editor.foreground", palette.primary);
			set("editorGutter.background", palette.base);
			set("editorLineNumber.foreground", palette.secondary);
			set("editorLineNumber.activeForeground", palette.primary);
			set("editor.lineHighlightBackground", palette.hover ?? palette.layer2);
			set("editor.selectionBackground", palette.selection);
			set("editor.inactiveSelectionBackground", palette.selection);
			set("editor.selectionHighlightBackground", palette.selection);
			set("editorCursor.foreground", palette.accent ?? palette.primary);
			set("editorIndentGuide.background1", palette.border1);
			set("editorIndentGuide.activeBackground1", palette.border2);
			set("editorWidget.background", widget);
			set("editorWidget.border", palette.border2);
			set("editorHoverWidget.background", widget);
			set("editorHoverWidget.border", palette.border2);
			set("editorSuggestWidget.background", widget);
			set("editorSuggestWidget.border", palette.border2);
			set("editorSuggestWidget.selectedBackground", palette.hover ?? palette.layer2);
			set("menu.background", widget);
			set("menu.foreground", palette.primary);
			set("menu.border", palette.border2);
			set("menu.separatorBackground", palette.border1);
			set("menu.selectionBackground", palette.hover ?? palette.selection);
			set("menu.selectionForeground", palette.primary);
			set("editorError.foreground", palette.error);
			set("editorWarning.foreground", palette.warn);
			set("scrollbarSlider.background", palette.border2);
			set("scrollbarSlider.hoverBackground", palette.border2);
			set("input.background", widget);
			set("input.border", palette.border2);
			return colors;
		}
		/** Cursor Solarized 的语法高亮色（覆盖 Monaco vs 自带的绿注释、红字符串、深蓝变量）。 */
		const SYNTAX = {
			blue: "#268bd2",
			cyan: "#2aa198",
			magenta: "#d33682",
			green: "#859900",
			yellow: "#b58900",
			red: "#dc322f",
			comment: "#93a1a1"
		};
		function tokenRules(palette) {
			const rules = [];
			const ink = (token, color, fontStyle) => {
				if (color === void 0) return;
				rules.push(fontStyle === void 0 ? {
					token,
					foreground: tokenForeground(color)
				} : {
					token,
					foreground: tokenForeground(color),
					fontStyle
				});
			};
			ink("", palette.primary);
			ink("delimiter", palette.primary);
			ink("delimiter.html", palette.primary);
			ink("comment", SYNTAX.comment, "italic");
			ink("comment.md", SYNTAX.comment, "italic");
			for (const token of [
				"string",
				"attribute.value",
				"string.value.json",
				"string.yaml",
				"string.sql",
				"string.html"
			]) ink(token, SYNTAX.cyan);
			for (const token of [
				"number",
				"number.hex",
				"attribute.value.number",
				"attribute.value.unit"
			]) ink(token, SYNTAX.magenta);
			for (const token of [
				"variable",
				"variable.predefined",
				"variable.parameter",
				"key",
				"string.key.json",
				"tag"
			]) ink(token, SYNTAX.blue);
			for (const token of [
				"keyword",
				"keyword.flow",
				"keyword.json"
			]) ink(token, SYNTAX.green);
			ink("type", SYNTAX.yellow);
			ink("constant", SYNTAX.yellow);
			ink("regexp", SYNTAX.red);
			ink("invalid", SYNTAX.red);
			ink("attribute.name", SYNTAX.comment);
			ink("annotation", SYNTAX.comment);
			ink("metatag", SYNTAX.comment);
			ink("keyword.md", SYNTAX.blue, "bold");
			ink("keyword.table.header.md", SYNTAX.blue, "bold");
			ink("strong.md", SYNTAX.magenta, "bold");
			ink("emphasis.md", SYNTAX.magenta, "italic");
			ink("variable.md", SYNTAX.cyan);
			ink("variable.source.md", SYNTAX.cyan);
			ink("string.link.md", palette.link);
			ink("string.md", palette.secondary);
			ink("meta.separator.md", palette.secondary);
			return rules;
		}
		function buildEditorTheme(scheme, palette) {
			return {
				base: scheme === "dark" ? "vs-dark" : "vs",
				inherit: true,
				rules: tokenRules(palette),
				colors: themeColors(palette)
			};
		}
		function monacoRule(rule) {
			const next = { token: rule.token };
			if (rule.foreground !== void 0) next.foreground = rule.foreground;
			if (rule.fontStyle !== void 0) next.fontStyle = rule.fontStyle;
			return next;
		}
		function applyEditorTheme(api, scheme) {
			const id = schemeThemeId(scheme);
			const data = buildEditorTheme(scheme, readPalette(resolveCssColor));
			api.editor.defineTheme(id, {
				base: data.base,
				inherit: true,
				rules: data.rules.map(monacoRule),
				colors: { ...data.colors }
			});
			api.editor.setTheme(id);
			return id;
		}
		// src/client/editor/source.ts
		const MISSING_CODES = /* @__PURE__ */ new Set([
			"not-found",
			"ENOENT",
			"not_found",
			"FileNotFound",
			"file-not-found",
			"ENTRY_NOT_FOUND"
		]);
		const MISSING_TEXT = /no entry at|enoent|no such file|nothing at|no file at|does not exist/iu;
		/** dsh 读盘失败里「路径上没有这个文件」：编辑区走缺失空状态，不当成普通读失败条。 */
		function isMissingRead(code, message) {
			return code !== void 0 && MISSING_CODES.has(code) || MISSING_TEXT.test(message);
		}
		async function readText(files, t, sessionId, path, signal) {
			let result;
			try {
				result = await files.readBytes(sessionId, path, {}, signal);
			} catch (error) {
				return isMissingRead(void 0, error instanceof Error ? error.message : String(error)) ? {
					ok: false,
					code: "not-found",
					message: t("error.readFailed")
				} : {
					ok: false,
					message: t("error.readFailed")
				};
			}
			if (!result.ok) {
				const message = t("error.readFailed");
				return isMissingRead(result.error.code, result.error.message) ? {
					ok: false,
					code: "not-found",
					message
				} : {
					ok: false,
					message
				};
			}
			try {
				return {
					ok: true,
					text: new TextDecoder("utf-8", { fatal: true }).decode(result.value.data),
					version: result.value.version,
					absolutePath: result.value.absolutePath
				};
			} catch {
				return {
					ok: false,
					code: "not-text",
					message: t("error.notText")
				};
			}
		}
		function currentVersionOf(details) {
			if (typeof details !== "object" || details === null) return void 0;
			const { currentVersion } = details;
			return typeof currentVersion === "string" ? currentVersion : void 0;
		}
		async function writeText(connection, t, request) {
			let result;
			try {
				result = await connection.rpc.call("/api", WRITE_ENDPOINT, { args: { args: request } });
			} catch (error) {
				return {
					ok: false,
					code: "transport",
					message: t("error.saveFailed", { message: error instanceof Error ? error.message : String(error) })
				};
			}
			if (result.ok) return {
				ok: true,
				version: result.value.version
			};
			const { code, message, details } = result.error;
			if (code === "stale-version") return {
				ok: false,
				code,
				currentVersion: currentVersionOf(details)
			};
			if (code === "sandbox") return {
				ok: false,
				code,
				message: t("error.sandbox")
			};
			return {
				ok: false,
				code,
				message: t("error.saveFailed", { message })
			};
		}
		// src/client/quote/reference.ts
		const VERSION = 1;
		/** FNV-1a 32 位，按 UTF-16 码元。只用来校验原文没被篡改，不防碰撞攻击。 */
		function hashText(text) {
			let hash = 0x811c9dc5;
			for (let i = 0; i < text.length; i += 1) {
				hash ^= text.charCodeAt(i);
				hash = Math.imul(hash, 16777619);
			}
			return (hash >>> 0).toString(16).padStart(8, "0");
		}
		function encodeQuoteRef(ref) {
			return JSON.stringify({
				v: VERSION,
				s: ref.session,
				p: ref.path,
				r: ref.relative,
				a: ref.start,
				b: ref.end,
				h: hashText(ref.text),
				t: ref.text
			});
		}
		function line(value) {
			return typeof value === "number" && Number.isInteger(value) && value >= 1;
		}
		function decodeQuoteRef(id) {
			let raw;
			try {
				raw = JSON.parse(id);
			} catch {
				return;
			}
			if (typeof raw !== "object" || raw === null) return void 0;
			const { v, s, p, r, a, b, h, t } = raw;
			if (v !== VERSION || typeof s !== "string" || typeof p !== "string" || typeof r !== "string" || typeof t !== "string") return void 0;
			if (!line(a) || !line(b) || b < a || h !== hashText(t)) return void 0;
			return {
				session: s,
				path: p,
				relative: r,
				start: a,
				end: b,
				text: t
			};
		}
		function baseName$1(path) {
			return path.replaceAll("\\", "/").split("/").pop() ?? path;
		}
		function quoteLabel(path, start, end) {
			return `${baseName$1(path)}:${String(start)}-${String(end)}`;
		}
		/** 整行选中时选区止于下一行行首，那一行不算进引用。 */
		function quoteLines(selection) {
			const { startLineNumber: start, endLineNumber, endColumn } = selection;
			return {
				start,
				end: endColumn === 1 && endLineNumber > start ? endLineNumber - 1 : endLineNumber
			};
		}
		function isWindowsPath(path) {
			return /^[A-Za-z]:[\\/]/u.test(path) || path.startsWith("\\\\");
		}
		function isAbsolutePath(path) {
			return path.startsWith("/") || isWindowsPath(path);
		}
		function relativeToRoot(root, absolute) {
			const target = absolute.replaceAll("\\", "/");
			if (root === void 0 || root === "") return target;
			const base = root.replaceAll("\\", "/").replace(/\/+$/u, "");
			const fold = isWindowsPath(root) ? (value) => value.toLowerCase() : (value) => value;
			const prefix = `${base}/`;
			return fold(target).startsWith(fold(prefix)) ? target.slice(prefix.length) : target;
		}
		function joinRoot(root, relative) {
			if (root === void 0 || root === "" || isAbsolutePath(relative)) return relative;
			const separator = isWindowsPath(root) ? "\\" : "/";
			return `${root.replace(/[\\/]+$/u, "")}${separator}${relative.replaceAll("/", separator)}`;
		}
		// src/client/shell/tabs.ts
		/** 编辑区中间占位：缺失 / 非文本优先于「待选择文件」；有当前文件则不占位。 */
		function editorPlaceholder(active, blank) {
			if (blank !== void 0) return blank;
			if (active === void 0) return "idle";
		}
		const WHEEL_LINE_PX = 16;
		/** 鼠标纵向滚轮转成标签栏横向位移；触控板已有横向分量时优先横向。 */
		function tabWheelDelta(event, clientWidth = 0) {
			const raw = Math.abs(event.deltaX) >= Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
			if (raw === 0) return 0;
			return raw * (event.deltaMode === 1 ? WHEEL_LINE_PX : event.deltaMode === 2 ? Math.max(1, clientWidth) : 1);
		}
		/** 当前标签已在可视区则不动；被左/右裁切时贴边滚进可视区。 */
		function visibleTabScrollLeft(scrollLeft, clientWidth, tabLeft, tabWidth) {
			const tabRight = tabLeft + tabWidth;
			if (tabLeft < scrollLeft) return Math.max(0, tabLeft);
			if (tabRight > scrollLeft + clientWidth) return Math.max(0, tabRight - clientWidth);
			return scrollLeft;
		}
		/** 标签键是绝对路径。同一项目里多段对话共用打开的文件，换会话不必换键。 */
		function tabKey(_sessionId, path) {
			return path;
		}
		function titleOf(path) {
			return path.replaceAll("\\", "/").split("/").pop() ?? path;
		}
		const EMPTY$1 = {
			sessionId: void 0,
			tabs: [],
			active: void 0,
			error: void 0,
			blank: void 0,
			cwd: void 0,
			locateAt: 0
		};
		/** 工作台标签页。有工作目录时按项目共用；没有则按会话分开。只有当前桶的标签进快照。 */
		var WorkbenchTabs = class {
			#sessions = /* @__PURE__ */ new Map();
			#sessionId;
			#cwd;
			#error;
			#blank;
			#locateAt = 0;
			#snapshot = EMPTY$1;
			#listeners = /* @__PURE__ */ new Set();
			getSnapshot = () => this.#snapshot;
			subscribe = (listener) => {
				this.#listeners.add(listener);
				return () => {
					this.#listeners.delete(listener);
				};
			};
			/** `cwd` 相同的会话共用打开的文件；换项目换一份。 */
			setSession(sessionId, cwd) {
				const nextCwd = cwd === "" ? void 0 : cwd;
				const prevSession = this.#sessionId;
				const prevCwd = this.#cwd;
				if (sessionId === prevSession && nextCwd === prevCwd) return;
				this.#sessionId = sessionId;
				this.#cwd = nextCwd;
				this.#error = void 0;
				this.#blank = void 0;
				if (prevCwd === void 0 && nextCwd !== void 0 && prevSession !== void 0) this.#move(prevSession, nextCwd);
				const nextStore = sessionId === void 0 ? void 0 : this.#storeKey(sessionId);
				if (nextStore !== void 0 && sessionId !== void 0) this.#adopt(nextStore, sessionId);
				this.#emit();
			}
			/** @returns 标签 key */
			open(sessionId, path) {
				const key = tabKey(sessionId, path);
				const entry = this.#entry(this.#storeKey(sessionId));
				if (!entry.tabs.some((tab) => tab.key === key)) {
					const next = {
						key,
						sessionId,
						path,
						title: titleOf(path),
						view: "edit"
					};
					if (entry.tabs.length >= 4) entry.tabs.splice(3, entry.tabs.length - 3, next);
					else entry.tabs.push(next);
				}
				entry.active = key;
				this.#error = void 0;
				this.#blank = void 0;
				if (sessionId === this.#sessionId) {
					this.#locateAt += 1;
					this.#emit();
				}
				return key;
			}
			activate(key) {
				const entry = this.#current();
				if (entry === void 0 || !entry.tabs.some((tab) => tab.key === key)) return;
				entry.active = key;
				this.#blank = void 0;
				this.#locateAt += 1;
				this.#emit();
			}
			/** 文件不在了：标签条可留着其它文件，编辑区不再显示上一个文件的正文。 */
			showMissing() {
				this.#showBlank("missing");
			}
			/** 不是文本：不打开标签、不读盘，编辑区只留一句提示。 */
			showNotText() {
				this.#showBlank("not-text");
			}
			#showBlank(kind) {
				const entry = this.#current();
				if (entry !== void 0) entry.active = void 0;
				this.#error = void 0;
				this.#blank = kind;
				this.#emit();
			}
			/** 只改当前会话的标签。 */
			setView(key, view) {
				const entry = this.#current();
				const index = entry?.tabs.findIndex((tab) => tab.key === key) ?? -1;
				const tab = entry?.tabs[index];
				if (entry === void 0 || tab === void 0 || tab.view === view) return;
				entry.tabs[index] = {
					...tab,
					view
				};
				this.#emit();
			}
			/**
			* 文件被改名 / 移走：标签留在原位、视图与「当前」不变，换到新路径。只改当前会话的标签。
			* @returns 新标签 key；没有这个标签时为 `undefined`。
			*/
			retarget(key, path) {
				const entry = this.#current();
				const index = entry?.tabs.findIndex((tab) => tab.key === key) ?? -1;
				const tab = entry?.tabs[index];
				if (entry === void 0 || tab === void 0) return void 0;
				const next = tabKey(tab.sessionId, path);
				if (next !== key && entry.tabs.some((other) => other.key === next)) {
					this.close(key);
					return next;
				}
				entry.tabs[index] = {
					...tab,
					key: next,
					path,
					title: titleOf(path)
				};
				if (entry.active === key) entry.active = next;
				this.#emit();
				return next;
			}
			close(key) {
				const entry = this.#current();
				if (entry === void 0) return;
				const index = entry.tabs.findIndex((tab) => tab.key === key);
				if (index < 0) return;
				entry.tabs.splice(index, 1);
				if (entry.active === key) entry.active = (entry.tabs[index] ?? entry.tabs[index - 1])?.key;
				this.#emit();
			}
			setError(message) {
				if (message === this.#error) return;
				this.#error = message;
				this.#emit();
			}
			/**
			* 把来源会话的标签抄到空的目标会话：路径、编辑/预览、当前文件都保留，key 换成目标会话。
			* 目标已有标签、来源没有、或同一个会话，都不改。
			*/
			inherit(fromId, toId) {
				if (fromId === toId) return [];
				const from = this.#sessions.get(fromId);
				if (from === void 0 || from.tabs.length === 0) return [];
				const existing = this.#sessions.get(toId);
				if (existing !== void 0 && existing.tabs.length > 0) return [];
				const tabs = from.tabs.map((tab) => ({
					...tab,
					key: tabKey(toId, tab.path),
					sessionId: toId
				}));
				const activePath = from.tabs.find((tab) => tab.key === from.active)?.path;
				this.#sessions.set(toId, {
					tabs,
					active: activePath === void 0 ? tabs[0]?.key : tabKey(toId, activePath)
				});
				if (toId === this.#sessionId) this.#emit();
				return tabs;
			}
			#storeKey(sessionId) {
				return sessionId === this.#sessionId && this.#cwd !== void 0 ? this.#cwd : sessionId;
			}
			#move(from, to) {
				const src = this.#sessions.get(from);
				if (src === void 0 || src.tabs.length === 0) return;
				const dst = this.#sessions.get(to);
				if (dst !== void 0 && dst.tabs.length > 0) {
					this.#sessions.delete(from);
					return;
				}
				this.#sessions.set(to, src);
				this.#sessions.delete(from);
			}
			#adopt(store, sessionId) {
				const entry = this.#sessions.get(store);
				if (entry === void 0) return;
				const activePath = entry.tabs.find((tab) => tab.key === entry.active)?.path;
				entry.tabs = entry.tabs.map((tab) => ({
					...tab,
					sessionId,
					key: tabKey(sessionId, tab.path)
				}));
				entry.active = activePath === void 0 ? entry.tabs[0]?.key : tabKey(sessionId, activePath);
			}
			#entry(store) {
				let entry = this.#sessions.get(store);
				if (entry === void 0) {
					entry = {
						tabs: [],
						active: void 0
					};
					this.#sessions.set(store, entry);
				}
				return entry;
			}
			#current() {
				return this.#sessionId === void 0 ? void 0 : this.#sessions.get(this.#storeKey(this.#sessionId));
			}
			#emit() {
				const entry = this.#current();
				this.#snapshot = {
					sessionId: this.#sessionId,
					tabs: entry === void 0 ? [] : [...entry.tabs],
					active: entry?.active,
					error: this.#error,
					blank: this.#blank,
					cwd: this.#cwd,
					locateAt: this.#locateAt
				};
				for (const listener of this.#listeners) listener();
			}
		};
		// node_modules/marked/lib/marked.esm.js
		/**
		* marked v18.3.0 - a markdown parser
		* Copyright (c) 2018-2026, MarkedJS. (MIT License)
		* Copyright (c) 2011-2018, Christopher Jeffrey. (MIT License)
		* https://github.com/markedjs/marked
		*/
		/**
		* DO NOT EDIT THIS FILE
		* The code in this file is generated from files in ./src/
		*/
		function G() {
			return {
				async: !1,
				breaks: !1,
				extensions: null,
				gfm: !0,
				hooks: null,
				pedantic: !1,
				renderer: null,
				silent: !1,
				tokenizer: null,
				walkTokens: null
			};
		}
		var _ = G();
		function pe(l) {
			_ = l;
		}
		var v = { exec: () => null };
		function H(l) {
			let e = [];
			return (t) => {
				let n = Math.max(0, Math.min(3, t - 1)), r = e[n];
				return r || (r = l(n), e[n] = r), r;
			};
		}
		function d(l, e = "") {
			let t = typeof l == "string" ? l : l.source, n = {
				replace: (r, s) => {
					let o = typeof s == "string" ? s : s.source;
					return o = o.replace(T.caret, "$1"), t = t.replace(r, o), n;
				},
				getRegex: () => new RegExp(t, e)
			};
			return n;
		}
		var $e = ((l = "") => {
			try {
				return !!new RegExp("(?<=1)(?<!1)" + l);
			} catch {
				return !1;
			}
		})();
		var Ce = "^ *([^\\n ].*)\\n {0,3}((?:\\| *)?:?-+:? *(?:\\| *:?-+:? *)*(?:\\| *)?)";
		var T = {
			codeRemoveIndent: /^(?: {0,3}\t| {1,4})/gm,
			listInterruptsParagraph: /^ {0,3}(?:[*+-]|1[.)])[ \t]+[^ \t\n]/,
			outputLinkReplace: /\\([\[\]])/g,
			indentCodeCompensation: /^(\s+)(?:```)/,
			beginningSpace: /^\s+/,
			endingHash: /#$/,
			startingSpaceChar: /^ /,
			endingSpaceChar: / $/,
			endingSpaceTabChar: /[ \t]$/,
			nonSpaceChar: /[^ ]/,
			newLineCharGlobal: /\n/g,
			tabCharGlobal: /\t/g,
			leadingSpaceTab: /^[ \t]+/,
			multipleSpaceGlobal: /\s+/g,
			blankLine: /^[ \t]*$/,
			doubleBlankLine: /\n[ \t]*\n[ \t]*$/,
			textIndentedContinuation: /^(?:\n(?: {4}| {0,3}\t)[ \t]*[^ \t\n][^\n]*)+/,
			blockquoteStart: /^ {0,3}>/,
			blockquoteSetextReplace: /\n {0,3}((?:=+|-+)[ \t]*)(?=\n|$)/g,
			blockquoteSetextReplace2: /^ {0,3}>[ \t]?/gm,
			blockquoteMarkerWhitespace: /^( {0,3}>)(\t[ \t]*)/gm,
			blockquoteFenceOpen: /^ {0,3}(`{3,}(?=[^`]*$)|~{3,})/,
			blockquoteFenceClose: /^ {0,3}(`{3,}|~{3,})[ \t]*$/,
			blockquoteListItemStart: /^ {0,3}(?:[*+-]|\d{1,9}[.)])(?:[ \t]|$)/,
			nestedBlockMarker: /^ {0,3}(?:(?:[*+-]|\d{1,9}[.)])(?: |$)|> ?)/,
			listReplaceNesting: /^ {1,4}(?=( {4})*[^ ])/g,
			listIsTask: /^\[[ xX]\][ \t]+\S/,
			listReplaceTask: /^\[[ xX]\][ \t]+/,
			listTaskCheckbox: /\[[ xX]\]/,
			anyLine: /\n.*\n/,
			hrefBrackets: /^<(.*)>$/,
			tableHeader: new RegExp(Ce + "(?:\\n|$)"),
			tableDelimiter: /[:|]/,
			tableAlignChars: /^\||\| *$/g,
			tableRowBlankLine: /\n[ \t]*$/,
			tableAlignRight: /^ *-+: *$/,
			tableAlignCenter: /^ *:-+: *$/,
			tableAlignLeft: /^ *:-+ *$/,
			startATag: /^<a /i,
			endATag: /^<\/a>/i,
			startPreScriptTag: /^<(pre|code|kbd|script)(\s|>)/i,
			endPreScriptTag: /^<\/(pre|code|kbd|script)(\s|>)/i,
			startAngleBracket: /^</,
			endAngleBracket: />$/,
			pedanticHrefTitle: /^([^'"]*[^\s])\s+(['"])(.*)\2/,
			unicodeAlphaNumeric: /[\p{L}\p{N}]/u,
			numericCharacterReference: /&#(?:(\d{1,7})|[Xx]([A-Fa-f0-9]{1,6}));/,
			numericCharacterReferenceOrAmpersand: /&#(?:(\d{1,7})|[Xx]([A-Fa-f0-9]{1,6}));|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/g,
			escapeTest: /[&<>"']/,
			escapeReplace: /[&<>"']/g,
			escapeTestNoEncode: /[<>"']|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/,
			escapeReplaceNoEncode: /[<>"']|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/g,
			caret: /(^|[^\[])\^/g,
			percentDecode: /%25/g,
			findPipe: /\|/g,
			splitPipe: / \|/,
			slashPipe: /\\\|/g,
			carriageReturn: /\r\n|\r/g,
			spaceLine: /^ +$/gm,
			notSpaceStart: /^\S*/,
			endingNewline: /\n$/,
			listItemRegex: (l) => new RegExp(`^( {0,3}${l})((?:[	 ][^\\n]*)?(?:\\n|$))`),
			nextBulletRegex: H((l) => new RegExp(`^ {0,${l}}(?:[*+-]|\\d{1,9}[.)])((?:[ 	][^\\n]*)?(?:\\n|$))`)),
			hrRegex: H((l) => new RegExp(`^ {0,${l}}((?:-[ 	]*){3,}|(?:_[ 	]*){3,}|(?:\\*[ 	]*){3,})(?:\\n+|$)`)),
			fencesBeginRegex: H((l) => new RegExp(`^ {0,${l}}(?:\`\`\`|~~~)`)),
			headingBeginRegex: H((l) => new RegExp(`^ {0,${l}}#{1,6}(?:\\s|$)`)),
			pedanticHeadingBeginRegex: H((l) => new RegExp(`^ {0,${l}}#`)),
			htmlBeginRegex: H((l) => new RegExp(`^ {0,${l}}(?:</?(?:${ge})(?:[ \\t]+|$|/?>)|<(?:(?:script|pre|style|textarea)(?:[\\s>]|$)|!--)|<\\?|<![A-Za-z]|<!\\[CDATA\\[)`, "i")),
			blockquoteBeginRegex: H((l) => new RegExp(`^ {0,${l}}>`)),
			nestedContainerMarkers: /^(?: {0,3}(?:(?:[*+-]|\d{1,9}[.)])[ \t]+|>[ \t]?))+/
		};
		var Ue = /^(?:[ \t]*(?:\n|$))+/;
		var Ke = /^((?: {4}| {0,3}\t)[^\n]+(?:\n(?:[ \t]*(?:\n|$))*)?)+/;
		var Xe = /^ {0,3}(`{3,}(?=[^`\n]*(?:\n|$))|~{3,})([^\n]*)(?:\n|$)(?:|([\s\S]*?)(?:\n|$))(?: {0,3}(?:(?=`)\1`*|(?=~)\1~*)[ \t]*(?=\n|$)|$)/;
		var V = /^ {0,3}((?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/;
		var Ve = /^ {0,3}(#{1,6})(?=\s|$)(.*)(?:\n+|$)/;
		var de = / {0,3}(?:[*+-]|\d{1,9}[.)])/;
		var ge = "address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|meta|nav|noframes|ol|optgroup|option|p|param|search|section|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul";
		var J = d(" {0,3}(?:</?(?:tag)(?:[ \\t]+|\\n|/?>)|<(?:(?:script|pre|style|textarea)(?:[\\s>]|$)|!--)|<\\?|<![A-Za-z]|<!\\[CDATA\\[)").replace("tag", ge).getRegex();
		var Le = /^(?!bull |blockCode|fences|blockquote|heading|html|table)((?:.|\n(?!\s*?\n|bull |fences|blockquote|heading|hr|html|table))+?)\n {0,3}(=+|-+)[ \t]*(?:\n+|$)/;
		var Ie = d(Le).replace(/bull/g, de).replace(/blockCode/g, /(?: {4}| {0,3}\t)/).replace(/fences/g, / {0,3}(?:`{3,}|~{3,})/).replace(/blockquote/g, / {0,3}>/).replace(/heading/g, / {0,3}#{1,6}(?:\s|$)/).replace(/hr/g, / {0,3}(?:(?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/).replace(/\|table/g, "").replace(/html/g, J).getRegex();
		var Je = d(Le).replace(/bull/g, de).replace(/blockCode/g, /(?: {4}| {0,3}\t)/).replace(/fences/g, / {0,3}(?:`{3,}|~{3,})/).replace(/blockquote/g, / {0,3}>/).replace(/heading/g, / {0,3}#{1,6}(?:\s|$)/).replace(/hr/g, / {0,3}(?:(?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/).replace(/table/g, / {0,3}\|?(?:[:\- ]*\|)+[\:\- ]*\n/).replace(/html/g, J).getRegex();
		var ke = /^([^\n]+(?:\n(?!hr|heading|lheading|blockquote|fences|list|html|table|[ \t]+\n)[^\n]+)*)/;
		var Ye = /^[^\n]+/;
		var fe = /(?!\s*\])(?:\\[\s\S]|[^\[\]\\\n]|\n(?![ \t]*\n))+/;
		var et = d(/^ {0,3}\[(label)\]: *(?:\n[ \t]*)?([^<\s][^\s]*|<(?:\\.|[^\n<>\\])*>)(?:(?: +(?:\n[ \t]*)?| *\n[ \t]*)(title))? *(?:\n+|$)/).replace("label", fe).replace("title", /(?:"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\\n]|\n(?!\n))*'|\((?:\\[\s\S]|[^()\\])*\))/).getRegex();
		var tt = d(/^(bull)([ \t][^\n]*?)?(?:\n|$)/).replace(/bull/g, de).getRegex();
		var me = /<!--(?:-?>|[\s\S]*?(?:-->|$))/;
		var nt = d("^ {0,3}(?:<(script|pre|style|textarea)[\\s>][\\s\\S]*?(?:</\\1>[^\\n]*\\n*|$)|comment[^\\n]*(\\n+|$)|<\\?[\\s\\S]*?(?:\\?>[^\\n]*\\n*|$)|<![A-Z][\\s\\S]*?(?:>[^\\n]*\\n*|$)|<!\\[CDATA\\[[\\s\\S]*?(?:\\]\\]>[^\\n]*\\n*|$)|</?(tag)(?:[ \\t]+|\\n|/?>|$)[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$)|<(?!(?:script|pre|style|textarea)(?![a-z0-9-]))([a-z][a-z0-9-]*)(?:attribute)*?[ \\t]*/?>(?=[ \\t]*(?:\\n|$))[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$)|</[a-z][a-z0-9-]*\\s*>(?=[ \\t]*(?:\\n|$))[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$))", "i").replace("comment", me).replace("tag", ge).replace("attribute", /[ \t]+[a-zA-Z:_][\w.:-]*(?:[ \t]*=[ \t]*"[^"\n]*"|[ \t]*=[ \t]*'[^'\n]*'|[ \t]*=[ \t]*[^\s"'=<>`]+)?/).getRegex();
		var Ae = (l) => d(ke).replace("hr", V).replace("heading", " {0,3}#{1,6}(?:\\s|$)").replace("|lheading", "").replace("|table", "").replace("blockquote", " {0,3}>").replace("fences", " {0,3}(?:`{3,}(?=[^`\\n]*(?:\\n|$))|~~~)[^\\n]*(?:\\n|$)").replace("list", l).replace("html", J).getRegex();
		var rt = Ae(/ {0,3}(?:[*+-]|1[.)])[ \t]+[^ \t\n]/);
		var st = Ae(/ {0,3}(?:[*+-]|\d{1,9}[.)])(?:[ \t]|\n|$)/);
		var ye = / {0,3}> ?(?:(?!blank)(paragraph)|[^\n]*)(?:\n|$)/;
		var xe = {
			blockquote: d(/^(first)(?:next)*/).replace("first", d(ye).replace("blank", /[ \t]*(?:\n|$)| {4}/).getRegex()).replace("next", d(ye).replace("blank", /[ \t]*(?:\n|$)/).getRegex()).replace(/paragraph/g, st).getRegex(),
			code: Ke,
			def: et,
			fences: Xe,
			heading: Ve,
			hr: V,
			html: nt,
			lheading: Ie,
			list: tt,
			newline: Ue,
			paragraph: rt,
			table: v,
			text: Ye
		};
		var ot = d(Ce + "(?:\\n((?:(?! *\\n|hr|heading|blockquote|code|fences|list|html).*(?:\\n|$))*)\\n*|$)").replace("hr", V).replace("heading", " {0,3}#{1,6}(?:\\s|$)").replace("blockquote", " {0,3}>").replace("code", "(?: {4}| {0,3}	)[^\\n]").replace("fences", " {0,3}(?:`{3,}(?=[^`\\n]*(?:\\n|$))|~~~)[^\\n]*(?:\\n|$)").replace("list", " {0,3}(?:[*+-]|1[.)])[ \\t]").replace("html", J).getRegex();
		var at = {
			...xe,
			lheading: Je,
			table: ot,
			paragraph: d(ke).replace("hr", V).replace("heading", " {0,3}#{1,6}(?:\\s|$)").replace("|lheading", "").replace("table", T.tableHeader).replace("blockquote", " {0,3}>").replace("fences", " {0,3}(?:`{3,}(?=[^`\\n]*(?:\\n|$))|~~~)[^\\n]*(?:\\n|$)").replace("list", " {0,3}(?:[*+-]|1[.)])[ \\t]+[^ \\t\\n]").replace("html", J).getRegex()
		};
		var lt = {
			...xe,
			html: d(`^ *(?:comment(?: *\\n|\\s*$)|<(tag)[\\s\\S]+?</\\1>(?: *\\n{2,}|\\s*$)|<tag(?:"[^"]*"|'[^']*'|\\s[^'"/>\\s]*)*?/?>(?: *\\n{2,}|\\s*$))`).replace("comment", me).replace(/tag/g, "(?!(?:a|em|strong|small|s|cite|q|dfn|abbr|data|time|code|var|samp|kbd|sub|sup|i|b|u|mark|ruby|rt|rp|bdi|bdo|span|br|wbr|ins|del|img)\\b)\\w+(?!:|[^\\w\\s@]*@)\\b").getRegex(),
			def: /^ *\[([^\]]+)\]: *<?([^\s>]+)>?(?: +(["(][^\n]+[")]))? *(?:\n+|$)/,
			heading: /^(#{1,6})(.*)(?:\n+|$)/,
			fences: v,
			lheading: /^(.+?)\n {0,3}(=+|-+) *(?:\n+|$)/,
			paragraph: d(ke).replace("hr", V).replace("heading", ` *#{1,6} *[^
]`).replace("|table", "").replace("blockquote", " {0,3}>").replace("|fences", "").replace("|list", "").replace("|html", "").replace("|tag", "").replace("lheading", Ie).getRegex()
		};
		var ut = /^\\([!"#$%&'()*+,\-./:;<=>?@\[\]\\^_`{|}~])/;
		var ct = /^(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/;
		var Ee = /^( {2,}|\\)\n(?!\s*$)[ \t]*/;
		var pt = /^(`+|[^`])(?:(?= {2,}\n)|[\s\S]*?(?:(?=[\\<!\[`*_]|\b_|$)|[^ ](?= {2,}\n)))/;
		var I = /[\p{P}\p{S}]/u;
		var N = /[\s\p{P}\p{S}]/u;
		var Y = /[^\s\p{P}\p{S}]/u;
		var ht = d(/^((?![*_])punctSpace)/, "u").replace(/punctSpace/g, N).getRegex();
		var dt = /[\p{Pi}\p{Ps}"']/u;
		var ze = /(?!~)[\p{P}\p{S}]/u;
		var gt = /(?!~)[\s\p{P}\p{S}]/u;
		var kt = /(?:[^\s\p{P}\p{S}]|~)/u;
		var ft = d(/link|precode-code|html/, "g").replace("link", /\[(?:[^\[\]`]|(?<a>`+)[^`]+\k<a>(?!`))*?\]\((?:\\[\s\S]|[^\\\(\)]|\((?:\\[\s\S]|[^\\\(\)])*\))*\)/).replace("precode-", $e ? "(?<!`)()" : "(^^|[^`])").replace("code", /(?<b>`+)[^`]+\k<b>(?!`)/).replace("html", /<(?! )[^<>]*?>/).getRegex();
		var Me = /^(?:\*+(?:((?!\*)punct)|([^\s*]))?)|^_+(?:((?!_)punct)|([^\s_]))?/;
		var mt = d(Me, "u").replace(/punct/g, I).getRegex();
		var xt = d(Me, "u").replace(/punct/g, ze).getRegex();
		var Rt = d(/^(?:\*+(?:((?!\*)(?!openQuote)punct)|([^\s*]))?)|^_+(?:((?!_)(?!openQuote)punct)|([^\s_]))?/, "u").replace(/openQuote/g, dt).replace(/punct/g, I).getRegex();
		var Be = "^[^_*]*?__[^_*]*?\\*[^_*]*?(?=__)|[^*]+(?=[^*])|(?!\\*)punct(\\*+)(?=[\\s]|$)|notPunctSpace(\\*+)(?!\\*)(?=punctSpace|$)|(?!\\*)punctSpace(\\*+)(?=notPunctSpace)|[\\s](\\*+)(?!\\*)(?=punct)|(?!\\*)punct(\\*+)(?!\\*)(?=punct)|notPunctSpace(\\*+)(?=notPunctSpace)";
		var Tt = d(Be, "gu").replace(/notPunctSpace/g, Y).replace(/punctSpace/g, N).replace(/punct/g, I).getRegex();
		var Ot = d(Be, "gu").replace(/notPunctSpace/g, kt).replace(/punctSpace/g, gt).replace(/punct/g, ze).getRegex();
		var Pt = d("^[^_*]*?__[^_*]*?\\*[^_*]*?(?=__)|[^*]+(?=[^*])|(?!\\*)punct(\\*+)(?=[\\s]|$)|notPunctSpace(\\*+)(?!\\*)(?=punctSpace|$)|(?!\\*)[\\s](\\*+)(?=notPunctSpace)|[\\s](\\*+)(?!\\*)(?=punct)|(?!\\*)punct(\\*+)(?!\\*)(?=punct)|(?:(?!\\*)punct|notPunctSpace)(\\*+)(?!\\*)(?=notPunctSpace)", "gu").replace(/notPunctSpace/g, Y).replace(/punctSpace/g, N).replace(/punct/g, I).getRegex();
		var yt = d("^[^_*]*?\\*\\*[^_*]*?_[^_*]*?(?=\\*\\*)|[^_]+(?=[^_])|(?!_)punct(_+)(?=[\\s]|$)|notPunctSpace(_+)(?!_)(?=punctSpace|$)|(?!_)punctSpace(_+)(?=notPunctSpace)|[\\s](_+)(?!_)(?=punct)|(?!_)punct(_+)(?!_)(?=punct)", "gu").replace(/notPunctSpace/g, Y).replace(/punctSpace/g, N).replace(/punct/g, I).getRegex();
		var _t = d("^[^_*]*?\\*\\*[^_*]*?_[^_*]*?(?=\\*\\*)|[^_]+(?=[^_])|(?!_)punct(_+)(?=[\\s]|$)|notPunctSpace(_+)(?!_)(?=punctSpace|$)|(?!_)[\\s](_+)(?=notPunctSpace)|[\\s](_+)(?!_)(?=punct)|(?!_)punct(_+)(?!_)(?=punct)|(?:(?!_)punct|notPunctSpace)(_+)(?!_)(?=notPunctSpace)", "gu").replace(/notPunctSpace/g, Y).replace(/punctSpace/g, N).replace(/punct/g, I).getRegex();
		var $t = d(/^~~?(?:((?!~)punct)|[^\s~])/, "u").replace(/punct/g, I).getRegex();
		var Lt = d("^[^~]+(?=[^~])|(?!~)punct(~~?)(?=[\\s]|$)|notPunctSpace(~~?)(?!~)(?=punctSpace|$)|(?!~)punctSpace(~~?)(?=notPunctSpace)|[\\s](~~?)(?!~)(?=punct)|(?!~)punct(~~?)(?!~)(?=punct)|notPunctSpace(~~?)(?=notPunctSpace)", "gu").replace(/notPunctSpace/g, Y).replace(/punctSpace/g, N).replace(/punct/g, I).getRegex();
		var It = d(/\\(punct)/, "gu").replace(/punct/g, I).getRegex();
		var At = d(/(`+)(?:[^`]|[^`][\s\S]*?[^`])\1(?!`)|`+|\\(punct)/, "gu").replace(/punct/g, I).getRegex();
		var Et = d(/^<(scheme:[^\s\x00-\x1f<>]*|email)>/).replace("scheme", /[a-zA-Z][a-zA-Z0-9+.-]{1,31}/).replace("email", /[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+(@)[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+(?![-_])/).getRegex();
		var zt = d(me).replace("(?:-->|$)", "-->").getRegex();
		var Mt = d("^comment|^</[a-zA-Z][a-zA-Z0-9-]*\\s*>|^<[a-zA-Z][a-zA-Z0-9-]*(?:attribute)*?\\s*/?>|^<\\?[\\s\\S]*?\\?>|^<![a-zA-Z]+\\s[\\s\\S]*?>|^<!\\[CDATA\\[[\\s\\S]*?\\]\\]>").replace("comment", zt).replace("attribute", /\s+[a-zA-Z:_][\w.:-]*(?:\s*=\s*"[^"]*"|\s*=\s*'[^']*'|\s*=\s*[^\s"'=<>`]+)?/).getRegex();
		var De = /\[(?:\\[\s\S]|[^\[\]\\])*\]/;
		var ie = d(/(?:\[(?:brackets|\\[\s\S]|[^\[\]\\])*\]|\\[\s\S]|`+(?!`)[^`]*?`+(?!`)|``+(?=\])|[^\[\]\\`])*?/).replace("brackets", De).getRegex();
		var oe = /\\[^ \t\n\x00-\x1f]|\\(?=[ \t\n])|[^ \t\n\x00-\x1f\\()]/;
		var Bt = d(/\((?:char)*\)/).replace("char", oe).getRegex();
		var Dt = d(/\((?:char|p1)*\)/).replace("char", oe).replace("p1", Bt).getRegex();
		var qt = d(/\((?:char|p2)*\)/).replace("char", oe).replace("p2", Dt).getRegex();
		var Ht = d(/(?!<)(?:char|p3)+/).replace("char", oe).replace("p3", qt).getRegex();
		var vt = d(/^!?\[(label)\]\([ \t\n]*(href)(?:(?:[ \t]+(?:\n[ \t]*)?|\n[ \t]*)(title))?[ \t\n]*\)/).replace("label", ie).replace("href", d(/<(?:\\.|[^\n<>\\])*>|bareHref|(?=\))/).replace("bareHref", Ht).getRegex()).replace("title", /"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\((?:\\[\s\S]|[^)\\])*\)/).getRegex();
		var Zt = d(/^!?\[(label)\]\[(ref)\]/).replace("label", ie).replace("ref", fe).getRegex();
		var jt = d(/^!?\[(ref)\](?:\[\])?/).replace("ref", fe).getRegex();
		var Se = /(?!\s*\])(?:\\[\s\S]|[^\[\]\\]){1,999}/;
		var Ft = d(/(?:[^\[\]\\`]*(?:\[(?:brackets|\\[\s\S]|[^\[\]\\])*\]|\\[\s\S]|`+(?!`)[^`]*?`+(?!`)|``+(?=\]))){0,999}?[^\[\]\\`]*?/).replace("brackets", De).getRegex();
		var Gt = d("reflink|nolink(?!\\()", "g").replace("reflink", d(/^!?\[(label)\]\[(ref)\]/).replace("label", Ft).replace("ref", Se).getRegex()).replace("nolink", d(/^!?\[(ref)\](?:\[\])?/).replace("ref", Se).getRegex()).getRegex();
		var _e = /[hH][tT][tT][pP][sS]?|[fF][tT][pP]/;
		var Qt = d(/(?:mailto:email|xmpp:email(?:\/[A-Za-z0-9@.]+)?)/).replace(/email/g, /[A-Za-z0-9._+-]+@[a-zA-Z0-9-_]+(?:\.[a-zA-Z0-9-_]*[a-zA-Z0-9])+(?![\w-])/).getRegex();
		var be = {
			_backpedal: v,
			anyPunctuation: It,
			anyPunctuationOutsideCode: At,
			autolink: Et,
			blockSkip: ft,
			br: Ee,
			code: ct,
			del: v,
			delLDelim: v,
			delRDelim: v,
			emStrongLDelim: mt,
			emStrongRDelimAst: Tt,
			emStrongRDelimUnd: yt,
			escape: ut,
			link: vt,
			nolink: jt,
			punctuation: ht,
			reflink: Zt,
			reflinkSearch: Gt,
			tag: Mt,
			text: pt,
			url: v
		};
		var Wt = {
			...be,
			emStrongLDelim: Rt,
			emStrongRDelimAst: Pt,
			emStrongRDelimUnd: _t,
			link: d(/^!?\[(label)\]\((.*?)\)/).replace("label", ie).getRegex(),
			reflink: d(/^!?\[(label)\]\s*\[([^\]]*)\]/).replace("label", ie).getRegex()
		};
		var he = {
			...be,
			emStrongRDelimAst: Ot,
			emStrongLDelim: xt,
			delLDelim: $t,
			delRDelim: Lt,
			url: d(/^emailProtocol|^((?:protocol):\/\/|www\.)(?:[a-zA-Z0-9\-]+\.?)+[^\s<]*|^email/).replace("emailProtocol", Qt).replace("protocol", _e).replace("email", /[A-Za-z0-9._+-]+(@)[a-zA-Z0-9-_]+(?:\.[a-zA-Z0-9-_]*[a-zA-Z0-9])+(?![\w-])/).getRegex(),
			_backpedal: /(?:[^?!.,:;*_'"~()&]+|\([^)]*\)|&(?![a-zA-Z0-9]+;$)|[?!.,:;*_'"~)]+(?!$))+/,
			del: /^(~~?)(?=[^\s~])((?:\\[\s\S]|[^\\])*?(?:\\[\s\S]|[^\s~\\]))\1(?=[^~]|$)/,
			text: d(/^(?:[A-Za-z0-9.+-]+(?=@)|[^a-zA-Z0-9](?=emailProtocol)|(`+|~+|[^`~])(?:(?=[`~])|(?= {2,}\n)|(?=[a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-]+@)|[\s\S]*?(?:(?=[\\<!\[`*~_]|\b_|protocol:\/\/|wwwStart|$)|[^ ](?= {2,}\n)|[^a-zA-Z0-9](?=emailProtocol)|[^a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-](?=[a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-]+@))))/).replace("protocol", _e).replace(/emailProtocol/g, /(?:mailto|xmpp):/).replace("wwwStart", $e ? "(?<![^\\s*_~(])www\\." : "www\\.").getRegex()
		};
		var Ut = {
			...he,
			br: d(Ee).replace("{2,}", "*").getRegex(),
			text: d(he.text).replace("\\b_", "\\b_| {2,}\\n").replace(/\{2,\}/g, "*").getRegex()
		};
		var ee = {
			normal: xe,
			gfm: at,
			pedantic: lt
		};
		var Q = {
			normal: be,
			gfm: he,
			breaks: Ut,
			pedantic: Wt
		};
		var Kt = {
			"&": "&amp;",
			"<": "&lt;",
			">": "&gt;",
			"\"": "&quot;",
			"'": "&#39;"
		};
		var qe = (l) => Kt[l];
		function y(l, e) {
			if (e) {
				if (T.escapeTest.test(l)) return l.replace(T.escapeReplace, qe);
			} else if (T.escapeTestNoEncode.test(l)) return l.replace(T.escapeReplaceNoEncode, qe);
			return l;
		}
		function ve(l) {
			return T.numericCharacterReference.test(l) ? l.replace(T.numericCharacterReferenceOrAmpersand, (e, t, n) => {
				if (t === void 0 && n === void 0) return "&amp;";
				let r = t === void 0 ? Number.parseInt(n, 16) : Number.parseInt(t, 10);
				return r === 0 || r > 1114111 || r >= 55296 && r <= 57343 ? "�" : r === 38 ? "&amp;" : String.fromCodePoint(r);
			}) : l;
		}
		function Re(l) {
			try {
				l = encodeURI(l).replace(T.percentDecode, "%");
			} catch {
				return null;
			}
			return l;
		}
		function ae(l, e) {
			let n = l.replace(T.findPipe, (s, o, i) => {
				let a = !1, c = o;
				for (; --c >= 0 && i[c] === "\\";) a = !a;
				return a ? "|" : " |";
			}).split(T.splitPipe), r = 0;
			if (n[0].trim() || n.shift(), n.length > 0 && !n.at(-1)?.trim() && n.pop(), e) if (n.length > e) n.splice(e);
			else for (; n.length < e;) n.push("");
			for (; r < n.length; r++) n[r] = n[r].trim().replace(T.slashPipe, "|");
			return n;
		}
		function A(l, e, t) {
			let n = l.length;
			if (n === 0) return "";
			let r = 0;
			for (; r < n;) {
				let s = l.charAt(n - r - 1);
				if (s === e && !t) r++;
				else if (s !== e && t) r++;
				else break;
			}
			return l.slice(0, n - r);
		}
		function Te(l) {
			let e = l.split(`
`), t = e.length - 1;
			for (; t >= 0 && T.blankLine.test(e[t]);) t--;
			return e.length - t <= 2 ? l : e.slice(0, t + 1).join(`
`);
		}
		function U(l) {
			return l.trim().replace(T.multipleSpaceGlobal, " ").toLowerCase().toUpperCase().toLowerCase();
		}
		function Oe(l, e) {
			if (l.indexOf(e[0]) === -1 && l.indexOf(e[1]) === -1) return -1;
			let t = 0;
			for (let n = 0; n < l.length; n++) if (l[n] === "\\") n++;
			else if (l[n] === e[0]) t++;
			else if (l[n] === e[1] && (t--, t < 0)) return n;
			return t > 0 ? -2 : -1;
		}
		var W = /* @__PURE__ */ new WeakMap();
		function we(l) {
			let e = {
				"*": -1,
				_: -1
			}, t = -1, n = l.length;
			for (let r = 0; r < n; r++) {
				let s = l[r];
				if (s !== "*" && s !== "_" && s !== "~") continue;
				let o = r === 0 ? `
` : l[r - 1], i = r + 1;
				for (; i < n && l[i] === s;) i++;
				o !== " " && o !== "	" && o !== `
` && o !== "\r" && o !== "\f" && (s === "~" ? t = r : e[s] = r), r = i - 1;
			}
			return {
				maskedSrc: l,
				lastPossibleEmStrongCloserIndex: e,
				lastPossibleDelCloserIndex: t
			};
		}
		function Ze(l, e) {
			let t = we(e), n = W.get(l);
			n ? n.push(t) : W.set(l, [t]);
		}
		function je(l) {
			let e = W.get(l);
			e && (e.pop(), e.length === 0 && W.delete(l));
		}
		function le(l, e, t) {
			let n = W.get(l)?.at(-1);
			return n && n.maskedSrc === e ? n.lastPossibleEmStrongCloserIndex[t] : we(e).lastPossibleEmStrongCloserIndex[t];
		}
		function ue(l, e) {
			let t = W.get(l)?.at(-1);
			return t && t.maskedSrc === e ? t.lastPossibleDelCloserIndex : we(e).lastPossibleDelCloserIndex;
		}
		function te(l, e = 0) {
			let t = e, n = "";
			for (let r of l) if (r === "	") {
				let s = 4 - t % 4;
				n += " ".repeat(s), t += s;
			} else n += r, t++;
			return n;
		}
		function Fe(l) {
			let e, t = !1;
			return l.map((n) => {
				if (t) return n;
				let { depth: r, expanded: s, keptIndent: o, content: i } = Xt(n, e?.depth ?? 1 / 0);
				if (e?.depth !== r && (e = void 0), e) {
					let c = T.blockquoteFenceClose.exec(i)?.[1];
					return !c || c[0] !== e.marker[0] || c.length < e.marker.length ? o : (e = void 0, s);
				}
				if (t = T.blockquoteListItemStart.test(i), t) return n;
				let a = T.blockquoteFenceOpen.exec(i)?.[1];
				return a && (e = {
					marker: a,
					depth: r
				}), s;
			}).join(`
`);
		}
		function Xt(l, e) {
			let t = 0, n = 0, r = 0, s = 0, o = "";
			for (; r < e;) {
				let u = t, g = n;
				for (; l[u] === " " || l[u] === "	";) g += He(l[u], g), u++;
				if (l[u] !== ">" || g - s > 3) break;
				o += " ".repeat(g - n) + ">", r++, t = u + 1, n = g + 1, s = l[t] === " " || l[t] === "	" ? n + 1 : n;
			}
			if (r === 0) return {
				depth: r,
				expanded: l,
				keptIndent: l,
				content: l
			};
			let i = "", a = "";
			for (; (l[t] === " " || l[t] === "	") && n < s + 4;) {
				let u = He(l[t], n);
				i += " ".repeat(u), a += n < s && u > 1 ? " ".repeat(u) : l[t], n += u, t++;
			}
			let c = l.slice(t);
			return {
				depth: r,
				expanded: o + i + c,
				keptIndent: o + a + c,
				content: " ".repeat(Math.max(0, n - s)) + c
			};
		}
		function He(l, e) {
			return l === "	" ? 4 - e % 4 : 1;
		}
		function Vt(l, e) {
			let t = "";
			for (let n = 0; n < l.length; n++) {
				if (l[n] === "`") {
					let r = e.inline.code.exec(l.slice(n));
					if (r) {
						t += r[0], n += r[0].length - 1;
						continue;
					}
				}
				if (l[n] === "\\" && (l[n + 1] === "[" || l[n + 1] === "]")) {
					t += l[n + 1], n++;
					continue;
				}
				t += l[n];
			}
			return t;
		}
		function Ge(l, e, t, n, r) {
			let s = e.href, o = e.title || null, i = Vt(l[1], r), a = l[0].charAt(0) === "!", c = n.state.inLink, u = n.state.linkEmitted, g = n.state.inRawBlock;
			n.state.inLink = !0, n.state.linkEmitted = !1;
			let h = n.inlineTokens(i), p = n.state.linkEmitted;
			if (n.state.linkEmitted = u, n.state.inLink = c, !a) {
				if (p) {
					n.state.inRawBlock = g;
					return;
				}
				n.state.linkEmitted = !0;
			}
			return {
				type: a ? "image" : "link",
				raw: t,
				href: s,
				title: o,
				text: i,
				tokens: h
			};
		}
		function Jt(l, e, t) {
			let n = l.match(t.other.indentCodeCompensation);
			if (n === null) return e;
			let r = n[1];
			return e.split(`
`).map((s) => {
				let o = s.match(t.other.beginningSpace);
				if (o === null) return s;
				let [i] = o;
				return s.slice(Math.min(i.length, r.length));
			}).join(`
`);
		}
		function Ne(l, e, t, n) {
			if (!e.includes("<")) return !1;
			for (let r = 0; r < e.length; r++) {
				if (e[r] === "\\") {
					r++;
					continue;
				}
				if (e[r] === "`") {
					let i = n.inline.code.exec(e.slice(r));
					if (i) {
						r += i[0].length - 1;
						continue;
					}
				}
				if (e[r] !== "<") continue;
				let s = l.slice(t + r), o = n.inline.tag.exec(s) || n.inline.autolink.exec(s);
				if (o) {
					if (o[0].length > e.length - r) return !0;
					r += o[0].length - 1;
				}
			}
			return !1;
		}
		var $ = class {
			options;
			rules;
			lexer;
			constructor(e) {
				this.options = e || _;
			}
			space(e) {
				let t = this.rules.block.newline.exec(e);
				if (t && t[0].length > 0) return {
					type: "space",
					raw: t[0]
				};
			}
			code(e) {
				let t = this.rules.block.code.exec(e);
				if (t) {
					let n = this.options.pedantic ? t[0] : Te(t[0]);
					return {
						type: "code",
						raw: n,
						codeBlockStyle: "indented",
						text: n.replace(this.rules.other.codeRemoveIndent, "")
					};
				}
			}
			fences(e) {
				let t = this.rules.block.fences.exec(e);
				if (t) {
					let n = t[0], r = Jt(n, t[3] || "", this.rules);
					return t[3] !== void 0 && (r === "" || r.endsWith(`
`)) && (r += `
`), {
						type: "code",
						raw: n,
						lang: t[2] ? t[2].trim().replace(this.rules.inline.anyPunctuation, "$1") : t[2],
						text: r
					};
				}
			}
			heading(e) {
				let t = this.rules.block.heading.exec(e);
				if (t) {
					let n = t[2].trim();
					if (this.rules.other.endingHash.test(n)) {
						let r = A(n, "#");
						(this.options.pedantic || !r || this.rules.other.endingSpaceTabChar.test(r)) && (n = r.trim());
					}
					return {
						type: "heading",
						raw: A(t[0], `
`),
						depth: t[1].length,
						text: n,
						tokens: this.lexer.inline(n)
					};
				}
			}
			hr(e) {
				let t = this.rules.block.hr.exec(e);
				if (t) return {
					type: "hr",
					raw: A(t[0], `
`)
				};
			}
			blockquote(e) {
				let t = this.rules.block.blockquote.exec(e);
				if (t) {
					let n = A(t[0], `
`).split(`
`), r = "", s = "", o = [];
					for (; n.length > 0;) {
						let i = !1, a = [], c = 0;
						for (; c < n.length; c++) if (this.rules.other.blockquoteStart.test(n[c])) a.push(n[c]), i = !0;
						else if (!i) a.push(n[c]);
						else break;
						n = n.slice(c);
						let u = a.join(`
`), h = (this.lexer.state.top && !this.lexer.state.inBlockquote && u.includes("	") ? Fe(a) : u).replace(this.rules.other.blockquoteMarkerWhitespace, (O, k, m) => m.startsWith(" ") ? k + " " + m.slice(1) : k + te(m, k.length)).replace(this.rules.other.blockquoteSetextReplace, `
    $1`).replace(this.rules.other.blockquoteSetextReplace2, "");
						r = r ? `${r}
${u}` : u, s = s ? `${s}
${h}` : h;
						let p = this.lexer.state.top, x = this.lexer.state.inBlockquote;
						if (this.lexer.state.top = !0, this.lexer.state.inBlockquote = !0, this.lexer.blockTokens(h, o, !0), this.lexer.state.top = p, this.lexer.state.inBlockquote = x, n.length === 0) break;
						let f = o.at(-1);
						if (f?.type === "code" || f?.type === "heading" || f?.type === "hr" || f?.type === "html" || f?.type === "table") break;
						if (f?.type === "blockquote") {
							let O = f, k = n.join(`
`), m = O.raw + `
` + k.replace(this.rules.other.blockquoteSetextReplace2, "");
							this.lexer.state.inBlockquote = !0;
							let S = this.blockquote(m);
							this.lexer.state.inBlockquote = x, o[o.length - 1] = S;
							let R = m.substring(S.raw.length).replace(/^\n/, ""), B = R ? R.split(`
`).length : 0, L = B ? n.slice(0, -B) : n;
							if (L.length > 0 && (r = `${r}
${L.join(`
`)}`), s = s.substring(0, s.length - O.text.length) + S.text, n = n.slice(L.length), n.length > 0 && this.rules.other.blockquoteStart.test(n[0])) continue;
							break;
						} else if (f?.type === "list") {
							let O = f, k = O.raw + `
` + n.join(`
`), m = this.list(k);
							o[o.length - 1] = m;
							let S = m.raw.length > O.raw.length ? k.slice(O.raw.length + 1, m.raw.length).split(`
`).length : 0;
							if (S > 0) {
								let R = n.slice(0, S).join(`
`);
								r = `${r}
${R}`, s = `${s}
${R}`;
							}
							if (n = n.slice(S), n.length > 0 && !this.rules.other.blockquoteStart.test(n[0])) break;
							continue;
						}
					}
					return {
						type: "blockquote",
						raw: r,
						tokens: o,
						text: s
					};
				}
			}
			list(e) {
				let t = this.rules.block.list.exec(e);
				if (t) {
					if (!this.options.pedantic && this.lexer.state.lastToken?.type === "text" && !this.rules.other.listInterruptsParagraph.test(e)) return;
					let n = e, r = () => n.length - e.length, s = t[1].trim(), o = s.length > 1, i = {
						type: "list",
						raw: "",
						ordered: o,
						start: o ? +s.slice(0, -1) : "",
						loose: !1,
						items: []
					};
					s = o ? `\\d{1,9}\\${s.slice(-1)}` : `\\${s}`, this.options.pedantic && (s = o ? s : "[*+-]");
					let a = this.rules.other.listItemRegex(s), c = !1;
					for (; e;) {
						let h = !1, p = "";
						if (!(t = a.exec(e)) || this.rules.block.hr.test(e)) break;
						let x = r();
						e = e.substring(t[0].length);
						let f = t[2].split(`
`, 1)[0], O = t[1].length, k = this.options.pedantic ? te(f, O) : f.replace(this.rules.other.leadingSpaceTab, (L) => te(L, O)), m = e.split(`
`, 1)[0], S = !k.trim(), R = 0;
						if (this.options.pedantic ? (R = 2, p = k.trimStart()) : S ? R = O + 1 : (R = k.search(this.rules.other.nonSpaceChar), R = R > 4 ? 1 : R, p = k.slice(R), R += O), S && this.rules.other.blankLine.test(m) && (e = e.substring(m.length + 1), h = !0), !h) {
							let L = this.rules.other.nextBulletRegex(R), K = this.rules.other.hrRegex(R), re = this.rules.other.fencesBeginRegex(R), q = this.options.pedantic ? this.rules.other.pedanticHeadingBeginRegex(R) : this.rules.other.headingBeginRegex(R), X = this.rules.other.htmlBeginRegex(R), se = this.rules.other.blockquoteBeginRegex(R), ce = !1;
							for (; e;) {
								let Pe = e.split(`
`, 1)[0], j;
								if (m = Pe, this.options.pedantic ? (m = m.replace(this.rules.other.listReplaceNesting, "  "), j = m) : j = m.replace(this.rules.other.leadingSpaceTab, (C) => te(C)), re.test(m) || q.test(m) || X.test(m) || se.test(m) || L.test(m) || K.test(m)) break;
								if (j.search(this.rules.other.nonSpaceChar) >= R || !m.trim()) p += `
` + j.slice(R), ce = !1;
								else {
									if (S) break;
									let C = k;
									if (!this.options.pedantic && !p.includes(`
`) && !k.includes("	")) {
										let F;
										for (; !K.test(C) && (F = this.rules.other.nestedBlockMarker.exec(C));) C = C.slice(F[0].length);
										if (!C.trim()) break;
									}
									if (C.replace(this.rules.other.tabCharGlobal, "    ").search(this.rules.other.nonSpaceChar) >= 4 || re.test(C) || q.test(C) || X.test(C) || K.test(C)) break;
									if (!this.options.pedantic && !ce) {
										let F = k.replace(this.rules.other.nestedContainerMarkers, "");
										if (this.rules.block.fences.test(F) || this.rules.block.heading.test(F) || this.rules.block.hr.test(F)) break;
									}
									let We = !this.options.pedantic && /^ {0,3}(?:=+|-+) *$/.test(m) && this.rules.block.lheading.test(`${k}
${m}`) ? `    ${j.replace(/^ {0,3}/, "")}` : m;
									p += `
` + We, ce = !0;
								}
								S = !m.trim(), e = e.substring(Pe.length + 1), k = j.slice(R);
							}
						}
						let B = n.slice(x, r());
						i.loose || (c ? i.loose = !0 : this.rules.other.doubleBlankLine.test(B) && (c = !0)), i.items.push({
							type: "list_item",
							raw: B,
							task: !!this.options.gfm && this.rules.other.listIsTask.test(p),
							loose: !1,
							text: p,
							tokens: []
						});
					}
					let u = i.items.at(-1);
					if (u) u.raw = u.raw.trimEnd(), u.text = u.text.trimEnd();
					else return;
					i.raw = n.slice(0, r()).trimEnd();
					let g = [];
					for (let h of i.items) if (this.lexer.state.top = !1, g.push(this.lexer.inlineQueue.length), h.tokens = this.lexer.blockTokens(h.text, []), !i.loose) {
						let p = h.tokens.filter((f) => f.type === "space");
						i.loose = p.length > 0 && p.some((f) => this.rules.other.anyLine.test(f.raw));
					}
					for (let h = 0; h < i.items.length; h++) {
						let p = i.items[h], x = p.tokens[0];
						if (p.task && (x?.type === "text" || x?.type === "paragraph")) {
							p.text = p.text.replace(this.rules.other.listReplaceTask, ""), x.raw = x.raw.replace(this.rules.other.listReplaceTask, ""), x.text = x.text.replace(this.rules.other.listReplaceTask, "");
							let f = this.lexer.inlineQueue;
							for (let k = g[h]; k < f.length; k++) if (f[k].tokens === x.tokens) {
								f[k].src = f[k].src.replace(this.rules.other.listReplaceTask, "");
								break;
							}
							let O = this.rules.other.listTaskCheckbox.exec(p.raw);
							if (O) {
								let k = {
									type: "checkbox",
									raw: O[0] + " ",
									checked: O[0] !== "[ ]"
								};
								p.checked = k.checked, i.loose ? p.tokens[0] && ["paragraph", "text"].includes(p.tokens[0].type) && "tokens" in p.tokens[0] && p.tokens[0].tokens ? (p.tokens[0].raw = k.raw + p.tokens[0].raw, p.tokens[0].text = k.raw + p.tokens[0].text, p.tokens[0].tokens.unshift(k)) : p.tokens.unshift({
									type: "paragraph",
									raw: k.raw,
									text: k.raw,
									tokens: [k]
								}) : p.tokens.unshift(k);
							}
						} else p.task && (p.task = !1);
					}
					if (i.loose) for (let h of i.items) {
						h.loose = !0;
						for (let p of h.tokens) p.type === "text" && (p.type = "paragraph");
					}
					return i;
				}
			}
			html(e) {
				let t = this.rules.block.html.exec(e);
				if (t) {
					if (this.lexer.state.lastToken?.type === "paragraph" && !this.rules.other.htmlBeginRegex(4).test(e)) return;
					let n = Te(t[0]);
					return {
						type: "html",
						block: !0,
						raw: n,
						pre: t[1] === "pre" || t[1] === "script" || t[1] === "style",
						text: n
					};
				}
			}
			def(e) {
				let t = this.rules.block.def.exec(e);
				if (t) {
					if (!this.rules.other.startAngleBracket.test(t[2]) && Oe(t[2], "()") !== -1) return;
					let n = U(t[1]), r = t[2] ? t[2].replace(this.rules.other.hrefBrackets, "$1").replace(this.rules.inline.anyPunctuation, "$1") : "", s = t[3] ? t[3].substring(1, t[3].length - 1).replace(this.rules.inline.anyPunctuation, "$1") : t[3];
					return {
						type: "def",
						tag: n,
						raw: A(t[0], `
`),
						href: r,
						title: s
					};
				}
			}
			table(e) {
				let t, n;
				if (this.options.gfm && !this.options.pedantic) {
					let i = this.rules.other.tableHeader.exec(e);
					if (!i || !this.rules.other.tableDelimiter.test(i[2]) || (t = ae(i[1]), n = i[2].replace(this.rules.other.tableAlignChars, "").split("|"), t.length !== n.length)) return;
				}
				let r = this.rules.block.table.exec(e);
				if (!r || !this.rules.other.tableDelimiter.test(r[2])) return;
				t ??= ae(r[1]), n ??= r[2].replace(this.rules.other.tableAlignChars, "").split("|");
				let s = r[3]?.trim() ? r[3].replace(this.rules.other.tableRowBlankLine, "").split(`
`) : [], o = {
					type: "table",
					raw: A(r[0], `
`),
					header: [],
					align: [],
					rows: []
				};
				if (t.length === n.length) {
					for (let i of n) this.rules.other.tableAlignRight.test(i) ? o.align.push("right") : this.rules.other.tableAlignCenter.test(i) ? o.align.push("center") : this.rules.other.tableAlignLeft.test(i) ? o.align.push("left") : o.align.push(null);
					for (let i = 0; i < t.length; i++) o.header.push({
						text: t[i],
						tokens: this.lexer.inline(t[i]),
						header: !0,
						align: o.align[i]
					});
					for (let i of s) o.rows.push(ae(i, o.header.length).map((a, c) => ({
						text: a,
						tokens: this.lexer.inline(a),
						header: !1,
						align: o.align[c]
					})));
					return o;
				}
			}
			lheading(e) {
				let t = this.rules.block.lheading.exec(e);
				if (t) {
					let n = t[1].trim();
					return {
						type: "heading",
						raw: A(t[0], `
`),
						depth: t[2].charAt(0) === "=" ? 1 : 2,
						text: n,
						tokens: this.lexer.inline(n)
					};
				}
			}
			paragraph(e) {
				let t = this.rules.block.paragraph.exec(e);
				if (t) {
					let n = t[1].charAt(t[1].length - 1) === `
` ? t[1].slice(0, -1) : t[1];
					return {
						type: "paragraph",
						raw: t[0],
						text: n,
						tokens: this.lexer.inline(n)
					};
				}
			}
			text(e) {
				let t = this.rules.block.text.exec(e);
				if (t) {
					let n = t[0], r = t[0], s = this.rules.other.textIndentedContinuation.exec(e.slice(n.length));
					return s && (n += s[0], r += s[0].replace(this.rules.other.codeRemoveIndent, "")), {
						type: "text",
						raw: n,
						text: r,
						tokens: this.lexer.inline(r)
					};
				}
			}
			escape(e) {
				if (e.charCodeAt(0) !== 92) return;
				let t = this.rules.inline.escape.exec(e);
				if (t) return {
					type: "escape",
					raw: t[0],
					text: t[1]
				};
			}
			tag(e) {
				if (e.charCodeAt(0) !== 60) return;
				let t = this.rules.inline.tag.exec(e);
				if (t) return !this.lexer.state.inLink && this.rules.other.startATag.test(t[0]) ? this.lexer.state.inLink = !0 : this.lexer.state.inLink && this.rules.other.endATag.test(t[0]) && (this.lexer.state.inLink = !1), !this.lexer.state.inRawBlock && this.rules.other.startPreScriptTag.test(t[0]) ? this.lexer.state.inRawBlock = !0 : this.lexer.state.inRawBlock && this.rules.other.endPreScriptTag.test(t[0]) && (this.lexer.state.inRawBlock = !1), {
					type: "html",
					raw: t[0],
					inLink: this.lexer.state.inLink,
					inRawBlock: this.lexer.state.inRawBlock,
					block: !1,
					text: t[0]
				};
			}
			link(e) {
				if (this.lexer.state.linkParenPossible === !1) return;
				let t = e.charCodeAt(0);
				if (t !== 91 && t !== 33) return;
				let n = this.rules.inline.link.exec(e);
				if (n) {
					let r = n[0].charAt(0) === "!" ? 2 : 1;
					if (!this.options.pedantic && Ne(e, n[1], r, this.rules)) return;
					let s = n[2].trim();
					if (!this.options.pedantic && this.rules.other.startAngleBracket.test(s)) {
						if (!this.rules.other.endAngleBracket.test(s)) return;
						let c = A(s.slice(0, -1), "\\");
						if ((s.length - c.length) % 2 === 0) return;
					} else {
						let c = Oe(n[2], "()");
						if (c === -2) return;
						if (c > -1) {
							let g = (n[0].indexOf("!") === 0 ? 5 : 4) + n[1].length + c;
							n[2] = n[2].substring(0, c), n[0] = n[0].substring(0, g).trim(), n[3] = "";
						}
					}
					let o = A(n[0].slice(0, -1), "\\");
					if ((n[0].length - o.length) % 2 === 0) return;
					let i = n[2], a = "";
					if (this.options.pedantic) {
						let c = this.rules.other.pedanticHrefTitle.exec(i);
						c && (i = c[1], a = c[3]);
					} else a = n[3] ? n[3].slice(1, -1) : "";
					return i = i.trim(), this.rules.other.startAngleBracket.test(i) && (this.options.pedantic && !this.rules.other.endAngleBracket.test(s) ? i = i.slice(1) : i = i.slice(1, -1)), Ge(n, {
						href: i && i.replace(this.rules.inline.anyPunctuation, "$1"),
						title: a && a.replace(this.rules.inline.anyPunctuation, "$1")
					}, n[0], this.lexer, this.rules);
				}
			}
			reflink(e, t) {
				let n = e.charCodeAt(0);
				if (n !== 91 && n !== 33) return;
				let r;
				if ((r = this.rules.inline.reflink.exec(e)) || (r = this.rules.inline.nolink.exec(e))) {
					let s = r[0].charAt(0) === "!" ? 2 : 1;
					if (!this.options.pedantic && Ne(e, r[1], s, this.rules)) return;
					let o = t[U(r[2] || r[1])];
					if (!o) {
						let i = r[0].charAt(0);
						return {
							type: "text",
							raw: i,
							text: i
						};
					}
					return Ge(r, o, r[0], this.lexer, this.rules);
				}
			}
			emStrong(e, t, n = "") {
				let r = this.rules.inline.emStrongLDelim.exec(e);
				if (!r || !r[1] && !r[2] && !r[3] && !r[4]) return;
				let s = r[0][0], o = n === s, i = t.length - e.length, a = i;
				for (; !this.options.pedantic && a > 0 && t[a - 1] === s;) a--;
				let c = [...t.slice(Math.max(0, a - 2), a)].at(-1) ?? "", u = c === "*" || c === "_" || !!this.rules.inline.punctuation.exec(c);
				a < i && (n = c);
				let g = a < i ? u : n === "*" || n === "_" || !!this.rules.inline.punctuation.exec(n);
				if (r[4] && n.match(this.rules.other.unicodeAlphaNumeric)) return;
				let h = r[1] || r[3] || "";
				if (!h || !n || g) {
					let p = [...r[0]].length - 1, x, f, O = p, k = 0, m = i - a + p, S = !this.options.pedantic && !!c.trim() && (!!h || s === "*" && !u);
					if (s !== "*" && s !== "_") return;
					let R = s === "*" ? this.rules.inline.emStrongRDelimAst : this.rules.inline.emStrongRDelimUnd, B = le(this, t, s), L = t.length - e.length + p;
					if (B < L) return;
					t = t.slice(-1 * e.length + p);
					let K = B - L;
					for (R.lastIndex = 0; (r = R.exec(t)) !== null && !(r.index > K);) {
						if (x = r[1] || r[2] || r[3] || r[4] || r[5] || r[6], !x) continue;
						if (f = [...x].length, r[3] || r[4]) {
							O += f;
							continue;
						} else if ((r[5] || r[6] || S) && m % 3 && !((m + f) % 3)) {
							if (o && (r[5] || r[6])) break;
							k += f;
							continue;
						}
						if (O -= f, O > 0) continue;
						f = Math.min(f, f + O + k);
						let re = [...r[0]][0].length, q = e.slice(0, p + r.index + re + f);
						if (Math.min(p, f) % 2) {
							let se = q.slice(1, -1);
							return {
								type: "em",
								raw: q,
								text: se,
								tokens: this.lexer.inlineTokens(se)
							};
						}
						let X = q.slice(2, -2);
						return {
							type: "strong",
							raw: q,
							text: X,
							tokens: this.lexer.inlineTokens(X)
						};
					}
				}
			}
			codespan(e) {
				if (e.charCodeAt(0) !== 96) return;
				let t = this.rules.inline.code.exec(e);
				if (t) {
					let n = t[2].replace(this.rules.other.newLineCharGlobal, " "), r = this.rules.other.nonSpaceChar.test(n), s = this.rules.other.startingSpaceChar.test(n) && this.rules.other.endingSpaceChar.test(n);
					return r && s && (n = n.substring(1, n.length - 1)), {
						type: "codespan",
						raw: t[0],
						text: n
					};
				}
			}
			br(e) {
				let t = e.charCodeAt(0);
				if (t !== 32 && t !== 92 && t !== 10) return;
				let n = this.rules.inline.br.exec(e);
				if (n) return {
					type: "br",
					raw: n[0]
				};
			}
			del(e, t, n = "") {
				if (e.charCodeAt(0) !== 126) return;
				let r = this.rules.inline.delLDelim.exec(e);
				if (!r) return;
				if (!(r[1] || "") || !n || this.rules.inline.punctuation.exec(n)) {
					let o = [...r[0]].length - 1, i, a, c = o, u = this.rules.inline.delRDelim, g = ue(this, t), h = t.length - e.length + o;
					if (g < h) return;
					t = t.slice(-1 * e.length + o);
					let p = g - h;
					for (u.lastIndex = 0; (r = u.exec(t)) !== null && !(r.index > p);) {
						if (i = r[1] || r[2] || r[3] || r[4] || r[5] || r[6], !i || (a = [...i].length, a !== o)) continue;
						if (r[3] || r[4]) {
							c += a;
							continue;
						}
						if (c -= a, c > 0) continue;
						a = Math.min(a, a + c);
						let x = [...r[0]][0].length, f = e.slice(0, o + r.index + x + a), O = f.slice(o, -o);
						return {
							type: "del",
							raw: f,
							text: O,
							tokens: this.lexer.inlineTokens(O)
						};
					}
				}
			}
			autolink(e) {
				if (e.charCodeAt(0) !== 60) return;
				let t = this.rules.inline.autolink.exec(e);
				if (t) {
					let n, r;
					return t[2] === "@" ? (n = t[1], r = "mailto:" + n) : (n = t[1], r = n), {
						type: "link",
						raw: t[0],
						text: n,
						href: r,
						autolink: !0,
						tokens: [{
							type: "text",
							raw: n,
							text: n
						}]
					};
				}
			}
			url(e) {
				let t;
				if (t = this.rules.inline.url.exec(e)) {
					let n, r;
					if (t[2] === "@") n = t[0], r = "mailto:" + n;
					else {
						let s;
						do
							s = t[0], t[0] = this.rules.inline._backpedal.exec(t[0])?.[0] ?? "";
						while (s !== t[0]);
						n = t[0], t[1] === "www." ? r = "http://" + t[0] : r = t[0];
					}
					return {
						type: "link",
						raw: t[0],
						text: n,
						href: r,
						autolink: !0,
						tokens: [{
							type: "text",
							raw: n,
							text: n
						}]
					};
				}
			}
			inlineText(e) {
				let t = this.rules.inline.text.exec(e);
				if (t) {
					let n = this.lexer.state.inRawBlock;
					return {
						type: "text",
						raw: t[0],
						text: n ? t[0] : ve(t[0]),
						escaped: n
					};
				}
			}
		};
		var w = class l {
			tokens;
			options;
			state;
			inlineQueue;
			tokenizer;
			constructor(e) {
				this.tokens = [], this.tokens.links = Object.create(null), this.options = e || _, this.options.tokenizer = this.options.tokenizer || new $(), this.tokenizer = this.options.tokenizer, this.tokenizer.options = this.options, this.tokenizer.lexer = this, this.inlineQueue = [], this.state = {
					inLink: !1,
					inRawBlock: !1,
					linkEmitted: !1,
					linkParenPossible: !0,
					top: !0,
					inBlockquote: !1
				};
				let t = {
					other: T,
					block: ee.normal,
					inline: Q.normal
				};
				this.options.pedantic ? (t.block = ee.pedantic, t.inline = Q.pedantic) : this.options.gfm && (t.block = ee.gfm, this.options.breaks ? t.inline = Q.breaks : t.inline = Q.gfm), this.tokenizer.rules = t;
			}
			static get rules() {
				return {
					block: ee,
					inline: Q
				};
			}
			static lex(e, t) {
				return new l(t).lex(e);
			}
			static lexInline(e, t) {
				return new l(t).inlineTokens(e);
			}
			lex(e) {
				e = e.replace(T.carriageReturn, `
`), this.blockTokens(e, this.tokens);
				for (let t = 0; t < this.inlineQueue.length; t++) {
					let n = this.inlineQueue[t];
					this.state.inRawBlock = !1, this.inlineTokens(n.src, n.tokens);
				}
				return this.inlineQueue = [], this.tokens;
			}
			blockTokens(e, t = [], n = !1) {
				this.tokenizer.lexer = this;
				let r = this.state.lastToken;
				this.options.pedantic && (e = e.replace(T.tabCharGlobal, "    ").replace(T.spaceLine, ""));
				let s = 1 / 0, o, i = this.options.gfm && !this.options.pedantic && this.tokenizer.paragraph === $.prototype.paragraph;
				for (; e;) {
					if (e.length < s) s = e.length;
					else {
						this.infiniteLoopError(e.charCodeAt(0));
						break;
					}
					this.state.lastToken = t.at(-1);
					let a;
					if (this.options.extensions?.block?.some((u) => (a = u.call({ lexer: this }, e, t)) ? (e = e.substring(a.raw.length), t.push(a), !0) : !1)) continue;
					if (a = this.tokenizer.space(e)) {
						e = e.substring(a.raw.length);
						let u = t.at(-1);
						a.raw.length === 1 && u !== void 0 ? u.raw += `
` : t.push(a);
						continue;
					}
					if (a = this.tokenizer.code(e)) {
						e = e.substring(a.raw.length);
						let u = t.at(-1);
						u?.type === "paragraph" || u?.type === "text" ? (u.raw += (u.raw.endsWith(`
`) ? "" : `
`) + a.raw, u.text += `
` + a.text, this.inlineQueue.at(-1).src = u.text) : t.push(a);
						continue;
					}
					if (a = this.tokenizer.fences(e)) {
						e = e.substring(a.raw.length), t.push(a);
						continue;
					}
					if (a = this.tokenizer.heading(e)) {
						e = e.substring(a.raw.length), t.push(a);
						continue;
					}
					if (a = this.tokenizer.hr(e)) {
						e = e.substring(a.raw.length), t.push(a);
						continue;
					}
					if (a = this.tokenizer.blockquote(e)) {
						e = e.substring(a.raw.length), t.push(a);
						continue;
					}
					if (a = this.tokenizer.list(e)) {
						e = e.substring(a.raw.length), t.push(a);
						continue;
					}
					if (a = this.tokenizer.html(e)) {
						e = e.substring(a.raw.length), t.push(a);
						continue;
					}
					if (a = this.tokenizer.def(e)) {
						e = e.substring(a.raw.length);
						let u = t.at(-1);
						u?.type === "paragraph" || u?.type === "text" ? (u.raw += (u.raw.endsWith(`
`) ? "" : `
`) + a.raw, u.text += `
` + a.raw, this.inlineQueue.at(-1).src = u.text) : (this.tokens.links[a.tag] || (this.tokens.links[a.tag] = {
							href: a.href,
							title: a.title
						}), t.push(a));
						continue;
					}
					if (a = this.tokenizer.table(e)) {
						e = e.substring(a.raw.length), t.push(a);
						continue;
					}
					if (a = this.tokenizer.lheading(e)) {
						e = e.substring(a.raw.length), t.push(a);
						continue;
					}
					let c = e;
					if (this.options.extensions?.startBlock) {
						let u = 1 / 0, g = e.slice(1), h;
						this.options.extensions.startBlock.forEach((p) => {
							h = p.call({ lexer: this }, g), typeof h == "number" && h >= 0 && (u = Math.min(u, h));
						}), u < 1 / 0 && u >= 0 && (c = e.substring(0, u + 1));
					}
					if (this.state.top && (a = this.tokenizer.paragraph(c))) {
						let u = t.at(-1);
						(n || u === o && i) && u?.type === "paragraph" ? (u.raw += (u.raw.endsWith(`
`) ? "" : `
`) + a.raw, u.text += `
` + a.text, this.inlineQueue.pop(), this.inlineQueue.at(-1).src = u.text, o = u) : (t.push(a), o = a), n = c.length !== e.length, e = e.substring(a.raw.length);
						continue;
					}
					if (a = this.tokenizer.text(e)) {
						e = e.substring(a.raw.length);
						let u = t.at(-1);
						u?.type === "text" ? (u.raw += (u.raw.endsWith(`
`) ? "" : `
`) + a.raw, u.text += `
` + a.text, this.inlineQueue.pop(), this.inlineQueue.at(-1).src = u.text) : t.push(a);
						continue;
					}
					if (e) {
						this.infiniteLoopError(e.charCodeAt(0));
						break;
					}
				}
				return this.state.top = !0, this.state.lastToken = r, t;
			}
			inline(e, t = []) {
				return this.inlineQueue.push({
					src: e,
					tokens: t
				}), t;
			}
			linkInText(e) {
				if (!e.includes("[")) return !1;
				let t = this.tokenizer.rules.inline.link;
				for (let n of e.matchAll(this.tokenizer.rules.inline.blockSkip)) if (t.test(n[0]) && e.charAt(n.index - 1) !== "!") return !0;
				for (let n of e.matchAll(this.tokenizer.rules.inline.reflinkSearch)) {
					let r = n[0], s = r.lastIndexOf("[");
					if (!(r.charAt(0) === "!" || !Object.hasOwn(this.tokens.links, U(r.slice(s + 1, -1)))) && !(s > 1 && this.linkInText(r.slice(1, s - 1)))) return !0;
				}
				return !1;
			}
			inlineTokens(e, t = []) {
				this.tokenizer.lexer = this;
				let n = this.state.linkParenPossible;
				this.state.linkParenPossible = e.includes(")");
				try {
					return this.#t(e, t);
				} finally {
					this.state.linkParenPossible = n;
				}
			}
			#t(e, t) {
				let n = e.includes("*") || e.includes("_") || e.includes("~"), r = n || this.options.hooks?.emStrongMask || this.tokenizer.emStrong !== $.prototype.emStrong || this.tokenizer.del !== $.prototype.del ? this.#r(e) : e;
				if (!n) return this.#e(e, r, t);
				Ze(this.tokenizer, r);
				try {
					return this.#e(e, r, t);
				} finally {
					je(this.tokenizer);
				}
			}
			#e(e, t, n) {
				let r = !1, s = "", o = 1 / 0;
				for (; e;) {
					if (e.length < o) o = e.length;
					else {
						this.infiniteLoopError(e.charCodeAt(0));
						break;
					}
					r || (s = ""), r = !1;
					let i;
					if (this.options.extensions?.inline?.some((u) => (i = u.call({ lexer: this }, e, n)) ? (e = e.substring(i.raw.length), n.push(i), !0) : !1)) continue;
					if (i = this.tokenizer.escape(e)) {
						e = e.substring(i.raw.length), n.push(i);
						continue;
					}
					if (i = this.tokenizer.tag(e)) {
						e = e.substring(i.raw.length), n.push(i);
						continue;
					}
					if (i = this.tokenizer.link(e)) {
						e = e.substring(i.raw.length), n.push(i);
						continue;
					}
					if (i = this.tokenizer.reflink(e, this.tokens.links)) {
						e = e.substring(i.raw.length);
						let u = n.at(-1);
						i.type === "text" && u?.type === "text" ? (u.raw += i.raw, u.text += i.text) : n.push(i);
						continue;
					}
					let a = e[0];
					if (a === "*" || a === "_") {
						let u = t.length - e.length;
						if (le(this.tokenizer, t, a) <= u) {
							let h = 1;
							for (; h < e.length && e.charCodeAt(h) === a.charCodeAt(0);) h++;
							let p = e.substring(0, h), x = n.at(-1);
							x?.type === "text" && !x.escaped ? (x.raw += p, x.text += p) : n.push({
								type: "text",
								raw: p,
								text: p,
								escaped: !1
							}), e = e.substring(h), s = a, r = !0;
							continue;
						}
					} else if (a === "~") {
						let u = t.length - e.length;
						if (ue(this.tokenizer, t) <= u) {
							let h = 1;
							for (; h < e.length && e.charCodeAt(h) === 126;) h++;
							let p = e.substring(0, h), x = n.at(-1);
							x?.type === "text" && !x.escaped ? (x.raw += p, x.text += p) : n.push({
								type: "text",
								raw: p,
								text: p,
								escaped: !1
							}), e = e.substring(h), s = a, r = !0;
							continue;
						}
					}
					if (i = this.tokenizer.emStrong(e, t, s)) {
						e = e.substring(i.raw.length), n.push(i);
						continue;
					}
					if (i = this.tokenizer.codespan(e)) {
						e = e.substring(i.raw.length), n.push(i);
						continue;
					}
					if (i = this.tokenizer.br(e)) {
						e = e.substring(i.raw.length), n.push(i);
						continue;
					}
					if (i = this.tokenizer.del(e, t, s)) {
						e = e.substring(i.raw.length), n.push(i);
						continue;
					}
					if (i = this.tokenizer.autolink(e)) {
						e = e.substring(i.raw.length), n.push(i);
						continue;
					}
					if (!this.state.inLink && (i = this.tokenizer.url(e))) {
						e = e.substring(i.raw.length), n.push(i);
						continue;
					}
					let c = e;
					if (this.options.extensions?.startInline) {
						let u = 1 / 0, g = e.slice(1), h;
						this.options.extensions.startInline.forEach((p) => {
							h = p.call({ lexer: this }, g), typeof h == "number" && h >= 0 && (u = Math.min(u, h));
						}), u < 1 / 0 && u >= 0 && (c = e.substring(0, u + 1));
					}
					if (i = this.tokenizer.inlineText(c)) {
						e = e.substring(i.raw.length), i.raw.slice(-1) !== "_" && (s = i.raw.slice(-1)), r = !0;
						let u = n.at(-1);
						u?.type === "text" ? (u.raw += i.raw, u.text += i.text) : n.push(i);
						continue;
					}
					if (e) {
						this.infiniteLoopError(e.charCodeAt(0));
						break;
					}
				}
				return n;
			}
			#n(e) {
				let { blockSkip: t, tag: n, autolink: r } = this.tokenizer.rules.inline, s = "", o = 0, i;
				for (t.lastIndex = 0; i = t.exec(e);) {
					let a = i.index + (i[2] ? i[2].length : 0), c = i.index + i[0].length;
					if (e.charAt(a) === "<") {
						let u = e.slice(a), g = n.exec(u) || r.exec(u);
						if (!g) {
							t.lastIndex = a + 1;
							continue;
						}
						c = a + g[0].length, t.lastIndex = c;
					}
					s += e.slice(o, a) + "[" + "a".repeat(c - a - 2) + "]", o = c;
				}
				return s + e.slice(o);
			}
			#r(e) {
				let t = e;
				if (this.tokens.links && e.includes("[")) {
					let n = this.tokenizer.rules.inline.reflinkSearch, r = (s) => {
						let o = s.lastIndexOf("[");
						if (!Object.hasOwn(this.tokens.links, U(s.slice(o + 1, -1)))) return s;
						if (o > 1 && s.charAt(0) !== "!") {
							let i = s.slice(1, o - 1);
							if (this.linkInText(i)) return "[" + i.replace(n, r) + "][" + "a".repeat(s.length - o - 2) + "]";
						}
						return "[" + "a".repeat(s.length - 2) + "]";
					};
					t = t.replace(n, r);
				}
				return t = t.replace(this.tokenizer.rules.inline.anyPunctuationOutsideCode, (n, r, s) => s ? "+".repeat(n.length) : r ? r + n.slice(r.length, -r.length).replace(/`/g, "+") + r : n), t = this.#n(t), t = this.options.hooks?.emStrongMask?.call({ lexer: this }, t) ?? t, t;
			}
			infiniteLoopError(e) {
				let t = "Infinite loop on byte: " + e;
				if (this.options.silent) console.error(t);
				else throw new Error(t);
			}
		};
		function Qe(l) {
			return l.map((e) => e.type === "codespan" || e.type === "escape" ? {
				...e,
				text: y(e.text, !0)
			} : "tokens" in e && e.tokens ? {
				...e,
				tokens: Qe(e.tokens)
			} : e);
		}
		var E = class {
			options;
			parser;
			constructor(e) {
				this.options = e || _;
			}
			space(e) {
				return "";
			}
			code({ text: e, lang: t, escaped: n }) {
				let r = (t || "").match(T.notSpaceStart)?.[0], s = e ? e.replace(T.endingNewline, "") + `
` : "";
				return r ? "<pre><code class=\"language-" + y(r) + "\">" + (n ? s : y(s, !0)) + `</code></pre>
` : "<pre><code>" + (n ? s : y(s, !0)) + `</code></pre>
`;
			}
			blockquote({ tokens: e }) {
				return `<blockquote>
${this.parser.parse(e)}</blockquote>
`;
			}
			html({ text: e }) {
				return e;
			}
			def(e) {
				return "";
			}
			heading({ tokens: e, depth: t }) {
				return `<h${t}>${this.parser.parseInline(e)}</h${t}>
`;
			}
			hr(e) {
				return `<hr>
`;
			}
			list(e) {
				let t = e.ordered, n = e.start, r = "";
				for (let i = 0; i < e.items.length; i++) {
					let a = e.items[i];
					r += this.listitem(a);
				}
				let s = t ? "ol" : "ul", o = t && n !== 1 ? " start=\"" + n + "\"" : "";
				return "<" + s + o + `>
` + r + "</" + s + `>
`;
			}
			listitem(e) {
				return `<li>${this.parser.parse(e.tokens)}</li>
`;
			}
			checkbox({ checked: e }) {
				return "<input " + (e ? "checked=\"\" " : "") + "disabled=\"\" type=\"checkbox\"> ";
			}
			paragraph({ tokens: e }) {
				return `<p>${this.parser.parseInline(e)}</p>
`;
			}
			table(e) {
				let t = "", n = "";
				for (let s = 0; s < e.header.length; s++) n += this.tablecell(e.header[s]);
				t += this.tablerow({ text: n });
				let r = "";
				for (let s = 0; s < e.rows.length; s++) {
					let o = e.rows[s];
					n = "";
					for (let i = 0; i < o.length; i++) n += this.tablecell(o[i]);
					r += this.tablerow({ text: n });
				}
				return r && (r = `<tbody>${r}</tbody>`), `<table>
<thead>
` + t + `</thead>
` + r + `</table>
`;
			}
			tablerow({ text: e }) {
				return `<tr>
${e}</tr>
`;
			}
			tablecell(e) {
				let t = this.parser.parseInline(e.tokens), n = e.header ? "th" : "td";
				return (e.align ? `<${n} align="${e.align}">` : `<${n}>`) + t + `</${n}>
`;
			}
			strong({ tokens: e }) {
				return `<strong>${this.parser.parseInline(e)}</strong>`;
			}
			em({ tokens: e }) {
				return `<em>${this.parser.parseInline(e)}</em>`;
			}
			codespan({ text: e }) {
				return `<code>${y(e, !0)}</code>`;
			}
			br(e) {
				return "<br>";
			}
			del({ tokens: e }) {
				return `<del>${this.parser.parseInline(e)}</del>`;
			}
			link({ href: e, title: t, text: n, tokens: r, autolink: s }) {
				let o = s ? y(n, !0) : this.parser.parseInline(r), i = Re(e);
				if (i === null) return o;
				e = y(i, s);
				let a = "<a href=\"" + e + "\"";
				return t && (a += " title=\"" + y(t) + "\""), a += ">" + o + "</a>", a;
			}
			image({ href: e, title: t, text: n, tokens: r }) {
				r && (n = this.parser.parseInline(Qe(r), this.parser.textRenderer));
				let s = Re(e);
				if (s === null) return y(n);
				e = s;
				let o = `<img src="${y(e)}" alt="${y(n)}"`;
				return t && (o += ` title="${y(t)}"`), o += ">", o;
			}
			text(e) {
				return "tokens" in e && e.tokens ? this.parser.parseInline(e.tokens) : "escaped" in e && e.escaped ? e.text : y(e.text);
			}
		};
		var M = class {
			parser;
			strong({ text: e, tokens: t }) {
				return t ? this.parser.parseInline(t, this) : e;
			}
			em({ text: e, tokens: t }) {
				return t ? this.parser.parseInline(t, this) : e;
			}
			codespan({ text: e }) {
				return e;
			}
			del({ text: e, tokens: t }) {
				return t ? this.parser.parseInline(t, this) : e;
			}
			html({ text: e }) {
				return e;
			}
			text({ text: e }) {
				return e;
			}
			link({ text: e, tokens: t }) {
				return t ? this.parser.parseInline(t, this) : e;
			}
			image({ text: e, tokens: t }) {
				return t ? this.parser.parseInline(t, this) : e;
			}
			br() {
				return `
`;
			}
			checkbox({ raw: e }) {
				return e;
			}
		};
		var P = class l {
			options;
			renderer;
			textRenderer;
			constructor(e) {
				this.options = e || _, this.options.renderer = this.options.renderer || new E(), this.renderer = this.options.renderer, this.renderer.options = this.options, this.renderer.parser = this, this.textRenderer = new M(), this.textRenderer.parser = this;
			}
			static parse(e, t) {
				return new l(t).parse(e);
			}
			static parseInline(e, t) {
				return new l(t).parseInline(e);
			}
			parse(e) {
				this.renderer.parser = this;
				let t = "";
				for (let n = 0; n < e.length; n++) {
					let r = e[n], s = this.options.extensions?.renderers;
					if (s && Object.hasOwn(s, r.type) && s[r.type]) {
						let i = r, a = s[i.type].call({ parser: this }, i);
						if (a !== !1 || ![
							"space",
							"hr",
							"heading",
							"code",
							"table",
							"blockquote",
							"list",
							"checkbox",
							"html",
							"def",
							"paragraph",
							"text"
						].includes(i.type)) {
							t += a === !1 ? "" : a ?? "";
							continue;
						}
					}
					let o = r;
					switch (o.type) {
						case "space":
							t += this.renderer.space(o);
							break;
						case "hr":
							t += this.renderer.hr(o);
							break;
						case "heading":
							t += this.renderer.heading(o);
							break;
						case "code":
							t += this.renderer.code(o);
							break;
						case "table":
							t += this.renderer.table(o);
							break;
						case "blockquote":
							t += this.renderer.blockquote(o);
							break;
						case "list":
							t += this.renderer.list(o);
							break;
						case "checkbox":
							t += this.renderer.checkbox(o);
							break;
						case "html":
							t += this.renderer.html(o);
							break;
						case "def":
							t += this.renderer.def(o);
							break;
						case "paragraph":
							t += this.renderer.paragraph(o);
							break;
						case "text":
							t += this.renderer.text(o);
							break;
						default: {
							let i = "Token with \"" + o.type + "\" type was not found.";
							if (this.options.silent) return console.error(i), "";
							throw new Error(i);
						}
					}
				}
				return t;
			}
			parseInline(e, t = this.renderer) {
				this.renderer.parser = this;
				let n = "";
				for (let r = 0; r < e.length; r++) {
					let s = e[r], o = this.options.extensions?.renderers;
					if (o && Object.hasOwn(o, s.type) && o[s.type]) {
						let a = o[s.type].call({ parser: this }, s);
						if (a !== !1 || ![
							"escape",
							"html",
							"link",
							"image",
							"checkbox",
							"strong",
							"em",
							"codespan",
							"br",
							"del",
							"text"
						].includes(s.type)) {
							n += a === !1 ? "" : a ?? "";
							continue;
						}
					}
					let i = s;
					switch (i.type) {
						case "escape":
							n += t.text(i);
							break;
						case "html":
							n += t.html(i);
							break;
						case "link":
							n += t.link(i);
							break;
						case "image":
							n += t.image(i);
							break;
						case "checkbox":
							n += t.checkbox(i);
							break;
						case "strong":
							n += t.strong(i);
							break;
						case "em":
							n += t.em(i);
							break;
						case "codespan":
							n += t.codespan(i);
							break;
						case "br":
							n += t.br(i);
							break;
						case "del":
							n += t.del(i);
							break;
						case "text":
							n += t.text(i);
							break;
						default: {
							let a = "Token with \"" + i.type + "\" type was not found.";
							if (this.options.silent) return console.error(a), "";
							throw new Error(a);
						}
					}
				}
				return n;
			}
		};
		var z = class {
			options;
			block;
			constructor(e) {
				this.options = e || _;
			}
			static passThroughHooks = /* @__PURE__ */ new Set([
				"preprocess",
				"postprocess",
				"processAllTokens",
				"emStrongMask"
			]);
			static passThroughHooksRespectAsync = /* @__PURE__ */ new Set([
				"preprocess",
				"postprocess",
				"processAllTokens"
			]);
			preprocess(e) {
				return e;
			}
			postprocess(e) {
				return e;
			}
			processAllTokens(e) {
				return e;
			}
			emStrongMask(e) {
				return e;
			}
			provideLexer(e = this.block) {
				return e ? w.lex : w.lexInline;
			}
			provideParser(e = this.block) {
				return e ? P.parse : P.parseInline;
			}
		};
		function D(l, e) {
			if (Array.isArray(e)) for (let t = 0; t < e.length; t++) l.push(e[t]);
			else l.push(e);
		}
		var ne = class {
			defaults = G();
			options = this.setOptions;
			parse = this.parseMarkdown(!0);
			parseInline = this.parseMarkdown(!1);
			Parser = P;
			Renderer = E;
			TextRenderer = M;
			Lexer = w;
			Tokenizer = $;
			Hooks = z;
			constructor(...e) {
				this.use(...e);
			}
			walkTokens(e, t) {
				let n = [];
				for (let r of e) switch (D(n, t.call(this, r)), r.type) {
					case "table": {
						let s = r;
						for (let o of s.header) D(n, this.walkTokens(o.tokens, t));
						for (let o of s.rows) for (let i of o) D(n, this.walkTokens(i.tokens, t));
						break;
					}
					case "list": {
						let s = r;
						D(n, this.walkTokens(s.items, t));
						break;
					}
					default: {
						let s = r;
						this.defaults.extensions?.childTokens?.[s.type] ? this.defaults.extensions.childTokens[s.type].forEach((o) => {
							if (s[o]) {
								let i = s[o].flat(1 / 0);
								D(n, this.walkTokens(i, t));
							}
						}) : s.tokens && D(n, this.walkTokens(s.tokens, t));
					}
				}
				return n;
			}
			use(...e) {
				let t = this.defaults.extensions || {
					renderers: Object.create(null),
					childTokens: Object.create(null)
				};
				return e.forEach((n) => {
					let r = { ...n };
					if (r.async = this.defaults.async || r.async || !1, n.extensions && (n.extensions.forEach((s) => {
						if (!s.name) throw new Error("extension name required");
						if ("renderer" in s) {
							let o = t.renderers[s.name];
							o ? t.renderers[s.name] = function(...i) {
								let a = s.renderer.apply(this, i);
								return a === !1 && (a = o.apply(this, i)), a;
							} : t.renderers[s.name] = s.renderer;
						}
						if ("tokenizer" in s) {
							if (!s.level || s.level !== "block" && s.level !== "inline") throw new Error("extension level must be 'block' or 'inline'");
							let o = t[s.level];
							o ? o.unshift(s.tokenizer) : t[s.level] = [s.tokenizer], s.start && (s.level === "block" ? t.startBlock ? t.startBlock.push(s.start) : t.startBlock = [s.start] : s.level === "inline" && (t.startInline ? t.startInline.push(s.start) : t.startInline = [s.start]));
						}
						"childTokens" in s && s.childTokens && (t.childTokens[s.name] = s.childTokens);
					}), r.extensions = t), n.renderer) {
						let s = this.defaults.renderer || new E(this.defaults);
						for (let o in n.renderer) {
							if (!(o in s)) throw new Error(`renderer '${o}' does not exist`);
							if (["options", "parser"].includes(o)) continue;
							let i = o, a = n.renderer[i], c = s[i];
							s[i] = (...u) => {
								let g = a.apply(s, u);
								return g === !1 && (g = c.apply(s, u)), g === !1 ? "" : g ?? "";
							};
						}
						r.renderer = s;
					}
					if (n.tokenizer) {
						let s = this.defaults.tokenizer || new $(this.defaults);
						for (let o in n.tokenizer) {
							if (!(o in s)) throw new Error(`tokenizer '${o}' does not exist`);
							if ([
								"options",
								"rules",
								"lexer"
							].includes(o)) continue;
							let i = o, a = n.tokenizer[i], c = s[i];
							s[i] = (...u) => {
								let g = a.apply(s, u);
								return g === !1 && (g = c.apply(s, u)), g;
							};
						}
						r.tokenizer = s;
					}
					if (n.hooks) {
						let s = this.defaults.hooks || new z();
						for (let o in n.hooks) {
							if (!(o in s)) throw new Error(`hook '${o}' does not exist`);
							if (["options", "block"].includes(o)) continue;
							let i = o, a = n.hooks[i], c = s[i];
							z.passThroughHooks.has(o) ? s[i] = (u) => {
								if (s.options.async && z.passThroughHooksRespectAsync.has(o)) return (async () => {
									let h = await a.call(s, u);
									return c.call(s, h);
								})();
								let g = a.call(s, u);
								return c.call(s, g);
							} : s[i] = (...u) => {
								if (s.options.async) return (async () => {
									let h = await a.apply(s, u);
									return h === !1 && (h = await c.apply(s, u)), h;
								})();
								let g = a.apply(s, u);
								return g === !1 && (g = c.apply(s, u)), g;
							};
						}
						r.hooks = s;
					}
					if (n.walkTokens) {
						let s = this.defaults.walkTokens, o = n.walkTokens;
						r.walkTokens = function(i) {
							let a = [];
							return D(a, o.call(this, i)), s && D(a, s.call(this, i)), a;
						};
					}
					this.defaults = {
						...this.defaults,
						...r
					};
				}), this;
			}
			setOptions(e) {
				return this.defaults = {
					...this.defaults,
					...e
				}, this;
			}
			lexer(e, t) {
				return w.lex(e, t ?? this.defaults);
			}
			parser(e, t) {
				return P.parse(e, t ?? this.defaults);
			}
			parseMarkdown(e) {
				return (n, r) => {
					let s = { ...r }, o = {
						...this.defaults,
						...s
					}, i = this.onError(!!o.silent, !!o.async);
					if (this.defaults.async === !0 && s.async === !1) return i(/* @__PURE__ */ new Error("marked(): The async option was set to true by an extension. Remove async: false from the parse options object to return a Promise."));
					if (typeof n > "u" || n === null) return i(/* @__PURE__ */ new Error("marked(): input parameter is undefined or null"));
					if (typeof n != "string") return i(/* @__PURE__ */ new Error("marked(): input parameter is of type " + Object.prototype.toString.call(n) + ", string expected"));
					if (o.hooks && (o.hooks.options = o, o.hooks.block = e), o.async) return (async () => {
						let a = o.hooks ? await o.hooks.preprocess(n) : n, u = await (o.hooks ? await o.hooks.provideLexer(e) : e ? w.lex : w.lexInline)(a, o), g = o.hooks ? await o.hooks.processAllTokens(u) : u;
						o.walkTokens && await Promise.all(this.walkTokens(g, o.walkTokens));
						let p = await (o.hooks ? await o.hooks.provideParser(e) : e ? P.parse : P.parseInline)(g, o);
						return o.hooks ? await o.hooks.postprocess(p) : p;
					})().catch(i);
					try {
						o.hooks && (n = o.hooks.preprocess(n));
						let c = (o.hooks ? o.hooks.provideLexer(e) : e ? w.lex : w.lexInline)(n, o);
						o.hooks && (c = o.hooks.processAllTokens(c)), o.walkTokens && this.walkTokens(c, o.walkTokens);
						let g = (o.hooks ? o.hooks.provideParser(e) : e ? P.parse : P.parseInline)(c, o);
						return o.hooks && (g = o.hooks.postprocess(g)), g;
					} catch (a) {
						return i(a);
					}
				};
			}
			onError(e, t) {
				return (n) => {
					if (n.message += `
Please report this to https://github.com/markedjs/marked.`, e) {
						let r = "<p>An error occurred:</p><pre>" + y(n.message + "", !0) + "</pre>";
						return t ? Promise.resolve(r) : r;
					}
					if (t) return Promise.reject(n);
					throw n;
				};
			}
		};
		var Z = new ne();
		function b(l, e) {
			return Z.parse(l, e);
		}
		b.options = b.setOptions = function(l) {
			return Z.setOptions(l), b.defaults = Z.defaults, pe(b.defaults), b;
		};
		b.getDefaults = G;
		b.defaults = _;
		function Yt(...l) {
			return Z.use(...l), b.defaults = Z.defaults, pe(b.defaults), b;
		}
		b.use = Yt;
		b.walkTokens = function(l, e) {
			return Z.walkTokens(l, e);
		};
		b.parseInline = Z.parseInline;
		b.Parser = P;
		b.parser = P.parse;
		b.Renderer = E;
		b.TextRenderer = M;
		b.Lexer = w;
		b.lexer = w.lex;
		b.Tokenizer = $;
		b.Hooks = z;
		b.parse = b;
		b.options;
		b.setOptions;
		b.walkTokens;
		b.parseInline;
		P.parse;
		w.lex;
		// src/client/editor/markdown.ts
		function isMarkdownPath(path) {
			return /\.(?:md|markdown|mdx)$/i.test(path);
		}
		const OPEN = /^---[ \t]*\r?\n/;
		const CLOSE = /^(?:---|\.\.\.)[ \t]*$/;
		const ENTRY = /^([^\s:#-][^:]*?):(?:[ \t]+(.*))?$/;
		const LIST_ITEM = /^[ \t]+-[ \t]*(.*)$/;
		function unquote$1(value) {
			const trimmed = value.trim();
			return trimmed.length >= 2 && (trimmed[0] === "\"" || trimmed[0] === "'") && trimmed.endsWith(trimmed[0]) ? trimmed.slice(1, -1) : trimmed;
		}
		function parseEntries(lines) {
			const entries = [];
			for (const line of lines) {
				if (line.trim() === "" || line.trimStart().startsWith("#")) continue;
				const item = LIST_ITEM.exec(line);
				const last = entries.at(-1);
				if (item !== null && last !== void 0) {
					last[1] = last[1] === "" ? unquote$1(item[1] ?? "") : `${last[1]}, ${unquote$1(item[1] ?? "")}`;
					continue;
				}
				const entry = ENTRY.exec(line);
				if (entry === null) return void 0;
				entries.push([entry[1]?.trim() ?? "", unquote$1(entry[2] ?? "")]);
			}
			return entries;
		}
		/** 只认文件最开头的 `---` 与其后第一条 `---` / `...`；没闭合就整篇当正文。 */
		function splitFrontmatter(text) {
			const source = text.startsWith("﻿") ? text.slice(1) : text;
			const open = OPEN.exec(source);
			if (open === null) return {
				frontmatter: void 0,
				body: text
			};
			const lines = [];
			let offset = open[0].length;
			while (offset <= source.length) {
				const newline = source.indexOf("\n", offset);
				const end = newline < 0 ? source.length : newline + 1;
				const line = source.slice(offset, end).replace(/\r?\n$/, "");
				if (CLOSE.test(line)) return {
					frontmatter: {
						raw: lines.join("\n"),
						entries: parseEntries(lines)
					},
					body: source.slice(end)
				};
				if (newline < 0) break;
				lines.push(line);
				offset = end;
			}
			return {
				frontmatter: void 0,
				body: text
			};
		}
		function classifyImage(src) {
			const value = src.trim();
			if (value === "" || value.startsWith("//")) return { kind: "blocked" };
			if (/^https?:\/\//i.test(value) || /^data:image\//i.test(value)) return {
				kind: "direct",
				url: value
			};
			if (!/^[a-z]:[\\/]/i.test(value) && /^[a-z][a-z0-9+.-]*:/i.test(value)) return { kind: "blocked" };
			const path = value.replace(/[?#].*$/, "");
			try {
				return {
					kind: "local",
					path: decodeURIComponent(path)
				};
			} catch {
				return {
					kind: "local",
					path
				};
			}
		}
		const MIME = {
			png: "image/png",
			jpg: "image/jpeg",
			jpeg: "image/jpeg",
			gif: "image/gif",
			webp: "image/webp",
			svg: "image/svg+xml",
			bmp: "image/bmp",
			ico: "image/x-icon",
			avif: "image/avif"
		};
		function imageMime(path) {
			const extension = /\.([a-z0-9]+)$/i.exec(path)?.[1]?.toLowerCase();
			return extension === void 0 ? "" : MIME[extension] ?? "";
		}
		function escapeHtml(text) {
			return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll("\"", "&quot;").replaceAll("'", "&#39;");
		}
		function titleAttr(title) {
			return title === null || title === void 0 || title === "" ? "" : ` title="${escapeHtml(title)}"`;
		}
		const CLICKABLE_LINK = /^(?:https?:\/\/|mailto:)/i;
		const CODE_LANG_ALIAS = {
			ps: "powershell",
			ps1: "powershell",
			pwsh: "powershell",
			sh: "shell",
			bash: "shell",
			zsh: "shell",
			js: "javascript",
			mjs: "javascript",
			cjs: "javascript",
			jsx: "javascript",
			ts: "typescript",
			mts: "typescript",
			cts: "typescript",
			tsx: "typescript",
			py: "python",
			rb: "ruby",
			rs: "rust",
			yml: "yaml",
			golang: "go",
			"c++": "cpp",
			cc: "cpp",
			cxx: "cpp",
			hpp: "cpp",
			"c#": "csharp",
			cs: "csharp",
			md: "markdown",
			htm: "html",
			postgres: "pgsql",
			postgresql: "pgsql",
			pg: "pgsql",
			docker: "dockerfile"
		};
		/** 提取围栏首词并映射常见别名为 Monaco 语言 ID；空白返回 `undefined`。 */
		function normalizeCodeLang(lang) {
			const token = lang?.trim().split(/\s+/)[0]?.toLowerCase();
			if (token === void 0 || token === "") return void 0;
			return CODE_LANG_ALIAS[token] ?? token;
		}
		/** Monaco `colorize` 用 `\u00a0` / `&nbsp;` 占位且末尾多一个 `<br/>`；还原普通空格好让 `pre-wrap` 按词折行。 */
		function formatColorizedHtml(html) {
			return html.replaceAll("\xA0", " ").replaceAll("&nbsp;", " ").replace(/<br\s*\/?>\s*$/i, "");
		}
		const renderer = new ne({
			gfm: true,
			breaks: true,
			async: false,
			renderer: {
				code({ text, lang }) {
					const normalized = normalizeCodeLang(lang);
					return `<pre class="cui-md-pre"><code class="cui-md-code"${normalized === void 0 ? "" : ` data-lang="${escapeHtml(normalized)}"`}>${escapeHtml(text)}</code></pre>\n`;
				},
				html({ text, block }) {
					const visible = text.replace(/<!--[\s\S]*?(?:-->|$)/g, "");
					if (visible.trim() === "") return "";
					return block ? `<pre class="cui-md-html">${escapeHtml(visible.trimEnd())}</pre>\n` : escapeHtml(visible);
				},
				link({ href, title, tokens }) {
					const inner = this.parser.parseInline(tokens);
					if (!CLICKABLE_LINK.test(href)) return `<span class="cui-md-link-inert" title="${escapeHtml(href)}">${inner}</span>`;
					return `<a class="cui-md-link" href="${escapeHtml(href)}"${titleAttr(title)}>${inner}</a>`;
				},
				image({ href, title, text }) {
					const source = classifyImage(href);
					if (source.kind === "blocked") return `<span class="cui-md-img-blocked">${escapeHtml(text)}</span>`;
					return `<img class="cui-md-img" ${source.kind === "direct" ? `src="${escapeHtml(source.url)}"` : `data-cui-local="${escapeHtml(source.path)}"`} alt="${escapeHtml(text)}"${titleAttr(title)}>`;
				}
			}
		});
		/** 正文（已去掉 frontmatter）转 HTML；本地图片只留 `data-cui-local`，由预览读盘后填 `src`。 */
		function renderMarkdown(body) {
			return renderer.parse(body);
		}
		function isPreviewShortcut(event) {
			return (event.ctrlKey || event.metaKey) && event.shiftKey && !event.altKey && (event.code === "KeyV" || event.key.toLowerCase() === "v");
		}
		// src/client/editor/MediaPane.tsx
		function MediaPane({ sessionId, path, t }) {
			const [failed, setFailed] = (0, react.useState)(false);
			const loadedSrcRef = (0, react.useRef)(void 0);
			(0, react.useEffect)(() => {
				setFailed(false);
			}, [sessionId, path]);
			const kind = mediaKind(path);
			const src = mediaFileUrl(sessionId, path);
			if (kind === void 0) return null;
			const remember = (event) => {
				const el = event.currentTarget;
				if (loadedSrcRef.current !== src || el.readyState < 1) return;
				saveMediaPlayback(path, {
					currentTime: el.currentTime,
					paused: el.paused,
					playbackRate: el.playbackRate
				});
			};
			const restore = (event) => {
				setFailed(false);
				const saved = readMediaPlayback(path);
				const el = event.currentTarget;
				if (saved !== void 0) {
					if (Number.isFinite(saved.playbackRate) && saved.playbackRate > 0) el.playbackRate = saved.playbackRate;
					if (Number.isFinite(saved.currentTime) && saved.currentTime > 0) el.currentTime = saved.currentTime;
					if (!saved.paused) el.play().catch(() => {});
				}
				loadedSrcRef.current = src;
			};
			const mediaProps = {
				controls: true,
				preload: "metadata",
				src,
				style: failed ? { display: "none" } : void 0,
				onLoadedMetadata: restore,
				onTimeUpdate: remember,
				onPlay: remember,
				onPause: remember,
				onRateChange: remember,
				onError: () => {
					setFailed(true);
				}
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "cui-media-pane",
				children: [failed ? t("editor.mediaFailed") : null, kind === "audio" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("audio", { ...mediaProps }) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("video", { ...mediaProps })]
			});
		}
		// src/client/editor/MarkdownPreview.tsx
		function FrontmatterBlock(props) {
			const { entries, raw } = props.frontmatter;
			if (entries === void 0) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("pre", {
				className: "cui-md-frontmatter cui-md-fm-raw",
				children: raw
			});
			if (entries.length === 0) return null;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dl", {
				className: "cui-md-frontmatter",
				children: entries.map(([key, value], index) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "cui-md-fm-row",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("dt", {
						className: "cui-md-fm-key",
						children: key
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dd", {
						className: "cui-md-fm-value",
						children: value
					})]
				}, index))
			});
		}
		/** 用编辑器当前正文排版；原文 HTML 已在 `renderMarkdown` 里转义，本地图片读盘后换成 Blob URL。 */
		function MarkdownPreview(props) {
			const { files, sessionId, path, text, t, colorize } = props;
			const rootRef = (0, react.useRef)(null);
			const bodyRef = (0, react.useRef)(null);
			(0, react.useEffect)(() => {
				rootRef.current?.focus({ preventScroll: true });
			}, []);
			const doc = (0, react.useMemo)(() => {
				const { frontmatter, body } = splitFrontmatter(text);
				return {
					frontmatter,
					html: renderMarkdown(body)
				};
			}, [text]);
			(0, react.useEffect)(() => {
				const body = bodyRef.current;
				if (body === null) return void 0;
				const controller = new AbortController();
				const urls = [];
				for (const image of body.querySelectorAll("img[data-cui-local]")) {
					const local = image.dataset.cuiLocal;
					if (local === void 0) continue;
					files.readBytes(sessionId, local, { baseFile: path }, controller.signal).then((result) => {
						if (controller.signal.aborted) return;
						if (!result.ok) {
							image.dataset.failed = "true";
							image.title = t("preview.imageFailed");
							return;
						}
						const url = URL.createObjectURL(new Blob([result.value.data], { type: imageMime(result.value.absolutePath) }));
						urls.push(url);
						image.src = url;
					}, () => {});
				}
				return () => {
					controller.abort();
					for (const url of urls) URL.revokeObjectURL(url);
				};
			}, [doc]);
			(0, react.useEffect)(() => {
				const body = bodyRef.current;
				if (body === null || colorize === void 0) return void 0;
				const controller = new AbortController();
				for (const block of body.querySelectorAll("code[data-lang]")) {
					const lang = block.dataset.lang;
					const source = block.dataset.raw ?? block.textContent ?? "";
					block.dataset.raw = source;
					if (lang === void 0 || source === "") continue;
					colorize(source, lang).then((html) => {
						if (controller.signal.aborted) return;
						block.innerHTML = formatColorizedHtml(html);
					}, () => {});
				}
				return () => {
					controller.abort();
				};
			}, [doc, colorize]);
			const onClick = (event) => {
				const anchor = event.target.closest("a");
				if (anchor === null || event.button > 1) return;
				event.preventDefault();
				if (anchor.classList.contains("cui-md-link")) window.open(anchor.href, "_blank", "noopener,noreferrer");
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "cui-md-preview",
				ref: rootRef,
				tabIndex: 0,
				"aria-label": t("preview.preview"),
				onKeyDown: (event) => {
					if (!isPreviewShortcut(event)) return;
					event.preventDefault();
					event.stopPropagation();
					props.onExit();
				},
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("article", {
					className: "cui-md-doc",
					children: [doc.frontmatter === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(FrontmatterBlock, { frontmatter: doc.frontmatter }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "cui-md-body",
						ref: bodyRef,
						onClick,
						onAuxClick: onClick,
						dangerouslySetInnerHTML: { __html: doc.html }
					})]
				})
			});
		}
		// src/client/editor/WorkbenchEditor.tsx
		/** Monaco 上下文键：当前标签是 Markdown 时 Ctrl+Shift+V 才归预览切换，其它文件保持原样。 */
		const MARKDOWN_CONTEXT = "dshCursorEditUi.markdown";
		const QUOTE_NOTICE_MS = 4e3;
		function MissingFileIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
				className: "cui-editor-empty-icon",
				width: "32",
				height: "32",
				viewBox: "0 0 32 32",
				"aria-hidden": "true",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
					fill: "none",
					stroke: "currentColor",
					strokeWidth: "1.6",
					strokeLinejoin: "round",
					d: "M9 5.5h9.5L23.5 11v15.5H9zM18.5 5.5V11H23.5"
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
					fill: "none",
					stroke: "currentColor",
					strokeWidth: "1.6",
					strokeLinecap: "round",
					d: "M13 16.5l6 6M19 16.5l-6 6"
				})]
			});
		}
		/** 只有一个 Monaco 实例：切标签换 model 并存取视图状态；model 归 `Documents` 管，卸载时不释放。 */
		function createWorkbenchEditor(deps) {
			const { documents, runtime, tabs, t } = deps;
			return function CreatorEditor() {
				const snap = (0, react.useSyncExternalStore)(tabs.subscribe, tabs.getSnapshot, tabs.getSnapshot);
				const active = snap.active;
				const readActive = () => active === void 0 ? void 0 : documents.state(active);
				const state = (0, react.useSyncExternalStore)(documents.subscribe, readActive, readActive);
				const runtimeState = (0, react.useSyncExternalStore)(runtime.subscribe, runtime.getState, runtime.getState);
				const api = runtimeState.status === "ready" ? runtimeState.api : void 0;
				const colorize = (0, react.useMemo)(() => api === void 0 ? void 0 : (code, lang) => api.editor.colorize(code, lang, {}), [api]);
				const appearance = (0, react.useSyncExternalStore)(deps.appearance.subscribe, deps.appearance.getSnapshot, deps.appearance.getSnapshot);
				const revealRevision = (0, react.useSyncExternalStore)(deps.quote.reveal.subscribe, deps.quote.reveal.getSnapshot, deps.quote.reveal.getSnapshot);
				const quoteNotice = (0, react.useSyncExternalStore)(deps.quote.notice.subscribe, deps.quote.notice.getSnapshot, deps.quote.notice.getSnapshot);
				const placeholder = editorPlaceholder(active, snap.blank);
				const activeTab = placeholder === void 0 ? snap.tabs.find((tab) => tab.key === active) : void 0;
				const markdown = activeTab !== void 0 && isMarkdownPath(activeTab.path);
				const media = activeTab !== void 0 && isMediaPath(activeTab.path);
				const previewing = markdown && activeTab.view === "preview";
				const fontFamily = fontFamilyForFile(markdown, appearance);
				const tabsRef = (0, react.useRef)(null);
				const hostRef = (0, react.useRef)(null);
				const editorRef = (0, react.useRef)(null);
				const markdownKeyRef = (0, react.useRef)(null);
				const shownRef = (0, react.useRef)(void 0);
				const activeRef = (0, react.useRef)(active);
				activeRef.current = active;
				const previewingRef = (0, react.useRef)(previewing);
				previewingRef.current = previewing;
				const setView = (view) => {
					if (active === void 0) return;
					if (view === "preview") deps.autosave.flush(active);
					tabs.setView(active, view);
				};
				(0, react.useEffect)(() => {
					if (runtime.getState().status === "idle") runtime.load().catch(() => {});
				}, []);
				(0, react.useEffect)(() => {
					const host = hostRef.current;
					if (api === void 0 || host === null || editorRef.current !== null) return void 0;
					const editor = api.editor.create(host, {
						model: null,
						theme: deps.applyTheme(api),
						...deps.appearance.getSnapshot(),
						fontFamily: fontFamilyForFile(markdown, deps.appearance.getSnapshot()),
						automaticLayout: true,
						minimap: { enabled: false },
						glyphMargin: false,
						overviewRulerLanes: 0,
						overviewRulerBorder: false,
						renderLineHighlight: "all",
						scrollBeyondLastLine: false,
						fixedOverflowWidgets: true,
						unicodeHighlight: {
							ambiguousCharacters: false,
							invisibleCharacters: false
						},
						padding: {
							top: 12,
							bottom: 16
						},
						ariaLabel: t("viewer.title")
					});
					editor.addAction({
						id: "dsh-cursor-edit-ui.save",
						label: t("editor.save"),
						keybindings: [api.KeyMod.CtrlCmd | api.KeyCode.KeyS],
						run: () => {
							const key = activeRef.current;
							if (key !== void 0) deps.autosave.flush(key);
						}
					});
					markdownKeyRef.current = editor.createContextKey(MARKDOWN_CONTEXT, false);
					editor.addAction({
						id: "dsh-cursor-edit-ui.togglePreview",
						label: t("preview.preview"),
						keybindings: [api.KeyMod.CtrlCmd | api.KeyMod.Shift | api.KeyCode.KeyV],
						precondition: MARKDOWN_CONTEXT,
						run: () => {
							const key = activeRef.current;
							if (key !== void 0) {
								deps.autosave.flush(key);
								tabs.setView(key, "preview");
							}
						}
					});
					const detachQuote = deps.quote.attach(editor, api);
					const detachReview = deps.review.attach(editor, api);
					editorRef.current = editor;
					return () => {
						detachReview();
						detachQuote();
						const shown = shownRef.current;
						if (shown !== void 0) documents.saveViewState(shown, editor.saveViewState());
						editor.dispose();
						editorRef.current = null;
						markdownKeyRef.current = null;
						shownRef.current = void 0;
					};
				}, [api]);
				(0, react.useEffect)(() => {
					markdownKeyRef.current?.set(markdown);
				}, [api, markdown]);
				(0, react.useEffect)(() => {
					editorRef.current?.updateOptions({
						...appearance,
						fontFamily
					});
				}, [
					api,
					appearance,
					fontFamily
				]);
				const wasPreviewingRef = (0, react.useRef)(previewing);
				(0, react.useEffect)(() => {
					if (wasPreviewingRef.current && !previewing) editorRef.current?.focus();
					wasPreviewingRef.current = previewing;
				}, [previewing]);
				const model = active === void 0 ? void 0 : documents.model(active);
				(0, react.useEffect)(() => {
					const editor = editorRef.current;
					if (editor === null) return;
					if (shownRef.current === active && editor.getModel() === (model ?? null)) return;
					if (model !== void 0 && editor.getModel() === model) {
						shownRef.current = active;
						return;
					}
					const previous = shownRef.current;
					if (previous !== void 0 && previous !== active) documents.saveViewState(previous, editor.saveViewState());
					editor.setModel(model ?? null);
					if (active !== void 0) {
						const viewState = documents.viewState(active);
						if (viewState !== null) editor.restoreViewState(viewState);
						if (!previewingRef.current) editor.focus();
					}
					shownRef.current = active;
				}, [
					active,
					model,
					api
				]);
				(0, react.useEffect)(() => {
					const editor = editorRef.current;
					if (editor === null || active === void 0 || previewing || model === void 0 || editor.getModel() !== model) return;
					const range = deps.quote.reveal.take(active);
					if (range === void 0) return;
					const selection = {
						startLineNumber: range.startLine,
						startColumn: range.startColumn,
						endLineNumber: range.endLine,
						endColumn: range.endColumn
					};
					editor.setSelection(selection);
					editor.revealRangeInCenterIfOutsideViewport(selection);
					editor.focus();
				}, [
					active,
					model,
					api,
					previewing,
					revealRevision
				]);
				(0, react.useEffect)(() => {
					const strip = tabsRef.current;
					const el = strip?.querySelector("[data-active=\"true\"]");
					if (!(strip instanceof HTMLElement) || !(el instanceof HTMLElement)) return;
					const s = strip.getBoundingClientRect();
					const r = el.getBoundingClientRect();
					const tabLeft = r.left - s.left + strip.scrollLeft;
					strip.scrollLeft = visibleTabScrollLeft(strip.scrollLeft, strip.clientWidth, tabLeft, r.width);
				}, [active, snap.tabs.length]);
				(0, react.useEffect)(() => {
					if (quoteNotice === void 0) return void 0;
					const timer = setTimeout(() => {
						deps.quote.notice.clear(quoteNotice.seq);
					}, QUOTE_NOTICE_MS);
					return () => {
						clearTimeout(timer);
					};
				}, [quoteNotice]);
				const reload = () => {
					if (active === void 0 || state === void 0) return;
					documents.discardLocal(active);
					deps.reopen(state.sessionId, state.path);
				};
				const notice = placeholder !== void 0 ? void 0 : snap.error ?? state?.message;
				const conflict = placeholder !== void 0 ? void 0 : state?.conflict;
				return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "cui-chrome",
						children: snap.tabs.length === 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							ref: tabsRef,
							className: "cui-tabs",
							role: "tablist",
							onWheel: (event) => {
								const strip = event.currentTarget;
								const delta = tabWheelDelta(event, strip.clientWidth);
								if (delta !== 0 && strip.scrollWidth > strip.clientWidth) strip.scrollLeft += delta;
							},
							children: snap.tabs.map((tab) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "cui-tab",
								role: "tab",
								"data-active": tab.key === active ? "true" : "false",
								"aria-selected": tab.key === active,
								title: tab.path,
								onClick: () => {
									tabs.activate(tab.key);
								},
								onContextMenu: (event) => {
									event.preventDefault();
									event.stopPropagation();
									deps.openTabMenu?.(tab.key, {
										x: event.clientX,
										y: event.clientY
									});
								},
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "cui-tab-title",
									children: tab.title
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: "cui-tab-close",
									"aria-label": t("tabs.close"),
									onClick: (event) => {
										event.stopPropagation();
										deps.guard.request(tab.key);
									},
									children: "×"
								})]
							}, tab.key))
						})
					}),
					activeTab === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "cui-md-bar",
						onKeyDown: (event) => {
							if (!markdown || !isPreviewShortcut(event)) return;
							event.preventDefault();
							setView(previewing ? "edit" : "preview");
						},
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "cui-md-path",
								title: activeTab.path,
								children: relativeToRoot(snap.cwd, activeTab.path)
							}),
							previewing || media ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(deps.review.Bar, { active }),
							!markdown ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: "cui-md-toggle",
								role: "group",
								children: ["preview", "edit"].map((view) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: "cui-md-mode",
									"data-mode": view,
									"data-active": view === "preview" === previewing ? "true" : "false",
									"aria-pressed": view === "preview" === previewing,
									title: "Ctrl+Shift+V",
									onClick: () => {
										setView(view);
									},
									children: t(view === "edit" ? "preview.edit" : "preview.preview")
								}, view))
							})
						]
					}),
					notice === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "cui-notice",
						children: notice
					}),
					conflict === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dce-notice cui-conflict",
						"data-tone": "warn",
						"data-kind": conflict.kind,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t(conflict.kind === "stale" ? "conflict.stale" : "conflict.external") }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dce-action cui-conflict-reload",
								onClick: reload,
								children: t("conflict.reload")
							}),
							conflict.kind === "stale" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dce-action cui-conflict-overwrite",
								onClick: () => {
									if (active !== void 0) saveDocument(deps, active, true);
								},
								children: t("conflict.overwrite")
							}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dce-action cui-conflict-keep",
								onClick: () => {
									if (active === void 0) return;
									documents.update(active, { conflict: void 0 });
									deps.autosave.defer(active);
								},
								children: t("conflict.keepMine")
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "cui-editor-stage",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: "cui-editor-host",
								ref: hostRef,
								style: { visibility: placeholder !== void 0 || previewing || media ? "hidden" : "visible" }
							}),
							placeholder === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "cui-editor-empty",
								children: [placeholder === "missing" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(MissingFileIcon, {}) : null, t(placeholder === "missing" ? "editor.missing" : placeholder === "not-text" ? "editor.notText" : "editor.empty")]
							}),
							quoteNotice === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: "cui-quote-notice",
								role: "status",
								children: quoteNotice.text
							}),
							!previewing || activeTab === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(MarkdownPreview, {
								files: deps.files,
								sessionId: activeTab.sessionId,
								path: activeTab.path,
								text: model?.getValue() ?? "",
								t,
								colorize,
								onExit: () => {
									setView("edit");
								}
							}, activeTab.key),
							!media || activeTab === void 0 || placeholder !== void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(MediaPane, {
								sessionId: activeTab.sessionId,
								path: activeTab.path,
								t
							})
						]
					}),
					runtimeState.status === "failed" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "cui-notice",
						children: t("error.editorUnavailable", { message: runtimeState.message })
					}) : null
				] });
			};
		}
		// src/client/locales.ts
		const LOCALE_NAMESPACE = "dshCursorEditUi";
		const zh = {
			"viewer.title": "编辑",
			"conflict.stale": "磁盘上的文件已被改过，保存未执行。",
			"conflict.external": "磁盘上的文件已被修改",
			"conflict.reload": "重新载入",
			"conflict.overwrite": "仍然覆盖",
			"conflict.keepMine": "保留我的",
			"error.editorUnavailable": "编辑器加载失败：{message}",
			"error.readFailed": "读取失败",
			"error.notText": "这不是 UTF-8 文本文件，无法编辑。",
			"error.saveFailed": "保存失败：{message}",
			"error.sandbox": "保存失败：只能保存当前会话工作目录里的文件。",
			"creator.mode.creator": "工作台",
			"creator.mode.dsh": "原界面",
			"creator.bar": "界面模式",
			"creator.toggle": "打开 / 收起工作台",
			"creator.grip": "拖动调整工作台宽度",
			"creator.divider": "拖动调整两栏比例",
			"creator.noSession": "没有当前会话",
			"explorer.truncated": "条目太多，只显示了前一部分",
			"explorer.loading": "正在读取…",
			"explorer.loadFailed": "读取目录失败：{message}",
			"explorer.refresh": "刷新",
			"menu.newFile": "新建文件",
			"menu.newFolder": "新建文件夹",
			"menu.rename": "重命名",
			"menu.delete": "删除",
			"menu.copyPath": "复制路径",
			"menu.copyRelative": "复制相对路径",
			"menu.reveal": "在资源管理器中显示",
			"fs.exists": "这里已经有叫「{name}」的文件或文件夹了，换个名字吧。",
			"fs.sandbox": "这里不能改：只能改当前会话工作目录里的文件，而且会话的权限要允许写入。",
			"fs.notFound": "找不到「{name}」了，可能已经被移走或删掉。",
			"fs.failed": "操作没有完成：{message}",
			"fs.badName": "「{name}」不能当文件名：不能为空，也不能含 \\ / : * ? \" < > |。",
			"tabs.close": "关闭",
			"tabs.closeOthers": "关闭其他",
			"tabs.closeLeft": "关闭左侧",
			"tabs.closeRight": "关闭右侧",
			"tabs.closeAll": "全部关闭",
			"tabs.openPreview": "打开预览",
			"tabs.openEdit": "返回编辑",
			"tabs.revealInTree": "在文件栏中定位",
			"editor.save": "保存",
			"editor.empty": "待选择文件",
			"editor.missing": "文件不存在，可能已被移动或删除",
			"editor.notText": "这不是文本文件，无法在编辑器中打开",
			"editor.mediaFailed": "无法播放此文件",
			"forward.opened": "已在工作台中打开",
			"preview.edit": "编辑",
			"preview.preview": "预览",
			"preview.imageFailed": "图片读取失败",
			"notice.codeUi": "检测到 code UI 插件也在启用，两者会叠在一起。请到「插件」页停用 dsh-code-ui。",
			"notice.dismiss": "关闭",
			"settings.title": "编辑器",
			"settings.summary": "编辑器换行与字体",
			"settings.wordWrap": "默认自动换行",
			"settings.wordWrap.hint": EDITOR_CONFIG_DESCRIPTIONS.zh.wordWrap,
			"settings.followDshFont": "字体与字号跟随 dsh",
			"settings.followDshFont.hint": EDITOR_CONFIG_DESCRIPTIONS.zh.followDshFont,
			"settings.save": "保存",
			"settings.saving": "正在保存…",
			"settings.saveFailed": "dsh 没有接受这次修改，改动还留在这里，可以再试一次。",
			"settings.readOnly": "当前 dsh 的设置是只读的。",
			"settings.loading": "正在读取设置…",
			"settings.unavailable": "dsh 现在没有提供本插件的设置（后台部分可能没启用）。",
			"quote.add": "添加到对话",
			"quote.shortcut": "Ctrl+L",
			"quote.busy": "对话正忙，稍后再试",
			"quote.noInput": "找不到当前会话的输入框",
			"quote.notFound": "文件里已找不到引用的原文，只打开了文件",
			"quote.header": "来自 `{path}` 第 {start}–{end} 行",
			"review.files": "{n} 个文件",
			"review.count": "{n} 处改动",
			"review.prev": "上一处",
			"review.next": "下一处",
			"review.acceptAll": "全部接受",
			"review.rejectAll": "全部拒绝",
			"review.accept": "接受",
			"review.reject": "拒绝",
			"review.conflict": "文件在别处被改过，已重新载入并重算改动，请再试一次。"
		};
		const en = {
			"viewer.title": "Edit",
			"conflict.stale": "The file changed on disk; nothing was saved.",
			"conflict.external": "The file was modified on disk",
			"conflict.reload": "Reload",
			"conflict.overwrite": "Overwrite",
			"conflict.keepMine": "Keep mine",
			"error.editorUnavailable": "Editor failed to load: {message}",
			"error.readFailed": "Could not read this file",
			"error.notText": "This is not a UTF-8 text file and cannot be edited.",
			"error.saveFailed": "Save failed: {message}",
			"error.sandbox": "Save failed: only files inside the session working directory can be saved.",
			"creator.mode.creator": "creator UI",
			"creator.mode.dsh": "dsh UI",
			"creator.bar": "Interface",
			"creator.toggle": "Show / hide creator UI",
			"creator.grip": "Drag to resize the workbench",
			"creator.divider": "Drag to resize the panes",
			"creator.noSession": "No current session",
			"explorer.truncated": "Too many entries; only the first ones are shown",
			"explorer.loading": "Loading…",
			"explorer.loadFailed": "Failed to list folder: {message}",
			"explorer.refresh": "Refresh",
			"menu.newFile": "New File",
			"menu.newFolder": "New Folder",
			"menu.rename": "Rename",
			"menu.delete": "Delete",
			"menu.copyPath": "Copy Path",
			"menu.copyRelative": "Copy Relative Path",
			"menu.reveal": "Reveal in File Explorer",
			"fs.exists": "Something named \"{name}\" is already here. Try another name.",
			"fs.sandbox": "Can't change this: only files inside the session's working folder can be changed, and the session must allow writing.",
			"fs.notFound": "\"{name}\" is no longer there; it may have been moved or deleted.",
			"fs.failed": "That didn't work: {message}",
			"fs.badName": "\"{name}\" can't be a file name: it must not be empty or contain \\ / : * ? \" < > |.",
			"tabs.close": "Close",
			"tabs.closeOthers": "Close Others",
			"tabs.closeLeft": "Close to the Left",
			"tabs.closeRight": "Close to the Right",
			"tabs.closeAll": "Close All",
			"tabs.openPreview": "Open Preview",
			"tabs.openEdit": "Switch to Edit",
			"tabs.revealInTree": "Reveal in Explorer View",
			"editor.save": "Save",
			"editor.empty": "No file selected",
			"editor.missing": "This file does not exist. It may have been moved or deleted.",
			"editor.notText": "This is not a text file and cannot be opened in the editor.",
			"editor.mediaFailed": "This file cannot be played.",
			"forward.opened": "Opened in creator UI",
			"preview.edit": "Edit",
			"preview.preview": "Preview",
			"preview.imageFailed": "Could not read this image",
			"notice.codeUi": "The code UI plugin is also enabled, so the two overlap. Disable dsh-code-ui on the Plugins page.",
			"notice.dismiss": "Dismiss",
			"settings.title": "Editor",
			"settings.summary": "Editor line wrapping and font",
			"settings.wordWrap": "Wrap lines by default",
			"settings.wordWrap.hint": EDITOR_CONFIG_DESCRIPTIONS.en.wordWrap,
			"settings.followDshFont": "Follow the dsh font and size",
			"settings.followDshFont.hint": EDITOR_CONFIG_DESCRIPTIONS.en.followDshFont,
			"settings.save": "Save",
			"settings.saving": "Saving…",
			"settings.saveFailed": "dsh did not accept the change; your edits are still here to retry.",
			"settings.readOnly": "Settings are read-only in this dsh.",
			"settings.loading": "Loading settings…",
			"settings.unavailable": "dsh is not serving this plugin’s settings right now (its host half may be off).",
			"quote.add": "Add to Chat",
			"quote.shortcut": "Ctrl+L",
			"quote.busy": "The chat is busy. Try again in a moment.",
			"quote.noInput": "No chat input found for the current session",
			"quote.notFound": "The quoted text is no longer in the file; opened the file only",
			"quote.header": "From `{path}` lines {start}–{end}",
			"review.files": "{n} files",
			"review.count": "{n} changes",
			"review.prev": "Previous",
			"review.next": "Next",
			"review.acceptAll": "Accept all",
			"review.rejectAll": "Reject all",
			"review.accept": "Accept",
			"review.reject": "Reject",
			"review.conflict": "The file changed elsewhere; it was reloaded and the changes recomputed. Try again."
		};
		// src/client/overlay-vars.ts
		const VAR_PATTERN = /(--vscode-[\w-]+)\s*:\s*([^;}{]+)/gu;
		/** 从 Monaco 注入的配色 CSS 文本里抽出 `--vscode-*` 声明。 */
		function parseVscodeVars(cssText) {
			const values = /* @__PURE__ */ new Map();
			for (const match of cssText.matchAll(VAR_PATTERN)) {
				const name = match[1];
				const value = match[2]?.trim();
				if (name === void 0 || value === void 0 || value.length === 0) continue;
				values.set(name, value);
			}
			return values;
		}
		function token(name, fallback) {
			const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
			return value.length > 0 ? value : fallback;
		}
		/** 菜单在 Shadow DOM 里拿不到主题变量时的实底，避免正文透出来。 */
		function fallbackVars() {
			const surface = token("--dsw-alias-bg-layer-3", "#eee8d5");
			const ink = token("--dsw-alias-label-primary", "#657b83");
			const pick = token("--dsw-alias-bg-document-selection", "rgba(101, 123, 131, 0.22)");
			const edge = token("--dsw-alias-border-l2", "rgba(101, 123, 131, 0.28)");
			return /* @__PURE__ */ new Map([
				["--vscode-menu-background", surface],
				["--vscode-menu-foreground", ink],
				["--vscode-menu-selectionBackground", pick],
				["--vscode-menu-selectionForeground", ink],
				["--vscode-menu-separatorBackground", edge],
				["--vscode-menu-border", edge],
				["--vscode-widget-border", edge],
				["--vscode-widget-shadow", "rgba(0, 0, 0, 0.28)"],
				["--vscode-cornerRadius-small", "4px"],
				["--vscode-cornerRadius-medium", "6px"],
				["--vscode-cornerRadius-large", "8px"],
				["--vscode-strokeThickness", "1px"],
				["--vscode-shadow-lg", "0 12px 32px rgba(0, 0, 0, 0.28)"]
			]);
		}
		function monacoSheetVars() {
			const values = /* @__PURE__ */ new Map();
			for (const node of document.querySelectorAll("style.monaco-colors")) {
				const text = node.textContent ?? "";
				for (const [name, value] of parseVscodeVars(text)) values.set(name, value);
			}
			return values;
		}
		function mergedVars() {
			const values = fallbackVars();
			for (const [name, value] of monacoSheetVars()) values.set(name, value);
			return values;
		}
		function writeVars(target, values, owned) {
			for (const [name, value] of values) {
				if (target.style.getPropertyValue(name) !== value) target.style.setProperty(name, value);
				owned.add(name);
			}
			for (const name of [...owned]) {
				if (values.has(name)) continue;
				target.style.removeProperty(name);
				owned.delete(name);
			}
		}
		const HOST_SELECTOR = ".shadow-root-host";
		const SHEET_MARK = "data-dce-overlay";
		function overlaySheetText(values) {
			return `:host {\n${[...values].map(([name, value]) => `  ${name}: ${value};`).join("\n")}\n}
.monaco-menu, .monaco-action-bar.vertical {
  background-color: var(--vscode-menu-background);
  color: var(--vscode-menu-foreground);
}
`;
		}
		function writeShadowSheet(host, values) {
			const root = host.shadowRoot;
			if (root === null) return;
			let sheet = root.querySelector(`style[${SHEET_MARK}]`);
			if (!(sheet instanceof HTMLStyleElement)) {
				sheet = document.createElement("style");
				sheet.setAttribute(SHEET_MARK, "");
				root.appendChild(sheet);
			}
			const text = overlaySheetText(values);
			if (sheet.textContent !== text) sheet.textContent = text;
		}
		/**
		* 右键菜单在独立 Shadow DOM 里，`:host { all: initial }` 会切掉主题继承，
		* 背景变成透明、正文穿模。把 `--vscode-*` 写到根元素、浮层宿主，并补进 Shadow 样式表。
		*/
		function installOverlayVars() {
			const rootOwned = /* @__PURE__ */ new Set();
			const hostOwned = /* @__PURE__ */ new WeakMap();
			let queued = false;
			let disposed = false;
			const paint = () => {
				if (disposed) return;
				const values = mergedVars();
				writeVars(document.documentElement, values, rootOwned);
				for (const node of document.querySelectorAll(HOST_SELECTOR)) {
					const host = node;
					const owned = hostOwned.get(host) ?? /* @__PURE__ */ new Set();
					writeVars(host, values, owned);
					hostOwned.set(host, owned);
					writeShadowSheet(host, values);
				}
			};
			const schedule = () => {
				if (queued || disposed) return;
				queued = true;
				queueMicrotask(() => {
					queued = false;
					paint();
				});
			};
			paint();
			const observers = [];
			const watch = (target, options) => {
				const observer = new MutationObserver(schedule);
				observer.observe(target, options);
				observers.push(observer);
			};
			watch(document.head, {
				childList: true,
				subtree: true,
				characterData: true
			});
			watch(document.body, {
				childList: true,
				subtree: true
			});
			return () => {
				disposed = true;
				for (const observer of observers) observer.disconnect();
				for (const name of rootOwned) document.documentElement.style.removeProperty(name);
				rootOwned.clear();
				for (const node of document.querySelectorAll(HOST_SELECTOR)) {
					const host = node;
					const owned = hostOwned.get(host);
					if (owned !== void 0) for (const name of owned) host.style.removeProperty(name);
					host.shadowRoot?.querySelector(`style[${SHEET_MARK}]`)?.remove();
				}
			};
		}
		// src/client/quote/codec.ts
		/** 首行模板，占位 `{path}` `{start}` `{end}`；文案在 locales 里。 */
		function headerTemplate(locale) {
			return (locale.toLowerCase().startsWith("zh") ? zh : en)["quote.header"] ?? "";
		}
		function quoteHeader(template, path, start, end) {
			return template.replace("{path}", path).replace("{start}", String(start)).replace("{end}", String(end));
		}
		function quoteBody(text) {
			return text.replace(/\r\n?/gu, "\n").split("\n").map((line) => line === "" ? ">" : `> ${line}`).join("\n");
		}
		/**
		* 模型收到的文本：首行出处，后接逐行引用的原文。前后各空一行，
		* 标签夹在句中时引用块不会吞掉后面的字（Markdown 的惰性续行）。
		*/
		function serializeQuote(ref, template) {
			return `\n\n${quoteHeader(template, ref.relative, ref.start, ref.end)}\n${quoteBody(ref.text)}\n\n`;
		}
		function escapeRegExp(text) {
			return text.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
		}
		const PLACEHOLDERS = {
			"{path}": "(?<path>[^`\\r\\n]+)",
			"{start}": "(?<start>\\d+)",
			"{end}": "(?<end>\\d+)"
		};
		function headerPattern(template) {
			const source = template.split(/(\{path\}|\{start\}|\{end\})/u).map((part) => PLACEHOLDERS[part] ?? escapeRegExp(part)).join("");
			return new RegExp(`^${source}(?=\\r?\\n)`, "gmu");
		}
		const HEADER_PATTERNS = [zh["quote.header"], en["quote.header"]].filter((template) => template !== void 0).map(headerPattern);
		const QUOTE_LINE = /^ {0,3}>/u;
		/** 首行之后连续的 `>` 行；一行都没有就不算引用。 */
		function quoteBlockEnd(text, from) {
			let end;
			let cursor = from;
			for (;;) {
				const breakLength = text.startsWith("\r\n", cursor) ? 2 : text.startsWith("\n", cursor) ? 1 : 0;
				if (breakLength === 0) break;
				const lineStart = cursor + breakLength;
				let lineEnd = text.indexOf("\n", lineStart);
				if (lineEnd < 0) lineEnd = text.length;
				if (text[lineEnd - 1] === "\r") lineEnd -= 1;
				if (!QUOTE_LINE.test(text.slice(lineStart, lineEnd))) break;
				end = lineEnd;
				cursor = lineEnd;
			}
			return end;
		}
		function unquote(block) {
			return block.replace(/\r\n?/gu, "\n").split("\n").map((line) => line.replace(/^ {0,3}>[ \t]?/u, "")).join("\n");
		}
		/** 已发消息里 `from` 之后第一段展开过的引用（首行在行首，后面至少一行 `>`）。 */
		function matchSentQuote(text, from) {
			let best;
			for (const pattern of HEADER_PATTERNS) {
				pattern.lastIndex = from;
				for (let match = pattern.exec(text); match !== null; match = pattern.exec(text)) {
					if (best !== void 0 && match.index >= best.start) break;
					const headerEnd = match.index + match[0].length;
					const end = quoteBlockEnd(text, headerEnd);
					const groups = match.groups ?? {};
					const start = Number(groups.start);
					const last = Number(groups.end);
					if (end === void 0 || groups.path === void 0 || !(start >= 1) || last < start) continue;
					const firstLine = text.startsWith("\r\n", headerEnd) ? headerEnd + 2 : headerEnd + 1;
					best = {
						start: match.index,
						end,
						data: {
							path: groups.path,
							start,
							end: last,
							text: unquote(text.slice(firstLine, end))
						}
					};
					break;
				}
			}
			return best;
		}
		// src/client/quote/file-mention.ts
		function normalizePath(path) {
			const slash = path.replaceAll("\\", "/");
			return path.endsWith("/") || path.endsWith("\\") ? `${slash.replace(/\/+$/u, "")}/` : slash;
		}
		/**
		* 选中的相对路径写成发给模型的 `@path`。
		* 空白用 `@"path"`；文件夹带尾斜杠，有空白时引号按 dsh 语法不闭合。
		*/
		function formatFileMention(path, kind) {
			const relative = normalizePath(path);
			const withSlash = kind === "directory" && !relative.endsWith("/") ? `${relative}/` : relative;
			if (withSlash === "" || withSlash === "/") return void 0;
			if (/[\u0000-\u001f\u007f-\u009f"]/u.test(withSlash)) return void 0;
			if (!/\s/u.test(withSlash)) return `@${withSlash}`;
			return kind === "directory" ? `@"${withSlash}` : `@"${withSlash}"`;
		}
		// src/client/quote/insert.ts
		/** 输入触发源名，也是输入框里标签 DOM 的 `data-composer-chip` 值。 */
		const QUOTE_SOURCE = "creator-quote";
		function isInputActions(value) {
			if (typeof value !== "object" || value === null) return false;
			const { captureInsertion, insertText, insertQuote } = value;
			return typeof captureInsertion === "function" && typeof insertText === "function" && (insertQuote === void 0 || typeof insertQuote === "function");
		}
		/** 草稿末尾：剪贴板投影长度减去每个标签多出的字符。 */
		function spanAtEnd(state) {
			let length = state.draft.length;
			for (const occurrence of state.occurrences) length -= Math.max(0, occurrence.length - 1);
			const end = Math.max(0, length);
			return {
				start: end,
				end,
				draftRev: state.draftRev
			};
		}
		function referenceInsert(ref) {
			const label = quoteLabel(ref.relative, ref.start, ref.end);
			return {
				source: QUOTE_SOURCE,
				ref: encodeQuoteRef(ref),
				label,
				appearance: "file",
				clipboardText: label
			};
		}
		/**
		* 先记下光标再聚焦再插。输入框未聚焦时 dsh 会 SKIP_DOM_SELECTION；
		* 若先插后 `focus()`，浏览器把原生光标还原到标签前面。
		*/
		function insertReferenceFocused(input, actions, insert, alreadyFocused = false) {
			const span = actions?.captureInsertion() ?? spanAtEnd(input.state.getSnapshot());
			if (!alreadyFocused) input.focus();
			return input.insertReference(insert, span);
		}
		/**
		* 主路径：光标处插引用标签；先聚焦再插，光标落在标签后面。
		* 退路依次是引用块（`insertQuote`，首行带出处）与纯文本 Markdown 引用（`insertText`）。
		* dsh 拒绝（发送中、锁定）即 `busy`，不换路重试。
		*/
		function addToChat(ref, deps) {
			const { input, actions } = deps;
			if (input !== void 0 && deps.referenceSource) return insertReferenceFocused(input, actions, referenceInsert(ref)) ? "reference" : "busy";
			const insertQuote = actions?.insertQuote ?? input?.insertQuote.bind(input);
			if (insertQuote !== void 0) {
				const label = quoteLabel(ref.relative, ref.start, ref.end);
				const header = quoteHeader(deps.header, ref.relative, ref.start, ref.end);
				const summary = {
					label,
					title: ref.relative,
					detail: `${String(ref.start)}–${String(ref.end)}`,
					body: ref.text
				};
				return insertQuote(`${header}\n${ref.text}`, summary) ? "quote" : "busy";
			}
			if (actions !== void 0) {
				if (!actions.insertText(serializeQuote(ref, deps.header), actions.captureInsertion())) return "busy";
				input?.focus();
				return "text";
			}
			return "unavailable";
		}
		// src/client/quote/file-ref.ts
		/** dsh `dsh-client-ui-reference` 注册的输入触发源名。 */
		const FILE_REF_SOURCE = "reference";
		function baseName(path) {
			return path.replaceAll("\\", "/").split("/").filter((part) => part !== "").pop() ?? path;
		}
		function fileReferenceInsert(item) {
			const mention = formatFileMention(item.path, item.type);
			if (mention === void 0) return void 0;
			const name = baseName(item.path);
			const directory = item.type === "directory";
			return {
				source: FILE_REF_SOURCE,
				ref: mention,
				label: directory ? `${name}/` : name,
				appearance: directory ? "folder" : "file",
				clipboardText: mention
			};
		}
		/**
		* 在光标处插入 dsh 原生 `@路径` 标签。不走选段引用，也不走附件。
		* 插不了的路径跳过；输入框拒绝则停。先聚焦再插，光标落在标签后面。
		*/
		function addFileRefsToChat(items, deps) {
			const { input, actions } = deps;
			if (input === void 0) return "unavailable";
			let inserted = 0;
			for (const item of items) {
				const insert = fileReferenceInsert(item);
				if (insert === void 0) continue;
				if (!insertReferenceFocused(input, actions, insert, inserted > 0)) {
					if (inserted === 0) return "busy";
					return "reference";
				}
				inserted += 1;
			}
			if (inserted === 0) return "unavailable";
			return "reference";
		}
		// src/client/quote/inputs.ts
		/**
		* 各会话输入框的 `inputActions`，由会话作用域插槽里的哨兵按会话 id 上报。
		* creator UI 在 root 作用域，拿不到插槽属性，靠这里转交。
		*/
		var SessionInputs = class {
			#byId = /* @__PURE__ */ new Map();
			get(sessionId) {
				return this.#byId.get(sessionId);
			}
			/** @returns 撤销；只删自己放进去的那一份。 */
			set(sessionId, actions) {
				this.#byId.set(sessionId, actions);
				return () => {
					if (this.#byId.get(sessionId) === actions) this.#byId.delete(sessionId);
				};
			}
		};
		// src/client/quote/notice.ts
		/** 引用相关的短提示（对话正忙、原文找不到）；显示在编辑器上方，过一会儿自己消失。 */
		var QuoteNotice = class {
			#state;
			#seq = 0;
			#listeners = /* @__PURE__ */ new Set();
			getSnapshot = () => this.#state;
			subscribe = (listener) => {
				this.#listeners.add(listener);
				return () => {
					this.#listeners.delete(listener);
				};
			};
			show(text) {
				this.#seq += 1;
				this.#set({
					text,
					seq: this.#seq
				});
			}
			/** 只清掉指定那一次，晚到的计时不会抹掉新提示。 */
			clear(seq) {
				if (this.#state?.seq === seq) this.#set(void 0);
			}
			#set(state) {
				this.#state = state;
				for (const listener of this.#listeners) listener();
			}
		};
		// src/client/quote/locate.ts
		function positionAt(doc, offset, from) {
			let { line, lineStart } = from;
			for (let i = from.offset; i < offset; i += 1) if (doc.charCodeAt(i) === 10) {
				line += 1;
				lineStart = i + 1;
			}
			return {
				line,
				column: offset - lineStart + 1,
				lineStart
			};
		}
		/**
		* 在正文（LF 换行）里找引用的原文，多处相同取起始行离 `hintLine` 最近的一处，同样近取靠前的。
		* 原文没动过时它就在 `hintLine`，距离为 0。
		*/
		function locateQuote(doc, text, hintLine) {
			const needle = text.replace(/\r\n?/gu, "\n");
			if (needle.trim() === "") return void 0;
			let best;
			let cursor = {
				offset: 0,
				line: 1,
				lineStart: 0
			};
			for (let index = doc.indexOf(needle); index >= 0; index = doc.indexOf(needle, index + 1)) {
				const at = positionAt(doc, index, cursor);
				cursor = {
					offset: index,
					line: at.line,
					lineStart: at.lineStart
				};
				if (best === void 0 || Math.abs(at.line - hintLine) < Math.abs(best.line - hintLine)) best = cursor;
				if (at.line > hintLine) break;
			}
			if (best === void 0) return void 0;
			const start = positionAt(doc, best.offset, best);
			const end = positionAt(doc, best.offset + needle.length, best);
			return {
				startLine: start.line,
				startColumn: start.column,
				endLine: end.line,
				endColumn: end.column
			};
		}
		// src/client/quote/open-quote.ts
		/** 打开引用出处并选中那几行；行号对不上按原文就近找，找不到只打开并提示。 */
		async function openQuote(deps, sessionId, target) {
			const key = await deps.openFile(sessionId, target.path);
			if (key === void 0) return;
			deps.showEditor(key);
			const range = locateQuote(deps.text(key) ?? "", target.text, target.start);
			if (range === void 0) deps.notify("not-found");
			else deps.reveal(key, range);
		}
		// src/client/quote/reveal.ts
		/** 「打开后选中范围」：打开流程放进来，编辑器换上该标签的 model 后取走。 */
		var RevealChannel = class {
			#pending;
			#revision = 0;
			#listeners = /* @__PURE__ */ new Set();
			getSnapshot = () => this.#revision;
			subscribe = (listener) => {
				this.#listeners.add(listener);
				return () => {
					this.#listeners.delete(listener);
				};
			};
			request(key, range) {
				this.#pending = {
					key,
					range
				};
				this.#revision += 1;
				for (const listener of this.#listeners) listener();
			}
			take(key) {
				if (this.#pending?.key !== key) return void 0;
				const { range } = this.#pending;
				this.#pending = void 0;
				return range;
			}
		};
		// src/client/quote/SentQuote.tsx
		/** 已发消息里展开过的引用显示回标签 `文件名:a-b`；可交互时点击跳回原文。 */
		function createSentQuote(open) {
			return function CreatorSentQuote({ node, raw, interactive, sessionId }) {
				const { path, start, end, text } = node.data;
				const label = quoteLabel(path, start, end);
				if (interactive !== true || sessionId === void 0) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: "cui-quote-chip",
					"data-creator-quote": "sent",
					title: raw,
					children: label
				});
				const activate = () => {
					open(sessionId, {
						path,
						start,
						end,
						text
					});
				};
				return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: "cui-quote-chip",
					"data-creator-quote": "sent",
					"data-interactive": "true",
					role: "button",
					tabIndex: 0,
					title: raw,
					onClick: (event) => {
						event.stopPropagation();
						activate();
					},
					onKeyDown: (event) => {
						if (event.key !== "Enter" && event.key !== " ") return;
						event.preventDefault();
						activate();
					},
					children: label
				});
			};
		}
		// src/client/quote/selection-widget.ts
		const WIDGET_ID = "dsh-cursor-edit-ui.addToChat";
		/** 浮钮锚在选区末尾；整行选中时末尾落在下一行行首，改锚到上一行行尾。 */
		function anchorOf$1(editor, selection) {
			const model = editor.getModel();
			if (model !== null && selection.endColumn === 1 && selection.endLineNumber > selection.startLineNumber) {
				const lineNumber = selection.endLineNumber - 1;
				return {
					lineNumber,
					column: model.getLineMaxColumn(lineNumber)
				};
			}
			return {
				lineNumber: selection.endLineNumber,
				column: selection.endColumn
			};
		}
		/**
		* 选区浮钮「添加到对话  Ctrl+L」与同名动作。快捷键走 `addAction`，只在本编辑器生效；
		* 没有可引用的选区时浮钮不出、Ctrl+L 什么都不做（也不落回 Monaco 自带的扩选整行）。
		*/
		function installQuoteWidget(editor, api, options) {
			const node = document.createElement("div");
			node.className = "cui-quote-widget";
			const button = document.createElement("button");
			button.type = "button";
			button.className = "cui-quote-button";
			const label = document.createElement("span");
			label.className = "cui-quote-label";
			label.textContent = options.label;
			const key = document.createElement("span");
			key.className = "cui-quote-key";
			key.textContent = options.shortcut;
			button.append(label, key);
			node.append(button);
			button.addEventListener("mousedown", (event) => {
				event.preventDefault();
				event.stopPropagation();
			});
			button.addEventListener("click", (event) => {
				event.preventDefault();
				if (options.quotable()) options.run();
			});
			let position = null;
			let shown = false;
			const { ABOVE, BELOW } = api.editor.ContentWidgetPositionPreference;
			const widget = {
				getId: () => WIDGET_ID,
				getDomNode: () => node,
				getPosition: () => position === null ? null : {
					position,
					preference: [ABOVE, BELOW]
				}
			};
			const sync = () => {
				const selection = editor.getSelection();
				if (selection === null || selection.isEmpty() || !options.quotable()) {
					position = null;
					if (shown) editor.removeContentWidget(widget);
					shown = false;
					return;
				}
				position = anchorOf$1(editor, selection);
				if (shown) editor.layoutContentWidget(widget);
				else editor.addContentWidget(widget);
				shown = true;
			};
			const disposables = [
				editor.onDidChangeCursorSelection(sync),
				editor.onDidChangeModel(sync),
				editor.addAction({
					id: WIDGET_ID,
					label: options.label,
					keybindings: [api.KeyMod.CtrlCmd | api.KeyCode.KeyL],
					run: () => {
						if (options.quotable()) options.run();
					}
				})
			];
			sync();
			return () => {
				for (const disposable of disposables) disposable.dispose();
				if (shown) editor.removeContentWidget(widget);
				shown = false;
			};
		}
		// src/client/quote/feature.ts
		/**
		* 添加到对话：编辑器选区 → 当前会话输入框里的引用标签 → 发送时展开成带出处的 Markdown 引用；
		* 点输入框或已发消息里的标签跳回原文。只用 dsh 公开门面，不碰输入框 DOM。
		*/
		var QuoteFeature = class {
			inputs = new SessionInputs();
			reveal = new RevealChannel();
			notice = new QuoteNotice();
			#deps;
			#sourceLive = false;
			constructor(deps) {
				this.#deps = deps;
			}
			reportInput = (sessionId, inputActions) => isInputActions(inputActions) ? this.inputs.set(sessionId, inputActions) : () => {};
			/** 文件栏拖到输入框：插入 dsh 原生 `@路径` 标签，不走选段引用、不走附件。 */
			addFiles = (sessionId, items) => {
				const outcome = addFileRefsToChat(items, {
					input: this.#input(sessionId),
					actions: this.inputs.get(sessionId)
				});
				this.#deps.platform.logger.info("add files to chat: %s", outcome);
				if (outcome === "busy") this.notice.show(this.#deps.t("quote.busy"));
				else if (outcome === "unavailable") this.notice.show(this.#deps.t("quote.noInput"));
			};
			attach = (editor, api) => installQuoteWidget(editor, api, {
				label: this.#deps.t("quote.add"),
				shortcut: this.#deps.t("quote.shortcut"),
				quotable: () => this.#selection(editor, api) !== void 0,
				run: () => {
					const ref = this.#selection(editor, api);
					if (ref !== void 0) this.#add(ref);
				}
			});
			/** 输入触发源（标签 codec + 点击）、已发消息匹配规则与它的渲染条目；都随插件 Context 卸下。 */
			register() {
				const { platform } = this.#deps;
				platform.inject(["inputTriggers"], (scope) => {
					const triggers = scope.inputTriggers;
					scope.effect(() => {
						const unregister = triggers.registerSource(this.#source());
						this.#sourceLive = true;
						return () => {
							this.#sourceLive = false;
							unregister();
						};
					}, "dsh-cursor-edit-ui: quote reference source");
				});
				platform.inject(["uiConversation"], (scope) => {
					const ui = scope.uiConversation;
					const rule = {
						id: QUOTE_SOURCE,
						order: -20,
						match: (text, from) => {
							const found = matchSentQuote(text, from);
							return found === void 0 ? void 0 : {
								id: QUOTE_SOURCE,
								...found
							};
						}
					};
					scope.effect(() => ui.userText.register(rule), "dsh-cursor-edit-ui: sent quote rule");
				});
				const SentQuoteNode = createSentQuote((sessionId, target) => {
					this.#open(sessionId, {
						...target,
						path: joinRoot(this.#cwd(sessionId), target.path)
					});
				});
				platform.effect(() => platform.slots.inject("conversation.user.text.node", () => platform.slots.register({
					name: "conversation.user.text.node",
					key: QUOTE_SOURCE,
					priority: 100
				}, SentQuoteNode)), "dsh-cursor-edit-ui: sent quote chip");
			}
			#source() {
				return {
					trigger: "@",
					name: QUOTE_SOURCE,
					order: 1e3,
					showGroupTitle: false,
					candidates: async () => [],
					onPick: () => void 0,
					openReference: (session, { ref }) => {
						const quote = decodeQuoteRef(ref);
						if (quote === void 0) return false;
						this.#open(session.sessionId, quote);
						return true;
					},
					codec: {
						clipboardText: (ref) => {
							const quote = decodeQuoteRef(ref);
							return quote === void 0 ? ref : quoteLabel(quote.relative, quote.start, quote.end);
						},
						serialize: async (ref) => {
							const quote = decodeQuoteRef(ref);
							if (quote === void 0) throw new Error(`${QUOTE_SOURCE}: unreadable reference`);
							return serializeQuote(quote, headerTemplate(this.#deps.platform.locale.getLocale().active));
						}
					}
				};
			}
			#sessions() {
				return this.#deps.platform.get("sessions");
			}
			#cwd(sessionId) {
				return this.#sessions()?.list.getSnapshot().byId[sessionId]?.cwd;
			}
			/** 该会话的输入门面：`sessions.scope(id)` 取会话作用域，再 `conversation.input.for(作用域)`。 */
			#input(sessionId) {
				try {
					const scope = this.#sessions()?.scope(sessionId);
					const conversation = this.#deps.platform.get("conversation");
					return scope === void 0 || scope === null ? void 0 : conversation?.input.for(scope);
				} catch {
					return;
				}
			}
			#selection(editor, api) {
				const model = editor.getModel();
				const selection = editor.getSelection();
				if (model === null || selection === null || selection.isEmpty()) return void 0;
				const { tabs, documents } = this.#deps;
				const snapshot = tabs.getSnapshot();
				const tab = snapshot.tabs.find((entry) => entry.key === snapshot.active);
				if (tab === void 0 || documents.model(tab.key) !== model) return void 0;
				const text = model.getValueInRange(selection, api.editor.EndOfLinePreference.LF).replace(/\n+$/u, "");
				if (text.trim() === "") return void 0;
				const { start, end } = quoteLines(selection);
				return {
					session: tab.sessionId,
					path: tab.path,
					relative: relativeToRoot(this.#cwd(tab.sessionId), tab.path),
					start,
					end,
					text
				};
			}
			#add(ref) {
				const { platform, t } = this.#deps;
				const outcome = addToChat(ref, {
					input: this.#input(ref.session),
					actions: this.inputs.get(ref.session),
					referenceSource: this.#sourceLive,
					header: headerTemplate(platform.locale.getLocale().active)
				});
				platform.logger.info("add to chat: %s", outcome);
				if (outcome === "busy") this.notice.show(t("quote.busy"));
				else if (outcome === "unavailable") this.notice.show(t("quote.noInput"));
			}
			#open(sessionId, target) {
				const { tabs, documents, layout, openFile, t } = this.#deps;
				return openQuote({
					openFile,
					text: (key) => documents.model(key)?.getLinesContent().join("\n"),
					showEditor: (key) => {
						if (layout.getSnapshot().mode !== "creator") layout.setMode("creator");
						tabs.setView(key, "edit");
					},
					reveal: (key, range) => {
						this.reveal.request(key, range);
					},
					notify: () => {
						this.notice.show(t("quote.notFound"));
					}
				}, sessionId, target);
			}
		};
		// src/client/review/actions.ts
		function splitDisplayPath(cwd, path) {
			const relative = relativeToRoot(cwd, path).replaceAll("\\", "/");
			const slash = relative.lastIndexOf("/");
			if (slash < 0) return {
				name: relative,
				dir: "",
				relative
			};
			return {
				name: relative.slice(slash + 1),
				dir: relative.slice(0, slash),
				relative
			};
		}
		function samePath(a, b) {
			const na = a.replaceAll("\\", "/");
			const nb = b.replaceAll("\\", "/");
			return /^[A-Za-z]:\//u.test(na) || na.startsWith("//") ? na.toLowerCase() === nb.toLowerCase() : na === nb;
		}
		/**
		* 会话级与单文件级的审改动动作：供输入框上方待审文件栏调用。
		* 已在编辑器打开的文件走 model 替换与保存，未打开的文件直接按记录的版本写回磁盘。
		*/
		var ReviewActions = class {
			#deps;
			constructor(deps) {
				this.#deps = deps;
			}
			acceptFile(sessionId, path) {
				this.#deps.pending.drop(sessionId, path);
			}
			acceptSession(sessionId) {
				this.#deps.pending.dropSession(sessionId);
			}
			async rejectFile(sessionId, path) {
				const item = this.#deps.pending.entry(sessionId, path);
				if (item === void 0) return;
				const openKey = this.#findDocKey(item.path);
				const model = openKey === void 0 ? void 0 : this.#deps.documents.model(openKey);
				if (openKey !== void 0 && model !== void 0 && this.#deps.writeModel !== void 0) {
					await this.#deps.writeModel(openKey, sessionId, item.path, model, item.base);
					return;
				}
				const outcome = await this.#deps.write({
					protocol: 1,
					sessionId,
					path: item.path,
					text: item.base.join(item.eol),
					baseVersion: item.version
				});
				if (outcome.ok) {
					this.#deps.pending.drop(sessionId, item.path);
					return;
				}
				if (outcome.code === "stale-version") {
					await this.#deps.openFile(sessionId, item.path);
					const key = this.#findDocKey(item.path) ?? tabKey(sessionId, item.path);
					this.#deps.documents.update(key, { message: this.#deps.t("review.conflict") });
				}
			}
			async rejectSession(sessionId) {
				const items = [...this.#deps.pending.listSession(sessionId)];
				for (const item of items) await this.rejectFile(sessionId, item.path);
			}
			async openForReview(sessionId, path) {
				this.#deps.ensureCreator();
				await this.#deps.openFile(sessionId, path);
				const key = this.#findDocKey(path) ?? tabKey(sessionId, path);
				this.#deps.tabs.setView(key, "edit");
				this.#deps.goFirst(key);
			}
			#findDocKey(path) {
				for (const key of this.#deps.documents.keys()) {
					const state = this.#deps.documents.state(key);
					if (state !== void 0 && samePath(state.path, path)) return key;
				}
			}
		};
		// src/client/review/changes-api.ts
		/**
		* dsh 的轮次改动路由（`dsh-client-ui-deliverables` 同用）：相对文档地址的 GET，
		* 凭窗口自身的登录态认证；会话释放后 404。
		*/
		const SUMMARY_ROUTE = "api/changes.summary";
		const DIFF_ROUTE = "api/changes.diff";
		function isRecord(value) {
			return typeof value === "object" && value !== null && !Array.isArray(value);
		}
		function isCount(value) {
			return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
		}
		function isChangesSummary(value) {
			if (!isRecord(value) || !isCount(value.turn) || !Array.isArray(value.files)) return false;
			return value.files.every((file) => isRecord(file) && typeof file.path === "string" && file.path !== "");
		}
		function isHunk(value) {
			if (!isRecord(value)) return false;
			const { oldStart, oldLines, newStart, newLines, lines } = value;
			return [
				oldStart,
				oldLines,
				newStart,
				newLines
			].every(isCount) && Array.isArray(lines) && lines.every((line) => typeof line === "string" && /^[+ -]/u.test(line));
		}
		function isFileDiff(value) {
			if (!isRecord(value)) return false;
			if (value.kind === "binary" || value.kind === "oversized") return true;
			return value.kind === "text" && typeof value.before === "boolean" && typeof value.after === "boolean" && typeof value.coarse === "boolean" && Array.isArray(value.hunks) && value.hunks.every(isHunk);
		}
		function summaryUrl(sessionId, seq) {
			return `${SUMMARY_ROUTE}?${new URLSearchParams({
				sessionId,
				seq: String(seq)
			}).toString()}`;
		}
		function diffUrl(sessionId, seq, index) {
			return `${DIFF_ROUTE}?${new URLSearchParams({
				sessionId,
				seq: String(seq),
				index: String(index)
			}).toString()}`;
		}
		/** @returns 解析后的 JSON；非 2xx（含会话已释放的 404）为 `undefined`。 */
		async function getJson(url, signal) {
			const response = await fetch(url, signal === void 0 ? {} : { signal });
			if (!response.ok) return void 0;
			return response.json();
		}
		// src/client/review/turn-changes.ts
		/**
		* 会话事件 → 轮次数据：每轮最近一条 `workspace/changes` 的序号与时间。
		* 与 dsh 自带的改动卡片（`dsh-client-ui-deliverables`）同一做法：在 `uiConversation.events` 注册一个
		* 只出轮次数据、不出视图节点的定义，再由 `conversation.chat.turnTail` 里的哨兵按会话读出来。
		*/
		/** 本插件发布在轮次上的数据键，也是定义的 `kind`：dsh 要求两者相同，否则整段对话组装失败、对话区变空。 */
		const TURN_CHANGES_KEY = "dsh-cursor-edit-ui.changes";
		function turnOf(data) {
			if (typeof data !== "object" || data === null) return void 0;
			const { turn } = data;
			return typeof turn === "number" && Number.isSafeInteger(turn) && turn >= 1 ? turn : void 0;
		}
		function byTurn(role) {
			return (event) => {
				const turn = turnOf(event.data);
				return turn === void 0 ? null : {
					id: String(turn),
					role
				};
			};
		}
		/** `ConversationNodeDefinition` 的最小外观（`dsh-client-ui-conversation`）。 */
		const turnChangesDefinition = {
			kind: TURN_CHANGES_KEY,
			match: {
				"turn/start": byTurn("start"),
				"workspace/changes": byTurn("update")
			},
			start: (_context, match) => ({
				turn: turnOf(match.event.data) ?? 0,
				changes: void 0
			}),
			update: (context, match) => {
				const { event } = match;
				if (event.type !== "workspace/changes" || typeof event.seq !== "number") return context.state;
				return {
					...context.state,
					changes: {
						seq: event.seq,
						time: typeof event.time === "number" ? event.time : 0
					}
				};
			},
			buildLocationData: (context, scope, previous) => {
				const state = context.state;
				if (scope !== "turn" || state?.changes === void 0) return null;
				if (previous?.key === "dsh-cursor-edit-ui.changes" && previous.turn === state.turn && previous.value === state.changes) return previous;
				return {
					kind: "turn",
					turn: state.turn,
					key: TURN_CHANGES_KEY,
					value: state.changes
				};
			}
		};
		function isTurnChangesData(value) {
			if (typeof value !== "object" || value === null) return false;
			const { seq, time } = value;
			return typeof seq === "number" && typeof time === "number";
		}
		// src/client/review/ChangesTail.tsx
		const NO_SUBSCRIBE = () => () => {};
		/** 挂在每轮结尾的扩展链里，不渲染，只把这一轮的 `workspace/changes` 报给审改动。 */
		function createChangesTail(report) {
			return function CreatorChangesTail({ sessionId, turn }) {
				const data = turn?.data;
				const source = data?.source?.(TURN_CHANGES_KEY);
				const read = () => source === void 0 ? data?.get(TURN_CHANGES_KEY) : source.getSnapshot();
				const value = (0, react.useSyncExternalStore)(source?.subscribe ?? NO_SUBSCRIBE, read, read);
				const changes = isTurnChangesData(value) ? value : void 0;
				const seq = changes?.seq;
				const time = changes?.time;
				(0, react.useEffect)(() => {
					if (sessionId !== void 0 && seq !== void 0 && time !== void 0) report({
						sessionId,
						seq,
						time
					});
				}, [
					sessionId,
					seq,
					time
				]);
				return null;
			};
		}
		// src/client/review/block-view.ts
		function sameBlocks(a, b) {
			return a.length === b.length && a.every((block, index) => {
				const other = b[index];
				return other !== void 0 && block.start === other.start && block.count === other.count && block.baseLines.length === other.baseLines.length && block.baseLines.every((line, i) => line === other.baseLines[i]);
			});
		}
		/** 按钮锚在块的第一行之上；只删行的块锚在缝后那一行之上，缝在文末时锚在末行之下。 */
		function anchorOf(block, lineCount) {
			if (block.count > 0 || block.start < lineCount) return {
				lineNumber: Math.min(block.start + 1, lineCount),
				above: true
			};
			return {
				lineNumber: lineCount,
				above: false
			};
		}
		/**
		* 在 Monaco 里画改动块：新增行绿底（装饰），删除行以红色只读行插在原位置（view zone），
		* 每块旁一组「接受 / 拒绝」（content widget；view zone 不接收点击）。
		*/
		var BlockView = class {
			#editor;
			#api;
			#options;
			#decorations;
			#zones = [];
			#widgets = [];
			#shown = [];
			constructor(editor, api, options) {
				this.#editor = editor;
				this.#api = api;
				this.#options = options;
				this.#decorations = editor.createDecorationsCollection();
			}
			/** 块没变就不重画；`force` 用于宽度、换行、字体变化后重新量删除行的高度。 */
			show(blocks, force = false) {
				if (!force && sameBlocks(blocks, this.#shown)) return;
				this.clear();
				const model = this.#editor.getModel();
				if (model === null || blocks.length === 0) return;
				this.#shown = blocks;
				const api = this.#api;
				this.#decorations.set(blocks.filter((block) => block.count > 0).map((block) => ({
					range: new api.Range(block.start + 1, 1, block.start + block.count, 1),
					options: {
						isWholeLine: true,
						className: "cui-review-added",
						marginClassName: "cui-review-added",
						overviewRuler: {
							color: "rgba(77, 107, 83, 0.7)",
							position: api.editor.OverviewRulerLane.Left
						}
					}
				})));
				this.#editor.changeViewZones((accessor) => {
					for (const block of blocks) {
						if (block.baseLines.length === 0) continue;
						const domNode = this.#deletedLines(block.baseLines);
						const marginDomNode = document.createElement("div");
						marginDomNode.className = "cui-review-deleted";
						this.#zones.push(accessor.addZone({
							afterLineNumber: block.start,
							heightInPx: this.#measure(domNode),
							domNode,
							marginDomNode
						}));
					}
				});
				const lineCount = model.getLineCount();
				blocks.forEach((block, index) => {
					this.#addWidget(block, index, lineCount);
				});
			}
			clear() {
				this.#decorations.clear();
				if (this.#zones.length > 0) {
					const zones = this.#zones;
					this.#editor.changeViewZones((accessor) => {
						for (const id of zones) accessor.removeZone(id);
					});
				}
				for (const widget of this.#widgets) this.#editor.removeContentWidget(widget);
				this.#zones = [];
				this.#widgets = [];
				this.#shown = [];
			}
			get blocks() {
				return this.#shown;
			}
			#deletedLines(lines) {
				const { EditorOption } = this.#api.editor;
				const font = this.#editor.getOption(EditorOption.fontInfo);
				const node = document.createElement("div");
				node.className = "cui-review-deleted";
				node.style.fontFamily = font.fontFamily;
				node.style.fontSize = `${String(font.fontSize)}px`;
				node.style.lineHeight = `${String(font.lineHeight)}px`;
				node.style.letterSpacing = `${String(font.letterSpacing)}px`;
				node.dataset.wrap = this.#editor.getOption(EditorOption.wordWrap) === "off" ? "off" : "on";
				for (const line of lines) {
					const row = document.createElement("div");
					row.textContent = line === "" ? "\xA0" : line;
					node.append(row);
				}
				return node;
			}
			/** 换行时一行删除行可能占几行高：按编辑器正文宽度离屏量一次。 */
			#measure(node) {
				const { EditorOption } = this.#api.editor;
				const lineHeight = this.#editor.getOption(EditorOption.lineHeight);
				const rows = node.childElementCount;
				if (node.dataset.wrap === "off") return rows * lineHeight;
				const host = this.#editor.getContainerDomNode();
				node.style.position = "absolute";
				node.style.visibility = "hidden";
				node.style.width = `${String(this.#editor.getLayoutInfo().contentWidth)}px`;
				host.append(node);
				const height = node.offsetHeight;
				node.remove();
				node.style.position = "";
				node.style.visibility = "";
				node.style.width = "";
				return Math.max(rows * lineHeight, Math.round(height / lineHeight) * lineHeight);
			}
			#addWidget(block, index, lineCount) {
				const node = document.createElement("div");
				node.className = "cui-review-actions";
				const layout = this.#editor.getLayoutInfo();
				node.style.width = `${String(layout.contentWidth - layout.verticalScrollbarWidth)}px`;
				const group = document.createElement("span");
				group.className = "cui-review-buttons";
				const button = (label, kind, run) => {
					const element = document.createElement("button");
					element.type = "button";
					element.className = "cui-review-button";
					element.dataset.kind = kind;
					element.textContent = label;
					element.addEventListener("mousedown", (event) => {
						event.preventDefault();
						event.stopPropagation();
					});
					element.addEventListener("click", (event) => {
						event.preventDefault();
						run(index);
					});
					return element;
				};
				group.append(button(this.#options.acceptLabel, "accept", this.#options.onAccept), button(this.#options.rejectLabel, "reject", this.#options.onReject));
				node.append(group);
				const anchor = anchorOf(block, lineCount);
				const { ABOVE, BELOW } = this.#api.editor.ContentWidgetPositionPreference;
				const widget = {
					getId: () => `dsh-cursor-edit-ui.review.${String(index)}`,
					getDomNode: () => node,
					getPosition: () => ({
						position: {
							lineNumber: anchor.lineNumber,
							column: 1
						},
						preference: anchor.above ? [ABOVE, BELOW] : [BELOW]
					})
				};
				this.#editor.addContentWidget(widget);
				this.#widgets.push(widget);
			}
		};
		// src/client/review/line-diff.ts
		/** 编辑距离超过它就不再细分，中间整段算一块：避免大文件整篇重写时卡住界面。 */
		const MAX_EDITS = 2e3;
		/** Monaco 口径的行：按 `\n` 切开、去掉行尾 `\r`；以换行结尾的文本最后多一个空行。 */
		function toLines(text) {
			return text.split("\n").map((line) => line.endsWith("\r") ? line.slice(0, -1) : line);
		}
		function sameLines(a, b) {
			return a.length === b.length && a.every((line, index) => line === b[index]);
		}
		/** Myers 差分，返回两边相同行的下标对（升序）；超过上限时返回 `undefined`。 */
		function matches(a, b) {
			const n = a.length;
			const m = b.length;
			const trace = [];
			let v = /* @__PURE__ */ new Int32Array(3);
			let found = -1;
			for (let d = 0; d <= Math.min(n + m, MAX_EDITS); d += 1) {
				const next = new Int32Array(2 * d + 3);
				const at = (k) => v[k + d] ?? 0;
				for (let k = -d; k <= d; k += 2) {
					let x = k === -d || k !== d && at(k - 1) < at(k + 1) ? at(k + 1) : at(k - 1) + 1;
					let y = x - k;
					while (x < n && y < m && a[x] === b[y]) {
						x += 1;
						y += 1;
					}
					next[k + d + 1] = x;
					if (x >= n && y >= m) {
						found = d;
						break;
					}
				}
				trace.push(next);
				v = next;
				if (found >= 0) break;
			}
			if (found < 0) return void 0;
			const pairs = [];
			let x = n;
			let y = m;
			for (let d = found; d > 0; d -= 1) {
				const prev = trace[d - 1];
				const at = (k) => prev[k + d] ?? 0;
				const k = x - y;
				const prevK = k === -d || k !== d && at(k - 1) < at(k + 1) ? k + 1 : k - 1;
				const prevX = at(prevK);
				const prevY = prevX - prevK;
				while (x > prevX && y > prevY) {
					x -= 1;
					y -= 1;
					pairs.push([x, y]);
				}
				x = prevX;
				y = prevY;
			}
			while (x > 0 && y > 0) {
				x -= 1;
				y -= 1;
				pairs.push([x, y]);
			}
			return pairs.reverse();
		}
		/** 基线与当前内容的行级差异，按位置排好的改动块；相邻的增删合成一块。 */
		function diffBlocks(base, current) {
			let prefix = 0;
			const limit = Math.min(base.length, current.length);
			while (prefix < limit && base[prefix] === current[prefix]) prefix += 1;
			let suffix = 0;
			while (suffix < limit - prefix && base[base.length - 1 - suffix] === current[current.length - 1 - suffix]) suffix += 1;
			const a = base.slice(prefix, base.length - suffix);
			const b = current.slice(prefix, current.length - suffix);
			const pairs = matches(a, b) ?? [];
			const blocks = [];
			let i = 0;
			let j = 0;
			for (const [mi, mj] of [...pairs, [a.length, b.length]]) {
				if (mi > i || mj > j) blocks.push({
					baseStart: prefix + i,
					baseLines: a.slice(i, mi),
					start: prefix + j,
					count: mj - j
				});
				i = mi + 1;
				j = mj + 1;
			}
			return blocks;
		}
		/** 汇总所有改动块的新增与删除行数。 */
		function diffStats(blocks) {
			let added = 0;
			let deleted = 0;
			for (const block of blocks) {
				added += block.count;
				deleted += block.baseLines.length;
			}
			return {
				added,
				deleted
			};
		}
		// src/client/review/blocks.ts
		/** 接受：把这一块的现状写进基线，标记随之消失。 */
		function acceptBlock(base, current, block) {
			return [
				...base.slice(0, block.baseStart),
				...current.slice(block.start, block.start + block.count),
				...base.slice(block.baseStart + block.baseLines.length)
			];
		}
		/** 拒绝：把当前内容里的这一块换回基线的行。 */
		function rejectBlock(current, block) {
			return [
				...current.slice(0, block.start),
				...block.baseLines,
				...current.slice(block.start + block.count)
			];
		}
		/** 编辑区间 `[from, to)`（改动前的行号）是否碰到这一块。只删行的块夹在两行之间，编辑跨过那道缝才算。 */
		function touches(block, from, to) {
			const end = block.start + block.count;
			if (to > from) return block.count > 0 ? from < end && block.start < to : from < block.start && block.start < to;
			return block.count > 0 ? block.start < from && from < end : block.start === from;
		}
		/** 改动前内容里的一道行缝在基线里的位置；只删行的块正好落在缝上时，`before` 决定它算在缝前还是缝后。 */
		function toBase(blocks, at, before) {
			let offset = 0;
			for (const block of blocks) {
				const end = block.start + block.count;
				if (block.count > 0 ? end <= at : block.start < at || block.start === at && before(block)) offset += block.baseLines.length - block.count;
			}
			return at + offset;
		}
		/**
		* 用户自己改字：碰到的块视为已接受，块外的修改同步进基线，都不再显示成改动。
		* @param before 这次编辑之前的内容
		* @param after 这次编辑之后的内容
		* @returns 新基线
		*/
		function absorbEdit(base, before, after) {
			const limit = Math.min(before.length, after.length);
			let prefix = 0;
			while (prefix < limit && before[prefix] === after[prefix]) prefix += 1;
			let suffix = 0;
			while (suffix < limit - prefix && before[before.length - 1 - suffix] === after[after.length - 1 - suffix]) suffix += 1;
			if (prefix === before.length && prefix === after.length) return [...base];
			const blocks = diffBlocks(base, before);
			const editEnd = before.length - suffix;
			const touched = new Set(blocks.filter((block) => touches(block, prefix, editEnd)));
			let from = prefix;
			let to = editEnd;
			for (const block of touched) {
				from = Math.min(from, block.start);
				to = Math.max(to, block.start + block.count);
			}
			const baseFrom = toBase(blocks, from, (block) => !touched.has(block));
			const baseTo = toBase(blocks, to, (block) => touched.has(block));
			const delta = after.length - before.length;
			return [
				...base.slice(0, baseFrom),
				...after.slice(from, to + delta),
				...base.slice(baseTo)
			];
		}
		// src/client/review/controller.ts
		const EMPTY = {
			key: void 0,
			count: 0
		};
		/**
		* 当前标签的审改动：基线与正文做行级差异得到块，交给 `BlockView` 画；
		* 接受改基线，拒绝改正文并带版本保存，用户在块里改字等于接受。
		*/
		var ReviewController = class {
			#deps;
			#listeners = /* @__PURE__ */ new Set();
			#snapshot = EMPTY;
			#editor;
			#view;
			#key;
			#model;
			#lines = [];
			#blocks = [];
			#pendingJumpKey;
			#writing = false;
			#saving = Promise.resolve();
			constructor(deps) {
				this.#deps = deps;
			}
			getSnapshot = () => this.#snapshot;
			subscribe = (listener) => {
				this.#listeners.add(listener);
				return () => {
					this.#listeners.delete(listener);
				};
			};
			attach = (editor, api) => {
				const { t } = this.#deps;
				this.#editor = editor;
				const view = new BlockView(editor, api, {
					acceptLabel: t("review.accept"),
					rejectLabel: t("review.reject"),
					onAccept: (index) => {
						this.accept(index);
					},
					onReject: (index) => {
						this.reject(index);
					}
				});
				this.#view = view;
				let content;
				const bind = () => {
					content?.dispose();
					const model = editor.getModel() ?? void 0;
					this.#model = model;
					this.#key = model === void 0 ? void 0 : this.#keyOf(model);
					content = model?.onDidChangeContent(() => {
						this.#onContent();
					});
					this.#refresh();
					if (this.#pendingJumpKey !== void 0 && this.#key === this.#pendingJumpKey) {
						this.#pendingJumpKey = void 0;
						this.#jumpFirst();
					}
				};
				const { EditorOption } = api.editor;
				const disposables = [
					editor.onDidChangeModel(bind),
					editor.onDidLayoutChange(() => {
						view.show(this.#blocks, true);
					}),
					editor.onDidChangeConfiguration((event) => {
						if (event.hasChanged(EditorOption.wordWrap) || event.hasChanged(EditorOption.fontInfo)) view.show(this.#blocks, true);
					})
				];
				const stopPending = this.#deps.pending.subscribe(() => {
					this.#refresh();
				});
				bind();
				return () => {
					stopPending();
					for (const disposable of disposables) disposable.dispose();
					content?.dispose();
					view.clear();
					this.#editor = void 0;
					this.#view = void 0;
					this.#model = void 0;
					this.#key = void 0;
					this.#blocks = [];
					this.#publish(EMPTY);
				};
			};
			accept(index) {
				const target = this.#target();
				const block = this.#blocks[index];
				if (target === void 0 || block === void 0) return;
				this.#setBase(target, acceptBlock(target.base, this.#lines, block));
			}
			acceptAll() {
				const target = this.#target();
				if (target !== void 0) this.#deps.pending.drop(target.sessionId, target.path);
			}
			reject(index) {
				const block = this.#blocks[index];
				return block === void 0 ? Promise.resolve() : this.#write(rejectBlock(this.#lines, block));
			}
			rejectAll() {
				const target = this.#target();
				return target === void 0 ? Promise.resolve() : this.#write(target.base);
			}
			/** 跳到第一处改动（从待审文件列表点进文件时调用；若 model 尚未切入则等切入后立即跳）。 */
			goFirst(key) {
				if (key !== void 0 && (this.#editor === void 0 || this.#key !== key)) {
					this.#pendingJumpKey = key;
					return;
				}
				this.#pendingJumpKey = void 0;
				this.#jumpFirst();
			}
			#jumpFirst() {
				const editor = this.#editor;
				const model = this.#model;
				const first = this.#blocks[0];
				if (editor === void 0 || model === void 0 || first === void 0) return;
				const target = anchorOf(first, model.getLineCount()).lineNumber;
				editor.setPosition({
					lineNumber: target,
					column: 1
				});
				editor.revealLineInCenter(target);
				editor.focus();
			}
			/** 跳到光标后（`step` 1）或光标前（-1）的一处改动，到头了绕回。 */
			go(step) {
				const editor = this.#editor;
				const model = this.#model;
				if (editor === void 0 || model === void 0 || this.#blocks.length === 0) return;
				const lineCount = model.getLineCount();
				const lines = this.#blocks.map((block) => anchorOf(block, lineCount).lineNumber);
				const cursor = editor.getPosition()?.lineNumber ?? 0;
				const target = step > 0 ? lines.find((line) => line > cursor) ?? lines[0] : lines.findLast((line) => line < cursor) ?? lines.at(-1);
				if (target === void 0) return;
				editor.setPosition({
					lineNumber: target,
					column: 1
				});
				editor.revealLineInCenter(target);
				editor.focus();
			}
			#keyOf(model) {
				return this.#deps.tabs.getSnapshot().tabs.find((tab) => this.#deps.documents.model(tab.key) === model)?.key;
			}
			#target() {
				const key = this.#key;
				const state = key === void 0 ? void 0 : this.#deps.documents.state(key);
				if (key === void 0 || state === void 0) return void 0;
				const base = this.#deps.pending.base(state.sessionId, state.path);
				return base === void 0 ? void 0 : {
					key,
					sessionId: state.sessionId,
					path: state.path,
					base
				};
			}
			#setBase(target, base) {
				const current = this.#model?.getLinesContent() ?? [];
				if (sameLines(base, current)) this.#deps.pending.drop(target.sessionId, target.path);
				else this.#deps.pending.set(target.sessionId, target.path, base, current);
			}
			#refresh() {
				const target = this.#target();
				const model = this.#model;
				if (target === void 0 || model === void 0) {
					this.#blocks = [];
					this.#view?.clear();
					this.#publish(this.#key === void 0 ? EMPTY : {
						key: this.#key,
						count: 0
					});
					return;
				}
				const lines = model.getLinesContent();
				const blocks = diffBlocks(target.base, lines);
				if (blocks.length === 0) {
					this.#deps.pending.drop(target.sessionId, target.path);
					return;
				}
				this.#deps.pending.syncCurrent(target.sessionId, target.path, lines, this.#deps.documents.state(target.key)?.version);
				this.#lines = lines;
				this.#blocks = blocks;
				this.#view?.show(blocks);
				this.#publish({
					key: target.key,
					count: blocks.length
				});
			}
			/** 载入磁盘内容、我们自己的拒绝只重算；用户的编辑先并进基线。 */
			#onContent() {
				const target = this.#target();
				const model = this.#model;
				if (target === void 0 || model === void 0) return;
				if (this.#writing || this.#deps.documents.isApplyingDisk(target.key)) {
					this.#refresh();
					return;
				}
				this.#setBase(target, absorbEdit(target.base, this.#lines, model.getLinesContent()));
			}
			/** 把已打开 model 的正文换成 `lines`（一步可撤销），再带版本保存；版本冲突时重读磁盘、重算块并提示。 */
			writeModel(key, sessionId, path, model, lines) {
				this.#writing = true;
				try {
					model.pushStackElement();
					applyText(model, lines.join(model.getEOL()));
					model.pushStackElement();
				} finally {
					this.#writing = false;
				}
				if (sameLines(this.#deps.pending.base(sessionId, path) ?? [], model.getLinesContent())) this.#deps.pending.drop(sessionId, path);
				const { documents, t } = this.#deps;
				this.#saving = this.#saving.then(async () => {
					if (await this.#deps.save(key) !== void 0) return;
					if (documents.state(key)?.conflict?.kind !== "stale") return;
					documents.discardLocal(key);
					await this.#deps.reload(sessionId, path);
					documents.update(key, { message: t("review.conflict") });
				}).catch(() => void 0);
				return this.#saving;
			}
			/** 把正文换成 `lines`（一步可撤销），再带版本保存；版本冲突时重读磁盘、重算块并提示。 */
			#write(lines) {
				const target = this.#target();
				const model = this.#model;
				if (target === void 0 || model === void 0) return Promise.resolve();
				return this.writeModel(target.key, target.sessionId, target.path, model, lines);
			}
			#publish(snapshot) {
				if (snapshot.key === this.#snapshot.key && snapshot.count === this.#snapshot.count) return;
				this.#snapshot = snapshot;
				for (const listener of this.#listeners) listener();
			}
		};
		// src/client/review/baseline.ts
		function stripCr(line) {
			return line.endsWith("\r") ? line.slice(0, -1) : line;
		}
		/**
		* 从轮末内容反向套用本轮的 hunk，还原本轮开始时的内容（Monaco 口径的行）。
		* dsh 比较前把两侧都补成以换行结尾，hunk 里没有末尾空行；还原后沿用轮末的末尾换行。
		* 退化为整文件替换（`coarse`）时 hunk 本身就带全部旧行，同样适用。
		* @returns 轮末内容与 hunk 对不上（文件已被再次改动）时为 `undefined`。
		*/
		function restoreBaseline(endText, hunks) {
			const trailing = endText.endsWith("\n");
			const lines = endText === "" ? [] : toLines(trailing ? endText.slice(0, -1) : endText);
			const ordered = [...hunks].sort((a, b) => b.newStart - a.newStart);
			for (const hunk of ordered) {
				const at = Math.min(Math.max(0, hunk.newStart - 1), lines.length);
				const after = hunk.lines.filter((line) => !line.startsWith("-")).map((line) => stripCr(line.slice(1)));
				const before = hunk.lines.filter((line) => !line.startsWith("+")).map((line) => stripCr(line.slice(1)));
				if (after.length !== hunk.newLines) return void 0;
				if (after.some((line, index) => lines[at + index] !== line)) return void 0;
				lines.splice(at, after.length, ...before);
			}
			return trailing ? [...lines, ""] : lines.length === 0 ? [""] : lines;
		}
		// src/client/review/intake.ts
		/** 一轮最多取这么多个文件的对比；写作场景一轮改的文件很少，防的是整仓库格式化这类轮次。 */
		const MAX_FILES = 50;
		/**
		* 每轮结束时把本轮改过的文本文件记成待审：取 dsh 的逐文件 hunk，从磁盘上的轮末内容反向还原基线。
		* 只收插件启动之后结束的轮次：更早的轮次（刷新、重启前）按产品定义视为已接受。
		* 同一会话的轮次按序处理，多轮合并时最早那轮的基线先落下。
		*/
		var TurnIntake = class {
			#deps;
			#since;
			#seen = /* @__PURE__ */ new Set();
			#queues = /* @__PURE__ */ new Map();
			constructor(deps, since) {
				this.#deps = deps;
				this.#since = since;
			}
			/** @returns 处理完成的 Promise；旧轮次或已处理过的轮次为 `undefined`。 */
			report(changes) {
				const key = `${changes.sessionId}\u0000${String(changes.seq)}`;
				if (changes.time < this.#since || this.#seen.has(key)) return void 0;
				this.#seen.add(key);
				const task = (this.#queues.get(changes.sessionId) ?? Promise.resolve()).then(() => this.#take(changes)).catch((error) => {
					this.#deps.logger.warn("dsh-cursor-edit-ui: 读取第 %s 号轮次改动失败：%s", changes.seq, error instanceof Error ? error.message : String(error));
				});
				this.#queues.set(changes.sessionId, task);
				return task;
			}
			async #take({ sessionId, seq }) {
				const deps = this.#deps;
				const summary = await deps.getJson(summaryUrl(sessionId, seq));
				if (!isChangesSummary(summary)) return;
				const cwd = deps.cwd(sessionId);
				const files = summary.files.slice(0, MAX_FILES);
				for (const [index, file] of files.entries()) {
					if (file.binary === true || file.oversized === true) continue;
					const diff = await deps.getJson(diffUrl(sessionId, seq, index));
					if (!isFileDiff(diff) || diff.kind !== "text" || !diff.after || diff.hunks.length === 0) continue;
					const outcome = await deps.read(sessionId, joinRoot(cwd, file.path), new AbortController().signal);
					if (!outcome.ok) continue;
					const base = restoreBaseline(outcome.text, diff.hunks);
					if (base === void 0) {
						deps.logger.info("dsh-cursor-edit-ui: %s 已在轮次结束后再次改动，跳过审改动", outcome.absolutePath);
						continue;
					}
					const current = toLines(outcome.text);
					if (!sameLines(base, current)) deps.pending.offer(sessionId, outcome.absolutePath, base, {
						current,
						version: outcome.version,
						eol: outcome.text.includes("\r\n") ? "\r\n" : "\n"
					});
				}
			}
		};
		// src/client/review/pending.ts
		/** Windows 路径不分大小写、分隔符两种都有；dsh 摘要与读盘返回的写法未必一致。 */
		function pathKey(path) {
			const slashed = path.replaceAll("\\", "/");
			return /^[A-Za-z]:\//u.test(slashed) || slashed.startsWith("//") ? slashed.toLowerCase() : slashed;
		}
		function entryKey(sessionId, path) {
			return `${sessionId}\u0000${pathKey(path)}`;
		}
		const EMPTY_LIST = [];
		function buildItem(sessionId, path, base, current, version, eol) {
			const { added, deleted } = diffStats(diffBlocks(base, current));
			return {
				sessionId,
				path,
				base,
				current,
				version,
				eol,
				added,
				deleted
			};
		}
		/**
		* 待审文件的基线（改动前的内容）与当前内容，按会话与绝对路径存在内存里。
		* 刷新、重启即丢，按产品定义等于全部接受；正文不动。
		*/
		var PendingReviews = class {
			#entries = /* @__PURE__ */ new Map();
			#sessionCache = /* @__PURE__ */ new Map();
			#listeners = /* @__PURE__ */ new Set();
			subscribe = (listener) => {
				this.#listeners.add(listener);
				return () => {
					this.#listeners.delete(listener);
				};
			};
			base(sessionId, path) {
				return this.#entries.get(entryKey(sessionId, path))?.base;
			}
			entry(sessionId, path) {
				return this.#entries.get(entryKey(sessionId, path));
			}
			listSession(sessionId) {
				const cached = this.#sessionCache.get(sessionId);
				if (cached !== void 0) return cached;
				const items = [];
				for (const item of this.#entries.values()) if (item.sessionId === sessionId) items.push(item);
				const result = items.length === 0 ? EMPTY_LIST : items;
				this.#sessionCache.set(sessionId, result);
				return result;
			}
			/** 新一轮的基线。已有未审完的基线就保留原基线并更新当前内容：连续多轮合并，基线是最早那轮开始前的内容。 */
			offer(sessionId, path, base, extra) {
				const key = entryKey(sessionId, path);
				const existing = this.#entries.get(key);
				const keptBase = existing?.base ?? base;
				const current = extra?.current ?? existing?.current ?? keptBase;
				if (extra?.current !== void 0 && sameLines(keptBase, current)) {
					if (this.#entries.delete(key)) this.#emit();
					return;
				}
				const version = extra?.version ?? existing?.version ?? "";
				const eol = extra?.eol ?? existing?.eol ?? "\n";
				const resolvedPath = existing?.path ?? path;
				this.#entries.set(key, buildItem(sessionId, resolvedPath, keptBase, current, version, eol));
				this.#emit();
			}
			set(sessionId, path, base, current) {
				const key = entryKey(sessionId, path);
				const existing = this.#entries.get(key);
				const nextCurrent = current ?? existing?.current ?? base;
				if (current !== void 0 && sameLines(base, nextCurrent)) {
					if (this.#entries.delete(key)) this.#emit();
					return;
				}
				this.#entries.set(key, buildItem(sessionId, existing?.path ?? path, base, nextCurrent, existing?.version ?? "", existing?.eol ?? "\n"));
				this.#emit();
			}
			syncCurrent(sessionId, path, current, version) {
				const key = entryKey(sessionId, path);
				const existing = this.#entries.get(key);
				if (existing === void 0) return;
				const nextVersion = version ?? existing.version;
				if (sameLines(existing.base, current)) {
					this.#entries.delete(key);
					this.#emit();
					return;
				}
				if (sameLines(existing.current, current) && existing.version === nextVersion) return;
				this.#entries.set(key, buildItem(sessionId, existing.path, existing.base, current, nextVersion, existing.eol));
				this.#emit();
			}
			drop(sessionId, path) {
				if (this.#entries.delete(entryKey(sessionId, path))) this.#emit();
			}
			dropSession(sessionId) {
				let changed = false;
				for (const [key, entry] of this.#entries) {
					if (entry.sessionId !== sessionId) continue;
					this.#entries.delete(key);
					changed = true;
				}
				if (changed) this.#emit();
			}
			/** 会话没了：它的待审全部视为已接受。 */
			retainSessions(alive) {
				let changed = false;
				for (const [key, entry] of this.#entries) {
					if (alive(entry.sessionId)) continue;
					this.#entries.delete(key);
					changed = true;
				}
				if (changed) this.#emit();
			}
			#emit() {
				this.#sessionCache.clear();
				for (const listener of this.#listeners) listener();
			}
		};
		// src/client/review/ReviewBar.tsx
		/** 路径行右侧待审操作：「n 处改动 · 上一处 · 下一处」+「全部接受」「全部拒绝」胶囊按钮；当前标签没有待审时不出现。 */
		function createReviewBar(controller, t) {
			return function ReviewBar({ active }) {
				const snapshot = (0, react.useSyncExternalStore)(controller.subscribe, controller.getSnapshot, controller.getSnapshot);
				if (active === void 0 || snapshot.key !== active || snapshot.count === 0) return null;
				const navActions = [[
					"prev",
					t("review.prev"),
					() => {
						controller.go(-1);
					}
				], [
					"next",
					t("review.next"),
					() => {
						controller.go(1);
					}
				]];
				const bulkActions = [[
					"accept-all",
					t("review.acceptAll"),
					() => {
						controller.acceptAll();
					}
				], [
					"reject-all",
					t("review.rejectAll"),
					() => {
						controller.rejectAll();
					}
				]];
				return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "cui-review-bar",
					role: "toolbar",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "cui-review-count",
							children: t("review.count", { n: snapshot.count })
						}),
						navActions.map(([action, label, run]) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: "cui-review-item",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "cui-review-dot",
								"aria-hidden": "true",
								children: "·"
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "cui-review-link",
								"data-action": action,
								onClick: run,
								children: label
							})]
						}, action)),
						bulkActions.map(([action, label, run]) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "cui-review-pill",
							"data-action": action,
							onClick: run,
							children: label
						}, action))
					]
				});
			};
		}
		// src/client/review/ReviewDock.tsx
		/**
		* 对话输入框正上方的待审文件栏（挂在 `conversation.input.dock`）：
		* 列出当前会话所有待审文件与增删行数，支持点击打开定位、单文件接受/拒绝、全部接受/拒绝。
		*/
		function createReviewDock(deps) {
			return function CreatorReviewDock({ sessionId: slotSessionId, useSessions }) {
				const activeSession = (0, react.useSyncExternalStore)(deps.session.subscribe, deps.session.getSnapshot, deps.session.getSnapshot);
				const sessionId = slotSessionId ?? activeSession;
				const slotCwd = useSessions?.((snapshot) => sessionId === void 0 ? void 0 : snapshot.byId[sessionId]?.cwd);
				const readItems = () => sessionId === void 0 ? deps.pending.listSession("") : deps.pending.listSession(sessionId);
				const items = (0, react.useSyncExternalStore)(deps.pending.subscribe, readItems, readItems);
				const [expanded, setExpanded] = (0, react.useState)(true);
				if (sessionId === void 0 || items.length === 0) return null;
				let totalAdded = 0;
				let totalDeleted = 0;
				for (const item of items) {
					totalAdded += item.added;
					totalDeleted += item.deleted;
				}
				const root = slotCwd ?? deps.cwd(sessionId);
				return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "cui-review-dock-wrap",
					"data-review-dock": "true",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "cui-review-dock",
						"data-expanded": expanded ? "true" : "false",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "cui-review-dock-head",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
								type: "button",
								className: "cui-review-dock-toggle",
								"aria-expanded": expanded,
								onClick: () => {
									setExpanded((prev) => !prev);
								},
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: "cui-review-dock-chevron",
										"aria-hidden": "true",
										children: expanded ? "▾" : "▸"
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: "cui-review-dock-title",
										children: deps.t("review.files", { n: items.length })
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
										className: "cui-review-dock-stats",
										children: [totalAdded > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
											className: "cui-review-stat-add",
											children: ["+", totalAdded]
										}) : null, totalDeleted > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
											className: "cui-review-stat-del",
											children: ["-", totalDeleted]
										}) : null]
									})
								]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "cui-review-dock-bulk",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: "cui-review-pill",
									"data-action": "dock-accept-all",
									onClick: () => {
										deps.actions.acceptSession(sessionId);
									},
									children: deps.t("review.acceptAll")
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: "cui-review-pill",
									"data-action": "dock-reject-all",
									onClick: () => {
										deps.actions.rejectSession(sessionId);
									},
									children: deps.t("review.rejectAll")
								})]
							})]
						}), !expanded ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "cui-review-dock-list",
							role: "list",
							children: items.map((item) => {
								const { name, dir, relative } = splitDisplayPath(root, item.path);
								return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "cui-review-dock-row",
									role: "listitem",
									"data-path": relative,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
										type: "button",
										className: "cui-review-dock-file",
										title: item.path,
										onClick: () => {
											deps.actions.openForReview(sessionId, item.path);
										},
										children: [
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)(EntryIcon, {
												name,
												type: "file",
												expanded: false
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: "cui-review-dock-name",
												children: name
											}),
											dir === "" ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: "cui-review-dock-dir",
												children: dir
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
												className: "cui-review-dock-stats",
												children: [item.added > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
													className: "cui-review-stat-add",
													children: ["+", item.added]
												}) : null, item.deleted > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
													className: "cui-review-stat-del",
													children: ["-", item.deleted]
												}) : null]
											})
										]
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: "cui-review-dock-row-actions",
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
											type: "button",
											className: "cui-review-pill cui-review-dock-btn",
											"data-action": "dock-accept-file",
											onClick: () => {
												deps.actions.acceptFile(sessionId, item.path);
											},
											children: deps.t("review.accept")
										}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
											type: "button",
											className: "cui-review-pill cui-review-dock-btn",
											"data-action": "dock-reject-file",
											onClick: () => {
												deps.actions.rejectFile(sessionId, item.path);
											},
											children: deps.t("review.reject")
										})]
									})]
								}, item.path);
							})
						})]
					})
				});
			};
		}
		// src/client/review/feature.ts
		/** 审改动：每轮结束收下改过的文件、在输入框上方列出待审文件、在编辑器里逐块接受 / 拒绝。 */
		var ReviewFeature = class {
			pending = new PendingReviews();
			controller;
			actions;
			Bar;
			Dock;
			#deps;
			#intake;
			constructor(deps) {
				this.#deps = deps;
				this.controller = new ReviewController({
					pending: this.pending,
					documents: deps.documents,
					tabs: deps.tabs,
					save: deps.save,
					reload: deps.openFile,
					t: deps.t
				});
				this.actions = new ReviewActions({
					pending: this.pending,
					documents: deps.documents,
					tabs: deps.tabs,
					write: deps.write,
					save: deps.save,
					writeModel: (key, sessionId, path, model, lines) => this.controller.writeModel(key, sessionId, path, model, lines),
					openFile: deps.openFile,
					ensureCreator: () => {
						if (deps.layout.getSnapshot().mode !== "creator") deps.layout.setMode("creator");
					},
					goFirst: (key) => {
						this.controller.goFirst(key);
					},
					t: deps.t
				});
				const cwd = (sessionId) => this.#sessions()?.list.getSnapshot().byId[sessionId]?.cwd ?? deps.tabs.getSnapshot().cwd;
				this.Bar = createReviewBar(this.controller, deps.t);
				this.Dock = createReviewDock({
					pending: this.pending,
					actions: this.actions,
					session: deps.session,
					cwd,
					t: deps.t
				});
				this.#intake = new TurnIntake({
					getJson: (url) => getJson(url),
					read: deps.read,
					cwd,
					pending: this.pending,
					logger: deps.platform.logger
				}, Date.now());
			}
			attach = (editor, api) => this.controller.attach(editor, api);
			register() {
				const { platform } = this.#deps;
				platform.inject(["uiConversation"], (scope) => {
					const ui = scope.uiConversation;
					scope.effect(() => ui.events.register(turnChangesDefinition), "dsh-cursor-edit-ui: turn changes definition");
				});
				const ChangesTail = createChangesTail((changes) => {
					this.#intake.report(changes);
				});
				platform.effect(() => platform.slots.inject("conversation.chat.turnTail", () => platform.slots.register({
					name: "conversation.chat.turnTail",
					id: "dsh-cursor-edit-ui/review-changes"
				}, ChangesTail)), "dsh-cursor-edit-ui: turn changes sentinel");
				platform.effect(() => platform.slots.inject("conversation.input.dock", () => platform.slots.register({
					name: "conversation.input.dock",
					id: "dsh-cursor-edit-ui/review-dock",
					order: 20
				}, this.Dock)), "dsh-cursor-edit-ui: review dock");
				platform.effect(() => this.#followSessions(), "dsh-cursor-edit-ui: drop reviews of removed sessions");
			}
			#sessions() {
				return this.#deps.platform.get("sessions");
			}
			/** 会话被移除：它的待审视为已接受。 */
			#followSessions() {
				const list = this.#sessions()?.list;
				if (list?.subscribe === void 0) return () => {};
				return list.subscribe(() => {
					const snapshot = list.getSnapshot();
					if (snapshot.phase === "ready") this.pending.retainSessions((sessionId) => snapshot.byId[sessionId] !== void 0);
				});
			}
		};
		// src/client/settings/config-form.ts
		/**
		* dsh `configForms` 服务的外观（`@deepseek-ai/dsh-client-ui-settings` 0.2.2-rc.5）。
		*
		* 后台导出的 `Config` 由 dsh 设置服务按本插件的 profile 条目 id 描述成一个命名空间；
		* 浏览器端 `configForms.get(id)` 拿到同一份值的镜像，dsh 广播 `settings/document-updated`
		* 或写入被接受时镜像刷新、`subscribe` 回调。
		*/
		/** 已就绪时立即推一次，之后每次值更新再推；还没读到值时界面保持默认。 */
		function bindEditorConfig(form, apply) {
			const sync = () => {
				const snapshot = form.getSnapshot();
				if (snapshot.status === "ready") apply(decodeEditorConfig(snapshot.value));
			};
			const stop = form.subscribe(sync);
			sync();
			return stop;
		}
		/** 热停用 / 卸载时把插件页设置写回默认；未就绪或只读时不动。 */
		function resetEditorConfig(form) {
			const snapshot = form.getSnapshot();
			if (snapshot.status !== "ready" || !snapshot.writable) return Promise.resolve(false);
			if (sameEditorConfig(decodeEditorConfig(snapshot.value), DEFAULT_EDITOR_CONFIG)) return Promise.resolve(true);
			return form.mutate(EDITOR_CONFIG_FIELDS.map((field) => ({
				op: "set",
				path: [field],
				value: DEFAULT_EDITOR_CONFIG[field]
			})), snapshot.revision);
		}
		// src/client/settings/settings-draft.ts
		/** 插件页表单：dsh 插件页的约定是改动只暂存，点保存才写，离开页面丢弃草稿。 */
		var SettingsDraft = class {
			#form;
			#edits = {};
			#saving = false;
			#failed = false;
			#snapshot;
			#listeners = /* @__PURE__ */ new Set();
			#unsubscribe;
			constructor(form) {
				this.#form = form;
				this.#snapshot = this.#derive();
				this.#unsubscribe = form.subscribe(() => {
					this.#publish();
				});
			}
			getSnapshot = () => this.#snapshot;
			subscribe = (listener) => {
				this.#listeners.add(listener);
				return () => {
					this.#listeners.delete(listener);
				};
			};
			edit(field, value) {
				this.#edits = {
					...this.#edits,
					[field]: value
				};
				this.#failed = false;
				this.#publish();
			}
			discard() {
				this.#edits = {};
				this.#failed = false;
				this.#publish();
			}
			async save() {
				const state = this.#snapshot;
				if (this.#saving || !state.dirty || state.status !== "ready" || !state.writable) return;
				const ops = EDITOR_CONFIG_FIELDS.filter((field) => state.draft[field] !== state.value[field]).map((field) => ({
					op: "set",
					path: [field],
					value: state.draft[field]
				}));
				this.#saving = true;
				this.#failed = false;
				this.#publish();
				let accepted = false;
				try {
					accepted = await this.#form.mutate(ops, this.#form.getSnapshot().revision);
				} catch {
					accepted = false;
				}
				this.#saving = false;
				if (accepted) this.#edits = {};
				else this.#failed = true;
				this.#publish();
			}
			dispose() {
				this.#unsubscribe();
				this.#listeners.clear();
			}
			#derive() {
				const form = this.#form.getSnapshot();
				const value = decodeEditorConfig(form.value);
				const draft = {
					...value,
					...this.#edits
				};
				return {
					status: form.status,
					writable: form.writable,
					value,
					draft,
					dirty: EDITOR_CONFIG_FIELDS.some((field) => draft[field] !== value[field]),
					saving: this.#saving,
					failed: this.#failed
				};
			}
			#publish() {
				this.#snapshot = this.#derive();
				for (const listener of this.#listeners) listener();
			}
		};
		// src/client/settings/SettingsPage.tsx
		function createSettingsPage(draft, t) {
			return function CreatorSettingsPage(props) {
				const state = (0, react.useSyncExternalStore)(draft.subscribe, draft.getSnapshot, draft.getSnapshot);
				(0, react.useEffect)(() => () => {
					draft.discard();
				}, []);
				if (props.view === "summary") return t("settings.summary");
				if (state.status !== "ready") return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
					className: "cui-settings-note",
					children: t(state.status === "loading" ? "settings.loading" : "settings.unavailable")
				});
				const locked = !state.writable || state.saving;
				return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("form", {
					className: "cui-settings",
					onSubmit: (event) => {
						event.preventDefault();
						draft.save();
					},
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", {
							className: "cui-settings-title",
							children: t("settings.title")
						}),
						EDITOR_CONFIG_FIELDS.map((field) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
							className: "cui-settings-row",
							"data-field": field,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								type: "checkbox",
								className: "cui-settings-check",
								checked: state.draft[field],
								disabled: locked,
								onChange: (event) => {
									draft.edit(field, event.currentTarget.checked);
								}
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								className: "cui-settings-text",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "cui-settings-label",
									children: t(`settings.${field}`)
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "cui-settings-hint",
									children: t(`settings.${field}.hint`)
								})]
							})]
						}, field)),
						state.writable ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: "cui-settings-note",
							children: t("settings.readOnly")
						}),
						state.failed ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: "cui-settings-error",
							role: "alert",
							children: t("settings.saveFailed")
						}) : null,
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "cui-settings-actions",
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "submit",
								className: "dce-action cui-settings-save",
								disabled: locked || !state.dirty,
								children: t(state.saving ? "settings.saving" : "settings.save")
							})
						})
					]
				});
			};
		}
		// src/client/shell/close-guard.ts
		/** 关标签先写出；失败或冲突则不关。不问「保存 / 不保存」。 */
		var CloseGuard = class {
			#deps;
			#generation = 0;
			#busy = false;
			constructor(deps) {
				this.#deps = deps;
			}
			async request(key) {
				await this.requestMany([key]);
			}
			async requestMany(keys) {
				if (this.#busy || keys.length === 0) return;
				this.#busy = true;
				const generation = this.#generation;
				try {
					for (const key of keys) {
						if (generation !== this.#generation) return;
						if (this.#deps.documents.state(key)?.dirty === true) {
							const version = await this.#deps.save(key);
							if (generation !== this.#generation) return;
							const now = this.#deps.documents.state(key);
							if (version === void 0 && now !== void 0 && (now.dirty || now.conflict !== void 0)) {
								if (now.conflict !== void 0) this.#deps.tabs.activate(key);
								return;
							}
						}
						if (generation !== this.#generation) return;
						this.#deps.tabs.close(key);
						this.#deps.documents.dispose(key);
					}
				} finally {
					this.#busy = false;
				}
			}
			/** 换会话时丢掉进行中的关闭。 */
			dismiss() {
				this.#generation += 1;
			}
		};
		const CODE_UI_OVERLAY_IDS = /* @__PURE__ */ new Set(["cdex-mode-tabs", "cdex-workbench"]);
		function codeUiRegistered(entries) {
			return entries.some(({ options }) => typeof options.id === "string" && CODE_UI_OVERLAY_IDS.has(options.id) || options.registrant === "dsh-code-ui");
		}
		/** 只在 `check()` 时读一次注册表；关掉后本次会话不再显示，也不再读。 */
		var CodeUiNotice = class {
			#probe;
			#visible = false;
			#dismissed = false;
			#listeners = /* @__PURE__ */ new Set();
			constructor(probe) {
				this.#probe = probe;
			}
			getSnapshot = () => this.#visible;
			subscribe = (listener) => {
				this.#listeners.add(listener);
				return () => {
					this.#listeners.delete(listener);
				};
			};
			check() {
				if (this.#dismissed) return;
				this.#set(this.#probe());
			}
			dismiss() {
				this.#dismissed = true;
				this.#set(false);
			}
			#set(visible) {
				if (visible === this.#visible) return;
				this.#visible = visible;
				for (const listener of this.#listeners) listener();
			}
		};
		// src/client/shell/habits.ts
		/** 窗口正在关时标上。热停用 / 卸载没有 pagehide。 */
		function listenPagehide(target) {
			let unloading = false;
			const mark = () => {
				unloading = true;
			};
			target.addEventListener("pagehide", mark);
			return () => {
				target.removeEventListener("pagehide", mark);
				return unloading;
			};
		}
		/** DSH 点卸载时会先发本包 `remove`/`started`；关掉「已开启」走 bundle，不算。 */
		function isOurUninstall(operation, name) {
			return operation.phase === "started" && operation.reason === "remove" && operation.target === name;
		}
		/** 卸包会先热停用再 `pnpm remove`。轮询到不在才算卸完；一直在就是停用。 */
		async function waitUntilGone(options) {
			for (let i = 0; i < options.tries; i += 1) {
				await options.wait(options.delayMs);
				try {
					if (!await options.stillInstalled()) return true;
				} catch {
					return true;
				}
			}
			return false;
		}
		// src/client/shell/layout.ts
		/** 入口和工作台只在有当前会话时出现；插件页等非会话页不算。 */
		function creatorActive(mode, sessionId) {
			return mode === "creator" && sessionId !== void 0;
		}
		const LAYOUT_STORAGE_KEY = "dsh-cursor-edit-ui.layout.v1";
		/** 编辑 672 + 分隔 6 + 文件夹 240；split = 672 / 912。 */
		const DEFAULT_LAYOUT = {
			mode: "dsh",
			width: 918,
			split: .737,
			bar: void 0
		};
		const MIN_WIDTH = 360;
		const CHAT_RESERVE = 420;
		function clampWidth(width, viewport) {
			const max = Math.max(MIN_WIDTH, viewport - CHAT_RESERVE);
			return Math.round(Math.min(max, Math.max(MIN_WIDTH, width)));
		}
		function clampSplit(split) {
			return Math.round(Math.min(.8, Math.max(.2, split)) * 1e3) / 1e3;
		}
		function finite(value) {
			return typeof value === "number" && Number.isFinite(value);
		}
		function parseLayout(raw) {
			let value = raw;
			if (typeof raw === "string") try {
				value = JSON.parse(raw);
			} catch {
				return DEFAULT_LAYOUT;
			}
			if (typeof value !== "object" || value === null) return DEFAULT_LAYOUT;
			const { mode, width, split, bar } = value;
			const barValue = typeof bar === "object" && bar !== null ? bar : void 0;
			return {
				mode: mode === "creator" || mode === "dsh" ? mode : DEFAULT_LAYOUT.mode,
				width: finite(width) && width > 0 ? Math.round(width) : DEFAULT_LAYOUT.width,
				split: finite(split) ? clampSplit(split) : DEFAULT_LAYOUT.split,
				bar: barValue !== void 0 && finite(barValue.x) && finite(barValue.y) ? {
					x: barValue.x,
					y: barValue.y
				} : void 0
			};
		}
		function defaultStorage() {
			return typeof globalThis.localStorage === "undefined" ? void 0 : globalThis.localStorage;
		}
		var LayoutStore = class {
			#layout;
			#storage;
			#listeners = /* @__PURE__ */ new Set();
			constructor(storage) {
				this.#storage = storage ?? defaultStorage();
				let saved = null;
				try {
					saved = this.#storage?.getItem("dsh-cursor-edit-ui.layout.v1") ?? null;
				} catch {}
				this.#layout = saved === null ? DEFAULT_LAYOUT : parseLayout(saved);
			}
			getSnapshot = () => this.#layout;
			subscribe = (listener) => {
				this.#listeners.add(listener);
				return () => {
					this.#listeners.delete(listener);
				};
			};
			setMode(mode) {
				this.#set({ mode }, true);
			}
			setWidth(width, persist = true) {
				this.#set({ width: Math.round(width) }, persist);
			}
			setSplit(split, persist = true) {
				this.#set({ split: clampSplit(split) }, persist);
			}
			setBar(bar) {
				this.#set({ bar }, true);
			}
			/** 热停用 / 卸载时丢掉习惯，快照回到首次安装。 */
			forget() {
				this.#layout = DEFAULT_LAYOUT;
				for (const listener of this.#listeners) listener();
				try {
					this.#storage?.removeItem(LAYOUT_STORAGE_KEY);
				} catch {}
			}
			#set(patch, persist) {
				const next = {
					...this.#layout,
					...patch
				};
				if (Object.keys(patch).some((key) => next[key] !== this.#layout[key])) {
					this.#layout = next;
					for (const listener of this.#listeners) listener();
				}
				if (persist) try {
					this.#storage?.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(this.#layout));
				} catch {}
			}
		};
		/** 只订阅插件自己的 store：进入 creator UI 时启动，离开时停掉。 */
		function whileCreator(store, start) {
			let stop;
			const sync = () => {
				const on = store.getSnapshot().mode === "creator";
				if (on && stop === void 0) stop = start();
				else if (!on && stop !== void 0) {
					stop();
					stop = void 0;
				}
			};
			const unsubscribe = store.subscribe(sync);
			sync();
			return () => {
				unsubscribe();
				stop?.();
				stop = void 0;
			};
		}
		// src/shared/current-file.ts
		/**
		* 工作台开着、且当前有一个文本文件处于显示状态时，返回相对路径；否则 `undefined`。
		* Markdown 预览算显示中；其它已打开标签不参与。
		*/
		function displayedRelative(input) {
			if (input.mode !== "creator") return void 0;
			if (input.placeholder !== void 0) return void 0;
			if (input.media) return void 0;
			if (input.relative === void 0 || input.relative === "") return void 0;
			return input.relative;
		}
		// src/client/shell/current-file.ts
		/** 相对工作目录；不在目录内则 `undefined`（不能靠工作区工具读）。 */
		function workspaceRelative(root, absolute) {
			if (root === void 0 || root === "") return void 0;
			const relative = relativeToRoot(root, absolute);
			const target = absolute.replaceAll("\\", "/");
			if (relative === "" || relative === target) return void 0;
			if (relative.startsWith("/") || relative.startsWith("\\\\") || /^[A-Za-z]:/u.test(relative)) return void 0;
			return relative;
		}
		async function currentCall(connection, sessionId, relative, locale) {
			const result = await connection.rpc.call("/api", CURRENT_ENDPOINT, { args: { args: {
				protocol: 1,
				sessionId,
				relative,
				locale
			} } });
			if (!result.ok) throw new Error(result.error.message);
		}
		/**
		* 把正在显示的文本文件相对路径报到后台；不满足条件则清空。
		* 输入框不出现标签。
		*/
		function watchCurrentFile(deps) {
			let last;
			const sync = () => {
				const tabs = deps.tabs.getSnapshot();
				const sessionId = tabs.sessionId ?? deps.session.getSnapshot() ?? last?.sessionId;
				if (sessionId === void 0) return;
				const active = tabs.tabs.find((tab) => tab.key === tabs.active);
				const relative = displayedRelative({
					mode: deps.layout.getSnapshot().mode,
					placeholder: editorPlaceholder(tabs.active, tabs.blank),
					media: active !== void 0 && isMediaPath(active.path),
					relative: active === void 0 ? void 0 : workspaceRelative(tabs.cwd, active.path)
				}) ?? "";
				if (last?.sessionId === sessionId && last.relative === relative) return;
				last = {
					sessionId,
					relative
				};
				currentCall(deps.connection, sessionId, relative, deps.locale()).catch((error) => {
					deps.logger.warn("dsh-cursor-edit-ui: current file: %s", error instanceof Error ? error.message : String(error));
				});
			};
			const stopLayout = deps.layout.subscribe(sync);
			const stopTabs = deps.tabs.subscribe(sync);
			const stopSession = deps.session.subscribe(sync);
			sync();
			return () => {
				stopLayout();
				stopTabs();
				stopSession();
				if (last === void 0 || last.relative === "") return;
				currentCall(deps.connection, last.sessionId, "", deps.locale()).catch(() => {});
			};
		}
		// src/client/shell/current-session.ts
		/**
		* 当前会话 id。root 作用域（`shell.overlay`）拿不到当前会话：`useSessions` 只有 `byId` / `values`，
		* 于是在会话作用域插槽里挂一个不渲染的哨兵，挂载时 `enter`、卸载时 `leave`，最近进入的为当前。
		*/
		var CurrentSession = class {
			#stack = [];
			#listeners = /* @__PURE__ */ new Set();
			getSnapshot = () => this.#stack.at(-1);
			subscribe = (listener) => {
				this.#listeners.add(listener);
				return () => {
					this.#listeners.delete(listener);
				};
			};
			enter(sessionId) {
				const before = this.getSnapshot();
				this.#stack = [...this.#stack.filter((id) => id !== sessionId), sessionId];
				if (this.getSnapshot() !== before) this.#emit();
			}
			leave(sessionId) {
				const index = this.#stack.lastIndexOf(sessionId);
				if (index < 0) return;
				const before = this.getSnapshot();
				this.#stack = this.#stack.filter((_, i) => i !== index);
				if (this.getSnapshot() !== before) this.#emit();
			}
			#emit() {
				for (const listener of this.#listeners) listener();
			}
		};
		// src/client/shell/ModeBar.tsx
		/** 只用来定位；真正的按钮 portal 到它的父节点末尾，落在原生右栏按钮右边。 */
		const CORNER = "[data-conversation-header-corner]";
		function ToggleIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
				className: "cui-header-toggle-icon",
				width: "15",
				height: "15",
				viewBox: "0 0 16 16",
				fill: "none",
				"aria-hidden": "true",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("rect", {
						x: "1.5",
						y: "1.5",
						width: "13",
						height: "13",
						rx: "1",
						stroke: "currentColor",
						strokeWidth: "1"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
						d: "M11.5 1.5V14.5",
						stroke: "currentColor",
						strokeWidth: "1"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
						d: "M4.2 5.8L6.6 8L4.2 10.2",
						stroke: "currentColor",
						strokeWidth: "1.1",
						strokeLinecap: "round",
						strokeLinejoin: "round"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
						d: "M7.2 10.5H9.4",
						stroke: "currentColor",
						strokeWidth: "1.1",
						strokeLinecap: "round"
					})
				]
			});
		}
		function ModeToggle({ store, t, className }) {
			const on = (0, react.useSyncExternalStore)(store.subscribe, store.getSnapshot, store.getSnapshot).mode === "creator";
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
				type: "button",
				className: className === void 0 ? "cui-header-toggle" : `cui-header-toggle ${className}`,
				"aria-pressed": on,
				"aria-label": t("creator.toggle"),
				title: t("creator.toggle"),
				"data-active": on ? "true" : "false",
				onClick: () => {
					store.setMode(on ? "dsh" : "creator");
				},
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ToggleIcon, {})
			});
		}
		function createModeBar(store, t) {
			return function CreatorModeToggle() {
				const [row, setRow] = (0, react.useState)(null);
				const layout = (0, react.useSyncExternalStore)(store.subscribe, store.getSnapshot, store.getSnapshot);
				(0, react.useLayoutEffect)(() => {
					setRow(document.querySelector(CORNER)?.parentElement ?? null);
				}, [layout.mode]);
				const button = /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ModeToggle, {
					store,
					t
				});
				if (row === null) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: "cui-header-toggle-mount" });
				return (0, react_dom.createPortal)(button, row);
			};
		}
		// src/client/shell/follow-fs.ts
		/** 落在这些键（文件本身或文件夹之下）里的已打开标签。 */
		function tabsUnder(tabs, root, keys) {
			const fold = keyFolder(root);
			const folded = keys.map(fold);
			const out = [];
			for (const tab of tabs) {
				const key = relativeKey(root, tab.path);
				if (key === void 0) continue;
				const mine = fold(key);
				if (folded.some((base) => mine === base || mine.startsWith(`${base}/`))) out.push({
					tab,
					key
				});
			}
			return out;
		}
		/** `from` 改成 `to` 后标签文件的新键；Windows 根下前缀不分大小写。 */
		function movedKey(root, key, from, to) {
			const fold = keyFolder(root);
			return fold(key) === fold(from) ? to : `${to}${key.slice(from.length)}`;
		}
		/** 文件栏改名、移动、删除之后，让已打开的标签跟上。 */
		var FsFollow = class {
			#deps;
			constructor(deps) {
				this.#deps = deps;
			}
			#under(root, keys) {
				return tabsUnder(this.#deps.tabs.getSnapshot().tabs, root, keys);
			}
			/** @returns 受影响且有未写出修改的标签名。 */
			dirtyUnder(root, keys) {
				return this.#under(root, keys).filter(({ tab }) => this.#deps.documents.state(tab.key)?.dirty === true).map(({ tab }) => tab.title);
			}
			/** @returns 受影响且有未写出修改的标签 key。 */
			unsavedKeys(root, keys) {
				return this.#under(root, keys).filter(({ tab }) => this.#deps.documents.state(tab.key)?.dirty === true).map(({ tab }) => tab.key);
			}
			/** 删掉的文件：关标签、丢掉文档（未保存的修改一并丢掉）。 */
			closeUnder(root, keys) {
				for (const { tab } of this.#under(root, keys)) {
					this.#deps.tabs.close(tab.key);
					this.#deps.documents.dispose(tab.key);
				}
			}
			/** 改名 / 移动 / 删除前暂停受影响标签的文件监听，释放所在目录的句柄。 */
			pauseUnder(root, keys) {
				const hit = this.#under(root, keys).map(({ tab }) => tab.key);
				if (hit.length > 0) this.#deps.unwatch?.(hit);
			}
			/** 文件操作结束后按当前标签恢复监听。 */
			resume() {
				this.#deps.rewatch?.();
			}
			/** 改名 / 移走：按新路径重读，标签原位换过去；读不到就关掉。调用方已挡下有未保存修改的文件。 */
			async moved(root, from, to) {
				const { tabs, documents } = this.#deps;
				const affected = this.#under(root, [from]).filter(({ tab }) => documents.state(tab.key)?.dirty !== true);
				if (affected.length === 0) return;
				const api = affected.some(({ tab }) => !isMediaPath(tab.path)) ? await this.#deps.load() : void 0;
				for (const { tab, key } of affected) {
					const nextKey = movedKey(root, key, from, to);
					if (isMediaPath(tab.path)) {
						const nextPath = joinRoot(root, nextKey);
						transferMediaPlayback(tab.path, nextPath);
						tabs.retarget(tab.key, nextPath);
						continue;
					}
					const outcome = await this.#deps.read(tab.sessionId, listPath(root, nextKey), new AbortController().signal);
					if (!outcome.ok) {
						tabs.close(tab.key);
						documents.dispose(tab.key);
						continue;
					}
					const next = tabKey(tab.sessionId, outcome.absolutePath);
					if (next === tab.key) continue;
					if (documents.retarget?.(tab.key, next, outcome.absolutePath, outcome.version) === true) {
						tabs.retarget(tab.key, outcome.absolutePath);
						continue;
					}
					documents.ensure(next, tab.sessionId, outcome.absolutePath);
					documents.applyDiskText(next, api, outcome.text, outcome.version, 0);
					tabs.retarget(tab.key, outcome.absolutePath);
					documents.dispose(tab.key);
				}
			}
		};
		// src/client/shell/inherit-session.ts
		/**
		* 同一工作目录里的对话共用工作台标签；点「新会话」时再把原右栏开合对齐一次（dsh UI 下抄文件标签）。
		* 不同项目（不同 cwd）互不继承。只在本次进程里记住。不包装 `openTab` / `split` / 关页。
		*/
		var SessionInherit = class {
			/** 每个工作目录各自记住上一非 blank 会话。 */
			#lastNonBlankByCwd = /* @__PURE__ */ new Map();
			#expanded = /* @__PURE__ */ new Map();
			apply(change, tabs, deps) {
				const { sessionId, blank, known, cwd } = change;
				const last = cwd === void 0 ? void 0 : this.#lastNonBlankByCwd.get(cwd);
				const from = blank && sessionId !== void 0 && last !== void 0 && last !== sessionId ? last : void 0;
				tabs.setSession(sessionId, cwd);
				if (from !== void 0 && sessionId !== void 0) this.#copy(from, sessionId, tabs, deps);
				if (known && sessionId !== void 0 && !blank && cwd !== void 0) {
					this.#lastNonBlankByCwd.set(cwd, sessionId);
					if (deps.sidebar !== void 0) this.#expanded.set(sessionId, deps.sidebar.isExpanded());
				}
			}
			#copy(from, to, tabs, deps) {
				const inherited = tabs.inherit(from, to);
				const active = tabs.getSnapshot().active;
				const reopened = inherited.map((tab) => Promise.resolve(deps.openFile(to, tab.path)));
				if (reopened.length > 0) Promise.all(reopened).then(() => {
					if (active !== void 0 && tabs.getSnapshot().sessionId === to) tabs.activate(active);
				});
				const sidebar = deps.sidebar;
				if (sidebar === void 0) return;
				const want = this.#expanded.get(from);
				if (want !== void 0) {
					const align = () => {
						if (tabs.getSnapshot().sessionId !== to) return;
						if (sidebar.isExpanded() !== want) sidebar.toggleExpanded();
					};
					align();
					setTimeout(align, 0);
				}
				if (deps.creator || sidebar.openResourceIn === void 0) return;
				for (const tab of sidebar.tabsIn(from)) {
					const address = retargetFileAddress(tab.contentId, to);
					if (address !== void 0) sidebar.openResourceIn(to, address);
				}
			}
		};
		// src/client/shell/open-file.ts
		function foldPath(path) {
			const normalized = path.replaceAll("\\", "/").replace(/\/+$/u, "");
			return /^[a-z]:/iu.test(normalized) ? normalized.toLowerCase() : normalized;
		}
		/** 对话里的相对路径和标签上的绝对路径算同一个文件。 */
		function sameOpenPath(tabPath, requested) {
			const left = foldPath(tabPath);
			const right = foldPath(requested);
			return left === right || left.endsWith(`/${right}`) || right.endsWith(`/${left}`);
		}
		function dropMissing(deps, path) {
			for (const tab of [...deps.tabs.getSnapshot().tabs]) {
				if (!sameOpenPath(tab.path, path)) continue;
				deps.tabs.close(tab.key);
				deps.documents.dispose(tab.key);
			}
			deps.tabs.showMissing();
		}
		/**
		* 统一以读盘返回的绝对路径为键，同一文件不管从哪里点开都只有一个标签。
		* 干净的文件每次打开都重读磁盘；有未保存修改时不覆盖。
		* @returns 标签 key；读失败时 `undefined`（错误已报到标签栏；不存在则进入缺失空状态）。
		*/
		function createOpenFile(deps) {
			return async (sessionId, path) => {
				if (isMediaPath(path)) {
					const absolute = joinRoot(deps.tabs.getSnapshot().cwd, path);
					deps.tabs.open(sessionId, absolute);
					return tabKey(sessionId, absolute);
				}
				if (!isTextPath(path)) {
					deps.tabs.showNotText();
					return;
				}
				const controller = new AbortController();
				let api;
				let outcome;
				try {
					[api, outcome] = await Promise.all([deps.load(), deps.read(sessionId, path, controller.signal)]);
				} catch (error) {
					if (isMissingRead(void 0, error instanceof Error ? error.message : String(error))) {
						dropMissing(deps, path);
						return;
					}
					deps.tabs.setError(deps.readFailed);
					return;
				}
				if (!outcome.ok) {
					if (outcome.code === "not-found" || isMissingRead(outcome.code, outcome.message)) {
						dropMissing(deps, path);
						return;
					}
					if (outcome.code === "not-text") {
						deps.tabs.showNotText();
						return;
					}
					deps.tabs.setError(deps.readFailed);
					return;
				}
				const key = tabKey(sessionId, outcome.absolutePath);
				if (!deps.documents.ensure(key, sessionId, outcome.absolutePath).dirty) deps.documents.applyDiskText(key, api, outcome.text, outcome.version, 0);
				deps.tabs.open(sessionId, outcome.absolutePath);
				return key;
			};
		}
		// src/client/shell/open-intercept.ts
		function passToOriginal(kind) {
			return kind !== void 0 && kind !== "text";
		}
		function installOpenIntercept(sidebar, resolve, open) {
			const original = sidebar.openResource;
			const originalIn = sidebar.openResourceIn;
			sidebar.openResource = (address, options) => {
				if (passToOriginal(options?.kind)) {
					original.call(sidebar, address, options);
					return;
				}
				const target = resolve(address);
				if (target !== void 0) {
					open(target.sessionId, target.path);
					return;
				}
				original.call(sidebar, address, options);
			};
			if (originalIn !== void 0) sidebar.openResourceIn = (sessionId, address, options) => {
				if (passToOriginal(options?.kind)) {
					originalIn.call(sidebar, sessionId, address, options);
					return;
				}
				const target = resolve(address);
				if (target !== void 0) {
					open(target.sessionId, target.path);
					return;
				}
				originalIn.call(sidebar, sessionId, address, options);
			};
			return () => {
				sidebar.openResource = original;
				if (originalIn !== void 0) sidebar.openResourceIn = originalIn;
			};
		}
		// src/client/shell/SessionWatch.tsx
		/** 挂在会话作用域插槽里，不渲染，只把所在会话和它的输入动作报给 creator UI。 */
		function createSessionWatch(current, report) {
			return function CreatorSessionWatch({ sessionId, inputActions }) {
				(0, react.useEffect)(() => {
					if (sessionId === void 0) return void 0;
					current.enter(sessionId);
					return () => {
						current.leave(sessionId);
					};
				}, [sessionId]);
				(0, react.useEffect)(() => {
					if (sessionId === void 0 || inputActions === void 0) return void 0;
					return report(sessionId, inputActions);
				}, [sessionId, inputActions]);
				return null;
			};
		}
		// src/client/shell/styles.ts
		const STYLE_OWNER$1 = "dsh-cursor-edit-ui/shell";
		const SHELL_STYLES = `
html[data-creator-ui="on"] [data-slot=root] [style*="grid-template-columns"][style*="1fr) minmax(0px"] {
  --cui-width: min(var(--creator-ui-width), calc(100vw - var(--dsh-windows-sidebar-width, 280px) - 400px));
}
html[data-creator-ui="on"] [data-slot=root] [style*="grid-template-columns"][style*="1fr) minmax(0px"]:not([data-rightbar-collapsed]) {
  --cui-width: min(var(--creator-ui-width), calc(100vw - var(--dsh-windows-sidebar-width, 280px) - 400px - 300px));
}
html[data-creator-ui="on"] [data-rightbar-col] { anchor-name: --dsh-rightbar; }
html[data-creator-ui="on"] [data-shell-overlay] {
  position-anchor: --dsh-rightbar;
  inset: 0 auto 0 0;
  right: anchor(left);
}
html[data-creator-ui="on"] [data-slot=root] [style*="grid-template-columns"][style*="1fr) minmax(0px"] > :has(+ [data-rightbar-col]) { padding-right: var(--cui-width, var(--creator-ui-width)); box-sizing: border-box; }
html[data-creator-ui="on"] .cui-workbench { border-left: 0.5px solid var(--dsw-alias-border-l3); border-right: 0.5px solid var(--dsw-alias-border-l3); }
html[data-creator-ui="on"] [data-rightbar-collapsed] .cui-workbench { border-right: none; }
.cui-header-toggle-mount { display: contents; }
/* 角落席 margin-right:-16px 是给「最右一颗」伸进 header padding 用的；我们跟在它后面，要取消那笔负边距，改由自己承接。 */
[data-conversation-header-corner]:has(+ .cui-header-toggle) { margin-right: 0; }
.cui-header-toggle {
  flex: none;
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  margin: 0 -16px 0 8px;
  border: none;
  border-radius: var(--dsw-radius-sm, 6px);
  padding: 0;
  color: var(--dsw-alias-label-secondary);
  background: transparent;
  cursor: pointer;
  -webkit-app-region: no-drag;
}
.cui-header-toggle-icon { width: 15px; height: 15px; }
.cui-header-toggle:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
/* 工作台打开后角落那颗会藏，改钉在工作台左缘。会话头 padding-top 10px、标题行 30px；原生钮让出 8px，开关右边再留 8px，不贴工作台边。 */
html[data-creator-ui="on"] .cui-header-toggle:not(.cui-header-toggle-float) { display: none; }
html[data-creator-ui="on"] [data-conversation-header-corner] { margin-right: 8px; }
.cui-panel-toggle {
  position: absolute;
  z-index: 2;
  left: 0;
  top: 10px;
  height: 30px;
  display: flex;
  align-items: center;
  transform: translateX(-100%);
  pointer-events: auto;
  -webkit-app-region: no-drag;
}
.cui-panel-toggle .cui-header-toggle { margin: 0 8px 0 0; }
.cui-workbench {
  position: absolute;
  top: env(titlebar-area-height, 0px);
  right: 0;
  bottom: 0;
  z-index: 9000;
  width: var(--cui-width, var(--creator-ui-width));
  display: grid;
  grid-template-columns: minmax(0, var(--cui-left)) minmax(0, var(--cui-right));
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-family: var(--dsw-font-family);
  font-size: 13px;
  --cui-chrome: 51px;
}
.cui-workbench[data-notice="true"] { grid-template-rows: auto minmax(0, 1fr); }
.cui-coexist {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px 6px 12px;
  font-size: 12px;
  color: var(--dsw-alias-state-warn-primary);
  background: var(--dsw-alias-bg-layer-2);
}
.cui-coexist-text { flex: 1 1 auto; min-width: 0; overflow-wrap: anywhere; }
.cui-coexist-close {
  flex: 0 0 auto;
  width: 20px;
  height: 20px;
  border: none;
  border-radius: 4px;
  padding: 0;
  font: inherit;
  font-size: 14px;
  line-height: 1;
  color: var(--dsw-alias-label-secondary);
  background: transparent;
  cursor: pointer;
}
.cui-coexist-close:hover { background: var(--dsw-alias-bg-mask-1); }
.cui-grip { position: absolute; left: 0; top: 0; bottom: 0; width: 6px; cursor: col-resize; z-index: 1; }
.cui-grip:hover, .cui-divider:hover { background: var(--dsw-alias-bg-mask-1); }
.cui-divider { position: absolute; left: calc(var(--cui-split, 73.7%) - 3px); top: 0; bottom: 0; width: 6px; cursor: col-resize; z-index: 1; background: transparent; }
.cui-pane { min-width: 0; min-height: 0; display: flex; flex-direction: column; overflow: hidden; }
.cui-explorer { background: var(--dsw-alias-bg-layer-1); border-left: 0.5px solid var(--dsw-alias-border-l3); }
.cui-chrome, .cui-explorer-head {
  box-sizing: border-box;
  flex: none;
  display: flex;
  align-items: center;
  height: var(--cui-chrome);
  min-width: 0;
  background: var(--dsw-alias-bg-base);
  border-bottom: 0.5px solid var(--dsw-alias-border-l3);
}
.cui-explorer-head {
  gap: 6px;
  padding: 0 10px 0 16px;
}
.cui-explorer-title {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 13px;
  color: var(--dsw-alias-label-primary);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.cui-explorer-refresh {
  flex: none;
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  margin-left: auto;
  padding: 0;
  border: none;
  border-radius: var(--dsw-radius-sm, 6px);
  color: var(--dsw-alias-label-secondary);
  background: transparent;
  cursor: pointer;
  opacity: 0;
  pointer-events: none;
}
.cui-explorer-head:hover .cui-explorer-refresh,
.cui-explorer-head:focus-within .cui-explorer-refresh {
  opacity: 1;
  pointer-events: auto;
}
.cui-explorer-refresh:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
.cui-tabs {
  display: flex;
  align-items: stretch;
  flex: 1 1 auto;
  gap: 2px;
  min-width: 0;
  height: 100%;
  padding: 0 6px;
  overflow: auto hidden;
  --dsh-scrollbar-width: 4px;
  --dsh-scrollbar-thumb: transparent;
  --dsh-scrollbar-thumb-hover: transparent;
}
.cui-tabs:hover {
  --dsh-scrollbar-thumb: var(--dsw-alias-scrollbar-bg-l2);
  --dsh-scrollbar-thumb-hover: var(--dsw-alias-scrollbar-hover-l2);
}
.cui-tabs::-webkit-scrollbar { height: 4px; }
.cui-tabs::-webkit-scrollbar-thumb { background-color: var(--dsh-scrollbar-thumb); border-radius: 999px; }
.cui-tabs:hover::-webkit-scrollbar-thumb { background-color: var(--dsw-alias-scrollbar-bg-l2); }
.cui-tabs::-webkit-scrollbar-thumb:hover { background-color: var(--dsw-alias-scrollbar-hover-l2); }
.cui-tab {
  position: relative;
  box-sizing: border-box;
  flex: none;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 100%;
  max-width: 200px;
  padding: 0 10px;
  border: none;
  font: inherit;
  color: var(--dsw-alias-label-tertiary);
  background: transparent;
  cursor: pointer;
}
.cui-tab:hover { color: var(--dsw-alias-label-secondary); }
.cui-tab[data-active="true"] {
  color: var(--dsw-alias-label-primary);
  background: transparent;
}
.cui-tab-title { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.cui-tab-close {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  padding: 0;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  opacity: 0;
  pointer-events: none;
}
.cui-tab[data-active="true"] .cui-tab-close,
.cui-tab:hover .cui-tab-close,
.cui-tab:focus-within .cui-tab-close {
  opacity: 1;
  pointer-events: auto;
}
.cui-tab-close:hover {
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-hover);
}
.cui-editor { position: relative; }
.cui-editor-stage { position: relative; flex: 1 1 auto; min-height: 0; background: var(--dsw-alias-bg-base); }
.cui-editor-host { position: absolute; inset: 0; background: var(--dsw-alias-bg-base); }
.cui-editor-host .monaco-editor,
.cui-editor-host .monaco-editor-background,
.cui-editor-host .monaco-editor .margin { background-color: var(--dsw-alias-bg-base); }
/* Monaco vs 主题当前行默认画 2px 灰框、几乎没有底。选择器比主题表多一层宿主，盖掉框线，改成 dsh 点选同款底色。 */
.cui-editor-host .monaco-editor .view-overlays .current-line,
.cui-editor-host .monaco-editor .margin-view-overlays .current-line {
  border: none;
  background-color: var(--dsw-alias-interactive-bg-hover);
}
.cui-editor-empty {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  padding-top: 28%;
  gap: 10px;
  font-size: 13px;
  color: var(--dsw-alias-label-secondary);
  pointer-events: none;
  text-align: center;
}
.cui-editor-empty-icon { width: 32px; height: 32px; flex: none; }
.cui-media-pane {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
}
.cui-media-pane video {
  max-width: 100%;
  max-height: 100%;
  background: #000;
}
.cui-media-pane audio { width: min(480px, 100%); }
.cui-md-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px;
  font-size: 12px;
  background: var(--dsw-alias-bg-base);
}
.cui-md-path {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--dsw-alias-label-secondary);
}
.cui-md-toggle { display: flex; flex: none; margin-left: auto; gap: 4px; }
.cui-review-bar + .cui-md-toggle { margin-left: 0; }
.cui-md-mode {
  border: none;
  border-radius: 4px;
  padding: 2px 8px;
  font: inherit;
  color: var(--dsw-alias-label-tertiary);
  background: transparent;
  cursor: pointer;
}
.cui-md-mode:hover { color: var(--dsw-alias-label-secondary); }
.cui-md-mode[data-active="true"] { color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-interactive-bg-hover); }
.cui-md-preview { position: absolute; inset: 0; overflow: auto; outline: none; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base); }
.cui-md-doc { max-width: 52em; margin: 0 auto; padding: 16px 20px 40px; font: var(--dsw-font-markdown-base, 14px/1.75 var(--dsw-font-family)); line-height: 1.75; overflow-wrap: anywhere; }
.cui-md-frontmatter {
  margin: 0 0 18px;
  padding: 10px 14px;
  border-radius: 8px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  font-size: 12px;
  line-height: 1.6;
  color: var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-markdown-placeholder, var(--dsw-alias-markdown-code-block));
}
.cui-md-fm-row { display: flex; gap: 12px; }
.cui-md-fm-key { flex: 0 0 auto; min-width: 6em; }
.cui-md-fm-value { margin: 0; color: var(--dsw-alias-label-primary); white-space: pre-wrap; }
.cui-md-fm-raw, .cui-md-body code, .cui-md-body pre { font-family: var(--ds-font-family-code, ui-monospace, "SFMono-Regular", Consolas, monospace); }
.cui-md-fm-raw { white-space: pre-wrap; }
.cui-md-body > :first-child { margin-top: 0; }
.cui-md-body h1, .cui-md-body h2, .cui-md-body h3, .cui-md-body h4, .cui-md-body h5, .cui-md-body h6 { margin: 1.25em 0 0.5em; line-height: 1.35; font-weight: 600; }
.cui-md-body h1 { font-size: 1.5em; padding-bottom: 0.25em; border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.cui-md-body h2 { font-size: 1.25em; padding-bottom: 0.2em; border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.cui-md-body h3 { font-size: 1.1em; }
.cui-md-body h4, .cui-md-body h5, .cui-md-body h6 { font-size: 1em; }
.cui-md-body p, .cui-md-body ul, .cui-md-body ol, .cui-md-body blockquote, .cui-md-body pre, .cui-md-body table { margin: 0 0 0.85em; }
.cui-md-body ul, .cui-md-body ol { padding-left: 1.5em; }
.cui-md-body li + li { margin-top: 0.25em; }
.cui-md-body li::marker { color: var(--dsw-alias-label-secondary); }
.cui-md-body blockquote { padding: 2px 14px; border-left: 3px solid var(--dsw-alias-markdown-citation, var(--dsw-alias-border-l3)); color: var(--dsw-alias-label-secondary); }
.cui-md-body :not(pre) > code { padding: 1px 5px; border-radius: 5px; border: 0.5px solid var(--dsw-alias-border-l2); font-size: 0.875em; background: var(--dsw-alias-markdown-tag, var(--dsw-alias-markdown-inline-code)); box-decoration-break: clone; }
.cui-md-body pre { padding: 12px 14px; border-radius: 8px; border: 0.5px solid var(--dsw-alias-border-l2); overflow-x: auto; white-space: pre-wrap; overflow-wrap: anywhere; font-size: 12.5px; line-height: 1.6; background: var(--dsw-alias-markdown-placeholder, var(--dsw-alias-markdown-code-block)); }
.cui-md-body pre code { padding: 0; border: none; font-size: inherit; background: transparent; white-space: inherit; }
.cui-md-body pre .mtk1 { color: var(--dsw-alias-label-primary); }
.cui-md-body hr { height: 0.5px; margin: 1.5em 0; border: none; background: var(--dsw-alias-border-l2); }
.cui-md-body table { border-collapse: collapse; font-size: 13px; }
.cui-md-body th, .cui-md-body td { padding: 6px 12px; border: 0.5px solid var(--dsw-alias-border-l2); }
.cui-md-body th { font-weight: 600; background: var(--dsw-alias-markdown-code-block); }
.cui-md-link { color: var(--dsw-alias-link); font-weight: 500; text-decoration: none; cursor: pointer; }
.cui-md-link:hover { text-decoration: underline; text-underline-offset: 3px; }
.cui-md-link-inert { color: var(--dsw-alias-link); text-decoration: none; }
.cui-md-img { max-width: 100%; height: auto; }
.cui-md-img[data-failed="true"], .cui-md-img-blocked { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.cui-notice { padding: 6px 12px; font-size: 12px; color: var(--dsw-alias-state-error-primary); background: var(--dsw-alias-bg-layer-2); }
.cui-tree { flex: 1 1 auto; min-height: 0; overflow: hidden auto; padding: 4px 6px 48px; user-select: none; outline: none; position: relative; }
.cui-tree[data-drop="true"] { background: var(--dsw-alias-interactive-bg-hover); }
.cui-row {
  display: flex;
  align-items: center;
  gap: 6px;
  box-sizing: border-box;
  width: 100%;
  height: 22px;
  min-width: 0;
  padding: 3px 8px;
  border: none;
  border-radius: var(--dsw-radius-md, 6px);
  font: inherit;
  line-height: 16px;
  text-align: left;
  color: var(--dsw-alias-label-primary);
  background: transparent;
  cursor: pointer;
  white-space: nowrap;
}
.cui-row:hover { background: var(--dsw-alias-interactive-bg-hover); }
.cui-row[data-current="true"] { background: var(--dsw-alias-interactive-bg-active); }
.cui-row[data-selected="true"], .cui-row[data-drop="true"] { background: var(--dsw-alias-bg-document-selection); }
.cui-row[data-hidden="true"] { color: var(--dsw-alias-label-secondary); }
.cui-row-name { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.cui-icon { flex: 0 0 auto; }
.cui-icon-folder { color: var(--dsw-alias-label-tertiary); }
.cui-row-edit { cursor: default; }
.cui-row-edit:hover { background: transparent; }
.cui-row-input {
  flex: 1 1 0;
  width: 0;
  min-width: 0;
  padding: 0 4px;
  border: none;
  border-radius: 4px;
  font: inherit;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-base);
  outline: 1px solid var(--dsw-alias-border-l2);
}
.cui-row-hint { padding: 3px 10px; font-size: 12px; color: var(--dsw-alias-label-tertiary); }
.cui-empty-actions {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding-top: 3px;
  padding-bottom: 3px;
  padding-right: 10px;
}
.cui-empty-actions-pane {
  position: absolute;
  left: 0;
  right: 0;
  top: 28%;
  align-items: center;
  padding: 0;
}
.cui-empty-action {
  margin: 0;
  padding: 0;
  border: none;
  background: transparent;
  font: inherit;
  font-size: 13px;
  color: var(--dsw-alias-label-primary);
  cursor: pointer;
  text-align: left;
}
.cui-empty-actions-pane .cui-empty-action { text-align: center; }
.cui-empty-action:hover { text-decoration: underline; }
.cui-explorer-notice { overflow-wrap: anywhere; }
`;
		/** 静态样式：写一次，不随 dsh 变化重算。热重载时按归属标记替换。 */
		function installShellStyles() {
			document.querySelector(`style[data-plugin-css="${STYLE_OWNER$1}"]`)?.remove();
			const style = document.createElement("style");
			style.dataset.pluginCss = STYLE_OWNER$1;
			style.textContent = SHELL_STYLES;
			document.head.appendChild(style);
			return () => {
				style.remove();
			};
		}
		// src/client/shell/tab-menu.ts
		const TAB_MENU_KIND = "dsh-cursor-edit-ui.tab";
		function tabMenuActions(deps, target) {
			const { tabs, guard, autosave, clipboard, reveal, revealInTree, t } = deps;
			const snap = tabs.getSnapshot();
			const index = snap.tabs.findIndex((item) => item.key === target.key);
			const tab = snap.tabs[index];
			if (tab === void 0) return [];
			const allKeys = snap.tabs.map((item) => item.key);
			const otherKeys = allKeys.filter((key) => key !== tab.key);
			const leftKeys = snap.tabs.slice(0, index).map((item) => item.key);
			const rightKeys = snap.tabs.slice(index + 1).map((item) => item.key);
			const inWorkspace = snap.cwd !== void 0 && relativeKey(snap.cwd, tab.path) !== void 0;
			const copy = async (kind) => {
				try {
					await clipboard.writeText(tabClipboardPath(snap.cwd, tab.path, kind));
				} catch (error) {
					tabs.setError(t("fs.failed", { message: error instanceof Error ? error.message : String(error) }));
				}
			};
			const revealInOs = async () => {
				const outcome = await reveal(tab.sessionId, tab.path);
				if (!outcome.ok) tabs.setError(fsFailureText(t, outcome.code, tab.title, outcome.message));
			};
			const actions = [
				{
					id: "close",
					label: t("tabs.close"),
					run: () => {
						guard.request(tab.key);
					}
				},
				{
					id: "close-others",
					label: t("tabs.closeOthers"),
					disabled: otherKeys.length === 0,
					run: () => {
						guard.requestMany(otherKeys);
					}
				},
				{
					id: "close-left",
					label: t("tabs.closeLeft"),
					disabled: leftKeys.length === 0,
					run: () => {
						guard.requestMany(leftKeys);
					}
				},
				{
					id: "close-right",
					label: t("tabs.closeRight"),
					disabled: rightKeys.length === 0,
					run: () => {
						guard.requestMany(rightKeys);
					}
				},
				{
					id: "close-all",
					label: t("tabs.closeAll"),
					run: () => {
						guard.requestMany(allKeys);
					}
				},
				{
					id: "copy-path",
					label: t("menu.copyPath"),
					separatorBefore: true,
					run: () => {
						copy("absolute");
					}
				},
				{
					id: "copy-relative",
					label: t("menu.copyRelative"),
					disabled: !inWorkspace,
					run: () => {
						copy("relative");
					}
				}
			];
			if (isMarkdownPath(tab.path)) {
				const nextView = tab.view === "preview" ? "edit" : "preview";
				actions.push({
					id: "toggle-preview",
					label: t(tab.view === "preview" ? "tabs.openEdit" : "tabs.openPreview"),
					separatorBefore: true,
					run: () => {
						if (nextView === "preview") autosave.flush(tab.key);
						tabs.activate(tab.key);
						tabs.setView(tab.key, nextView);
					}
				});
			}
			actions.push({
				id: "reveal",
				label: t("menu.reveal"),
				separatorBefore: true,
				run: () => {
					revealInOs();
				}
			}, {
				id: "reveal-in-tree",
				label: t("tabs.revealInTree"),
				disabled: !inWorkspace,
				run: () => {
					revealInTree(tab.path);
				}
			});
			return actions;
		}
		// src/client/shell/drag.ts
		function widthFromDrag(startWidth, startX, x) {
			return startWidth + (startX - x);
		}
		function splitFromDrag(left, total) {
			return total > 0 ? clampSplit(left / total) : DEFAULT_LAYOUT.split;
		}
		/** 指针拖拽只挂在我们自己的手柄上，用 pointer capture，松手即解绑。 */
		function trackPointer(event, onMove, onEnd) {
			const handle = event.currentTarget;
			try {
				handle.setPointerCapture(event.pointerId);
			} catch {}
			const move = (e) => {
				onMove(e.clientX, e.clientY);
			};
			const end = (e) => {
				handle.removeEventListener("pointermove", move);
				handle.removeEventListener("pointerup", end);
				handle.removeEventListener("pointercancel", end);
				onEnd(e.clientX, e.clientY);
			};
			handle.addEventListener("pointermove", move);
			handle.addEventListener("pointerup", end);
			handle.addEventListener("pointercancel", end);
		}
		// src/client/shell/host-dom.ts
		const CREATOR_ATTR = "data-creator-ui";
		const WIDTH_VAR = "--creator-ui-width";
		function clear(doc) {
			doc.documentElement.removeAttribute(CREATOR_ATTR);
			doc.documentElement.style.removeProperty(WIDTH_VAR);
		}
		/**
		* 唯一写 dsh DOM 的地方，只碰 `<html>`；让位靠 styles.ts 的静态规则。
		* 只在我们自己的布局状态变化时调用一次，不读回、不重试。
		* @returns 撤销本次写入
		*/
		function applyHostLayout(doc, mode, width) {
			if (mode === "creator") {
				doc.documentElement.setAttribute(CREATOR_ATTR, "on");
				doc.documentElement.style.setProperty(WIDTH_VAR, `${String(Math.round(width))}px`);
			} else clear(doc);
			return () => {
				clear(doc);
			};
		}
		// src/client/shell/Workbench.tsx
		function createWorkbench(store, t, parts) {
			return function CreatorWorkbench(props) {
				const layout = (0, react.useSyncExternalStore)(store.subscribe, store.getSnapshot, store.getSnapshot);
				const sessionId = (0, react.useSyncExternalStore)(parts.session.subscribe, parts.session.getSnapshot, parts.session.getSnapshot);
				const codeUi = (0, react.useSyncExternalStore)(parts.codeUi.subscribe, parts.codeUi.getSnapshot, parts.codeUi.getSnapshot);
				const info = props.useSessions?.((snapshot) => sessionId === void 0 ? void 0 : snapshot.byId[sessionId]);
				const root = info?.cwd;
				const blank = info?.blank === true;
				const known = info !== void 0;
				const rootRef = (0, react.useRef)(null);
				const width = clampWidth(layout.width, window.innerWidth);
				(0, react.useEffect)(() => {
					parts.onSession(sessionId, {
						blank,
						known,
						cwd: root
					});
				}, [
					sessionId,
					blank,
					known,
					root
				]);
				const active = creatorActive(layout.mode, sessionId);
				(0, react.useEffect)(() => applyHostLayout(document, active ? "creator" : "dsh", width), [active, width]);
				if (!active) return null;
				const startResize = (event) => {
					const startX = event.clientX;
					const startWidth = rootRef.current?.getBoundingClientRect().width ?? width;
					trackPointer(event, (x) => {
						store.setWidth(clampWidth(widthFromDrag(startWidth, startX, x), window.innerWidth), false);
					}, (x) => {
						store.setWidth(clampWidth(widthFromDrag(startWidth, startX, x), window.innerWidth));
					});
				};
				const startSplit = (event) => {
					const box = rootRef.current?.getBoundingClientRect();
					if (box === void 0) return;
					trackPointer(event, (x) => {
						store.setSplit(splitFromDrag(x - box.left, box.width), false);
					}, (x) => {
						store.setSplit(splitFromDrag(x - box.left, box.width));
					});
				};
				const style = {
					"--cui-left": `${String(layout.split)}fr`,
					"--cui-right": `${String(1 - layout.split)}fr`,
					"--cui-split": `${String(layout.split * 100)}%`
				};
				return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "cui-workbench",
					ref: rootRef,
					style,
					"data-notice": codeUi ? "true" : "false",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "cui-panel-toggle",
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ModeToggle, {
								store,
								t,
								className: "cui-header-toggle-float"
							})
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "cui-grip",
							title: t("creator.grip"),
							onPointerDown: startResize
						}),
						!codeUi ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "cui-coexist",
							role: "status",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "cui-coexist-text",
								children: t("notice.codeUi")
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "cui-coexist-close",
								"aria-label": t("notice.dismiss"),
								title: t("notice.dismiss"),
								onClick: () => {
									parts.codeUi.dismiss();
								},
								children: "×"
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("section", {
							className: "cui-pane cui-editor",
							children: parts.editor
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "cui-divider",
							title: t("creator.divider"),
							onPointerDown: startSplit
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("section", {
							className: "cui-pane cui-explorer",
							children: parts.explorer(sessionId, root)
						})
					]
				});
			};
		}
		// src/client/styles.ts
		const STYLE_OWNER = "dsh-cursor-edit-ui";
		const STYLES = `
.dce-notice {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  font-size: 12px;
  background: var(--dsw-alias-bg-layer-2);
}
.dce-notice[data-tone="warn"] { color: var(--dsw-alias-state-warn-primary); }
.dce-notice[data-tone="error"] { color: var(--dsw-alias-state-error-primary); }
.dce-notice > span { flex: 1 1 auto; }
.dce-action {
  border: none;
  border-radius: 6px;
  padding: 2px 10px;
  font: inherit;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-3);
  cursor: pointer;
}
.dce-action:hover { background: var(--dsw-alias-bg-mask-1); }
.cui-settings { display: flex; flex-direction: column; gap: 10px; font-family: var(--dsw-font-family); color: var(--dsw-alias-label-primary); }
.cui-settings-title { margin: 0; font-size: 14px; font-weight: 600; }
.cui-settings-row { display: flex; align-items: flex-start; gap: 10px; cursor: pointer; }
.cui-settings-check { flex: 0 0 auto; margin: 3px 0 0; accent-color: var(--dsw-alias-label-primary); cursor: inherit; }
.cui-settings-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.cui-settings-label { font-size: 13px; }
.cui-settings-hint, .cui-settings-note { margin: 0; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.cui-settings-error { margin: 0; font-size: 12px; color: var(--dsw-alias-state-error-primary); }
.cui-settings-actions { display: flex; justify-content: flex-end; }
.cui-settings-save { padding: 4px 14px; }
.cui-settings-save:disabled { cursor: default; opacity: 0.6; }
.dce-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 13px;
  color: var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-bg-base);
}
.cui-quote-widget { padding: 2px 0; }
.cui-quote-button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: none;
  border-radius: 6px;
  padding: 3px 8px;
  font-family: var(--dsw-font-family);
  font-size: 12px;
  line-height: 1.4;
  white-space: nowrap;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-3);
  box-shadow: 0 2px 8px var(--dsw-alias-bg-mask-1);
  cursor: pointer;
}
.cui-quote-button:hover { background: var(--dsw-alias-bg-layer-2); }
.cui-quote-key { color: var(--dsw-alias-label-secondary); }
.cui-quote-notice {
  position: absolute;
  top: 8px;
  left: 50%;
  z-index: 5;
  transform: translateX(-50%);
  max-width: calc(100% - 32px);
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 12px;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-3);
  box-shadow: 0 4px 16px var(--dsw-alias-bg-mask-1);
}
.cui-quote-chip {
  display: inline-block;
  margin: 0 2px;
  padding: 0 6px;
  border-radius: 4px;
  font-size: 0.92em;
  vertical-align: baseline;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-2);
}
.cui-quote-chip[data-interactive="true"] { cursor: pointer; }
.cui-quote-chip[data-interactive="true"]:hover { background: var(--dsw-alias-bg-mask-1); }
.cui-review-bar {
  display: flex;
  align-items: center;
  flex: none;
  margin-left: auto;
  gap: 6px;
  font-size: 12px;
  white-space: nowrap;
  color: var(--dsw-alias-label-secondary);
}
.cui-review-item { display: inline-flex; align-items: center; }
.cui-review-dot { padding-right: 6px; color: var(--dsw-alias-label-tertiary); }
.cui-review-link {
  border: none;
  padding: 0;
  font: inherit;
  color: var(--dsw-alias-label-secondary);
  background: transparent;
  cursor: pointer;
}
.cui-review-link:hover { color: var(--dsw-alias-label-primary); }
.cui-review-pill {
  border: none;
  border-radius: 4px;
  padding: 2px 8px;
  font: inherit;
  color: var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-bg-layer-3);
  cursor: pointer;
}
.cui-review-pill:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-mask-1); }
.cui-review-added { background: rgba(77, 107, 83, 0.14); }
.cui-review-deleted { color: #8c4f4b; background: rgba(140, 79, 75, 0.12); }
.cui-review-deleted[data-wrap="on"] { white-space: pre-wrap; overflow-wrap: anywhere; }
.cui-review-deleted[data-wrap="off"] { white-space: pre; overflow: hidden; }
.cui-review-actions { text-align: right; pointer-events: none; }
.cui-review-buttons { display: inline-flex; gap: 4px; padding: 1px 8px; pointer-events: auto; }
.cui-review-button {
  border: none;
  border-radius: 4px;
  padding: 0 8px;
  font-family: var(--dsw-font-family);
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-3);
  box-shadow: 0 1px 4px var(--dsw-alias-bg-mask-1);
  cursor: pointer;
}
.cui-review-button:hover { background: var(--dsw-alias-bg-layer-2); }
.cui-review-dock-wrap {
  box-sizing: border-box;
  width: 100%;
  padding: 0 calc(var(--dsh-composer-side-clearance, 16px) + var(--dsh-composer-dock-inset, 8px));
  margin: 0 auto calc(0px - var(--dsh-composer-stack-gap, 6px) - 2px);
  display: flex;
  justify-content: center;
  flex: 0 0 auto;
}
.cui-review-dock {
  box-sizing: border-box;
  width: 100%;
  max-width: calc(var(--dsh-composer-card-max-width, 100%) - 2 * var(--dsh-composer-dock-inset, 8px));
  border-radius: var(--dsw-radius-lg, 10px) var(--dsw-radius-lg, 10px) 0 0;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-bottom: none;
  background: var(--dsw-alias-bg-layer-1, var(--dsw-specific-menu));
  font-family: var(--dsw-font-family);
  font-size: 12px;
  color: var(--dsw-alias-label-primary);
  overflow: hidden;
}
.cui-review-dock-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 30px;
  padding: 3px 10px;
}
.cui-review-dock[data-expanded="true"] .cui-review-dock-head {
  border-bottom: 0.5px solid var(--dsw-alias-border-l3);
}
.cui-review-dock-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  border: none;
  padding: 2px 4px;
  border-radius: 4px;
  font: inherit;
  color: var(--dsw-alias-label-secondary);
  background: transparent;
  cursor: pointer;
}
.cui-review-dock-toggle:hover {
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-hover);
}
.cui-review-dock-chevron {
  width: 12px;
  text-align: center;
  color: var(--dsw-alias-label-tertiary);
}
.cui-review-dock-title {
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}
.cui-review-dock-stats {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;
  font-variant-numeric: tabular-nums;
}
.cui-review-stat-add { color: #4d6b53; }
.cui-review-stat-del { color: #8c4f4b; }
.cui-review-dock-bulk {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: none;
}
.cui-review-dock-list {
  max-height: 140px;
  overflow-y: auto;
  padding: 2px 4px;
}
.cui-review-dock-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 26px;
  padding: 1px 6px;
  border-radius: 6px;
}
.cui-review-dock-row:hover {
  background: var(--dsw-alias-interactive-bg-hover);
}
.cui-review-dock-file {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: 1 1 auto;
  min-width: 0;
  border: none;
  padding: 2px 0;
  font: inherit;
  color: var(--dsw-alias-label-primary);
  background: transparent;
  cursor: pointer;
  text-align: left;
}
.cui-review-dock-name {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.cui-review-dock-dir {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--dsw-alias-label-tertiary);
}
.cui-review-dock-row-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;
}
.cui-review-dock-btn {
  padding: 1px 6px;
}
/* 插件页简介含换行：dsh 详情 <p>、卡片 span、组件行 span 默认折叠空白，只改本插件。 */
[data-plugin-detail="dsh-cursor-edit-ui"] p,
[data-plugin-detail="dsh-cursor-edit-ui"] [data-plugin-row] span,
[data-plugin-package="dsh-cursor-edit-ui"] span[id],
[data-plugin-module="dsh-cursor-edit-ui"] span[id] {
  white-space: pre-line;
}
`;
		/** 热重载时按归属标记替换旧样式，避免叠两份。 */
		function installStyles() {
			document.querySelector(`style[data-plugin-css="${STYLE_OWNER}"]`)?.remove();
			const style = document.createElement("style");
			style.dataset.pluginCss = STYLE_OWNER;
			style.textContent = STYLES;
			document.head.appendChild(style);
			return () => {
				style.remove();
			};
		}
		// src/client/index.tsx
		const name = PLUGIN_NAME;
		const inject = [
			"slots",
			"locale",
			"theme",
			"documentPreviews",
			"remote",
			"remote.workspaceFiles",
			"remote.pluginManager",
			"connection"
		];
		/** 文档预览注册表里的实现 id，也是 `sidebar.right.tab.document` 插槽的键。 */
		const VIEWER_ID = `${PLUGIN_NAME}/editor`;
		function apply(ctx) {
			const platform = ctx;
			const t = platform.locale.bind(LOCALE_NAMESPACE);
			const documents = new Documents();
			const runtime = new MonacoRuntime(ASSET_PREFIX.slice(0, -1), monacoLocaleFor(platform.locale.getLocale().active));
			const applyTheme = (api) => applyEditorTheme(api, platform.theme.getTheme().active.colorScheme);
			const appearance = new AppearanceStore(DEFAULT_EDITOR_CONFIG, dshTextFont(platform.theme.getTheme()));
			platform.effect(installStyles, "dsh-cursor-edit-ui: styles");
			platform.effect(() => platform.locale.register(LOCALE_NAMESPACE, {
				zh,
				en
			}), "dsh-cursor-edit-ui: dictionaries");
			const layout = new LayoutStore();
			platform.effect(() => whileCreator(layout, installOverlayVars), "dsh-cursor-edit-ui: overlay vars while creator UI");
			const session = new CurrentSession();
			const tabs = new WorkbenchTabs();
			const read = (sessionId, path, signal) => readText(platform.remote.workspaceFiles, t, sessionId, path, signal);
			const openFile = createOpenFile({
				load: () => runtime.load(),
				read,
				documents,
				tabs,
				readFailed: t("error.readFailed")
			});
			const sessionInherit = new SessionInherit();
			let sidebar;
			platform.inject(["sidebarRight"], (scope) => {
				const sidebarRight = scope.sidebarRight;
				sidebar = sidebarRight;
				scope.effect(() => whileCreator(layout, () => installOpenIntercept(sidebarRight, (address) => claimCreatorOpen(address, session.getSnapshot()), (sessionId, path) => {
					openFile(sessionId, path);
				})), "dsh-cursor-edit-ui: file open while creator UI");
				scope.effect(() => () => {
					if (sidebar === sidebarRight) sidebar = void 0;
				}, "dsh-cursor-edit-ui: drop sidebar inherit");
			});
			const saveDeps = {
				documents,
				logger: platform.logger,
				write: (request) => writeText(platform.connection, t, request)
			};
			const autosave = new Autosave({
				documents,
				save: (key) => saveDocument(saveDeps, key, false)
			});
			platform.effect(() => autosave.watch(), "dsh-cursor-edit-ui: autosave");
			platform.effect(() => autosave.bindTabs(tabs), "dsh-cursor-edit-ui: autosave flush on tab switch");
			const guard = new CloseGuard({
				save: (key) => autosave.flush(key),
				documents,
				tabs
			});
			const quote = new QuoteFeature({
				platform,
				t,
				tabs,
				documents,
				layout,
				openFile
			});
			quote.register();
			platform.effect(() => watchCurrentFile({
				layout,
				tabs,
				session,
				connection: platform.connection,
				locale: () => platform.locale.getLocale().active,
				logger: platform.logger
			}), "dsh-cursor-edit-ui: current displayed file");
			const review = new ReviewFeature({
				platform,
				t,
				tabs,
				documents,
				layout,
				session,
				read,
				write: (request) => writeText(platform.connection, t, request),
				openFile,
				save: (key) => saveDocument(saveDeps, key, false)
			});
			review.register();
			let contextMenus;
			const Editor = createWorkbenchEditor({
				...saveDeps,
				runtime,
				tabs,
				guard,
				autosave,
				t,
				applyTheme,
				appearance,
				files: platform.remote.workspaceFiles,
				reopen: (sessionId, path) => {
					openFile(sessionId, path);
				},
				quote,
				review,
				openTabMenu: (key, point) => {
					contextMenus?.open({
						kind: TAB_MENU_KIND,
						value: { key }
					}, point);
				}
			});
			const watch = new ExternalWatch({
				changes: (sessionId, path, signal) => platform.remote.workspaceFiles.changes(sessionId, path, signal),
				read,
				load: () => runtime.load(),
				documents,
				logger: platform.logger,
				onAbsent: (tab) => {
					const wasActive = tabs.getSnapshot().active === tab.key;
					review.pending.drop(tab.sessionId, tab.path);
					tabs.close(tab.key);
					documents.dispose(tab.key);
					if (wasActive && tabs.getSnapshot().active === void 0) tabs.showMissing();
				}
			});
			const watched = () => tabs.getSnapshot().tabs.filter((tab) => documents.state(tab.key) !== void 0);
			platform.effect(() => {
				watch.sync(watched());
				const stop = tabs.subscribe(() => {
					watch.sync(watched());
				});
				return () => {
					stop();
					watch.dispose();
				};
			}, "dsh-cursor-edit-ui: external changes of open tabs");
			const follow = new FsFollow({
				tabs,
				documents,
				read,
				load: () => runtime.load(),
				unwatch: (keys) => {
					watch.drop(keys);
				},
				rewatch: () => {
					watch.sync(watched());
				}
			});
			const clipboard = { writeText: (text) => navigator.clipboard.writeText(text) };
			const reveal = (sessionId, path) => revealCall(platform.connection, sessionId, path);
			const explorer = new ExplorerController({
				list: (sessionId, path, signal) => platform.remote.workspaceFiles.list(sessionId, path, signal),
				fs: (call) => fsCall(platform.connection, call),
				follow,
				flush: (keys) => autosave.flushAll(keys),
				open: (sessionId, path) => {
					openFile(sessionId, path);
				},
				clipboard,
				reveal,
				t,
				changes: (sessionId, path, signal) => platform.remote.workspaceFiles.changes(sessionId, path, signal),
				logger: platform.logger
			});
			platform.inject(["contextMenus"], (scope) => {
				const menus = scope.contextMenus;
				scope.effect(() => {
					contextMenus = menus;
					const unregisterExplorer = menus.register({
						id: "dsh-cursor-edit-ui.explorer.actions",
						target: MENU_KIND,
						order: 100,
						resolve: (target) => menuActions(explorer, t, target)
					});
					const unregisterTab = menus.register({
						id: "dsh-cursor-edit-ui.tab.actions",
						target: TAB_MENU_KIND,
						order: 100,
						resolve: (target) => tabMenuActions({
							tabs,
							guard,
							autosave,
							clipboard,
							reveal,
							revealInTree: (path) => explorer.revealInTree(path),
							t
						}, target)
					});
					const unbindDismiss = bindMenuDismiss(() => {
						menus.close();
					});
					return () => {
						unbindDismiss();
						unregisterTab();
						unregisterExplorer();
						contextMenus = void 0;
					};
				}, "dsh-cursor-edit-ui: context menus");
			});
			const FileTree = createFileTree({
				controller: explorer,
				tabs,
				t,
				openMenu: (target, point) => {
					contextMenus?.open({
						kind: MENU_KIND,
						value: target
					}, point);
				},
				addFilesToChat: (sessionId, items) => {
					quote.addFiles(sessionId, items);
				}
			});
			platform.effect(installShellStyles, "dsh-cursor-edit-ui: shell styles");
			const codeUi = new CodeUiNotice(() => codeUiRegistered(platform.slots.entries("shell.overlay")));
			platform.effect(() => whileCreator(layout, () => {
				codeUi.check();
				return platform.slots.subscribe("shell.overlay", () => {
					codeUi.check();
				});
			}), "dsh-cursor-edit-ui: code UI coexistence while creator UI");
			platform.effect(() => platform.slots.inject("conversation.input.overlay", () => platform.slots.register({
				name: "conversation.input.overlay",
				id: "creator-ui-mode-toggle",
				order: 50,
				label: t("creator.bar")
			}, createModeBar(layout, t))), "dsh-cursor-edit-ui: mode toggle");
			platform.effect(() => platform.slots.inject("shell.overlay", () => platform.slots.register({
				name: "shell.overlay",
				id: "creator-ui-workbench",
				order: 10,
				label: t("creator.mode.creator")
			}, createWorkbench(layout, t, {
				session,
				editor: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Editor, {}),
				explorer: (sessionId, root) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(FileTree, {
					sessionId,
					root
				}),
				onSession: (sessionId, meta) => {
					guard.dismiss();
					sessionInherit.apply({
						sessionId,
						...meta
					}, tabs, {
						openFile: (id, path) => openFile(id, path),
						creator: layout.getSnapshot().mode === "creator",
						...sidebar === void 0 ? {} : { sidebar }
					});
					for (const tab of tabs.getSnapshot().tabs) documents.update(tab.key, { sessionId: tab.sessionId });
				},
				codeUi
			}))), "dsh-cursor-edit-ui: workbench");
			platform.effect(() => platform.slots.inject("conversation.input.overlay", () => platform.slots.register({
				name: "conversation.input.overlay",
				id: "creator-ui-session-watch",
				order: 999,
				label: ""
			}, createSessionWatch(session, quote.reportInput))), "dsh-cursor-edit-ui: session watch");
			const ForwardBody = createForwardBody((sessionId, path) => {
				openFile(sessionId, path);
			}, () => {
				tabs.showMissing();
			}, t);
			platform.effect(() => whileCreator(layout, () => {
				const claim = platform.documentPreviews.register({
					id: VIEWER_ID,
					extensions: TEXT_EXTENSIONS,
					priority: "extension",
					title: () => t("viewer.title"),
					loading: "renderer",
					wrap: true
				});
				const body = platform.slots.inject("sidebar.right.tab.document", () => platform.slots.register({
					name: "sidebar.right.tab.document",
					key: VIEWER_ID,
					locale: LOCALE_NAMESPACE
				}, ForwardBody));
				return () => {
					body();
					claim();
				};
			}), "dsh-cursor-edit-ui: forward while creator UI");
			platform.effect(() => platform.on("theme/change", () => {
				appearance.setDshFont(dshTextFont(platform.theme.getTheme()));
				const state = runtime.getState();
				if (state.status === "ready") applyTheme(state.api);
			}), "dsh-cursor-edit-ui: theme sync");
			let resetSettings;
			platform.inject(["configForms"], (scope) => {
				const forms = scope.configForms;
				const form = forms.get(PLUGIN_NAME);
				resetSettings = () => {
					resetEditorConfig(form);
				};
				scope.effect(() => bindEditorConfig(form, (config) => {
					appearance.setConfig(config);
				}), "dsh-cursor-edit-ui: editor settings");
				const draft = new SettingsDraft(form);
				scope.effect(() => () => {
					draft.dispose();
				}, "dsh-cursor-edit-ui: settings draft");
				const SettingsPage = createSettingsPage(draft, t);
				scope.effect(() => forms.whileServed([PLUGIN_NAME], () => scope.slots.inject("plugins.bundle.config", () => scope.slots.register({
					name: "plugins.bundle.config",
					key: PLUGIN_NAME,
					label: PLUGIN_NAME,
					locale: LOCALE_NAMESPACE
				}, SettingsPage))), "dsh-cursor-edit-ui: plugins page settings");
			});
			platform.effect(() => {
				const ended = listenPagehide(globalThis);
				let removing = false;
				const forget = () => {
					layout.forget();
					resetSettings?.();
				};
				const stopOp = platform.remote.$on?.("plugin-manager/operation", (operation) => {
					if (!isOurUninstall(operation, "dsh-cursor-edit-ui")) return;
					removing = true;
					forget();
				});
				return () => {
					if (ended()) {
						stopOp?.();
						return;
					}
					if (removing) {
						stopOp?.();
						return;
					}
					const manager = platform.remote.pluginManager;
					if (manager === void 0) return;
					waitUntilGone({
						stillInstalled: async () => (await manager.listBundles()).some((item) => item.name === "dsh-cursor-edit-ui" && item.installed),
						wait: (ms) => new Promise((resolve) => {
							setTimeout(resolve, ms);
						}),
						delayMs: 400,
						tries: 25
					}).then((gone) => {
						if (gone) forget();
					});
				};
			}, "dsh-cursor-edit-ui: forget habits on uninstall");
			platform.effect(() => () => {
				documents.disposeAll();
			}, "dsh-cursor-edit-ui: model cleanup");
		}
		exports.apply = apply;
		exports.inject = inject;
		exports.name = name;
		return module.exports;
	}
});
