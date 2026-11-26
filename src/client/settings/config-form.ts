/**
 * dsh `configForms` 服务的外观（`@deepseek-ai/dsh-client-ui-settings` 0.2.2-rc.5）。
 *
 * 后台导出的 `Config` 由 dsh 设置服务按本插件的 profile 条目 id 描述成一个命名空间；
 * 浏览器端 `configForms.get(id)` 拿到同一份值的镜像，dsh 广播 `settings/document-updated`
 * 或写入被接受时镜像刷新、`subscribe` 回调。
 */
import {
  DEFAULT_EDITOR_CONFIG,
  EDITOR_CONFIG_FIELDS,
  decodeEditorConfig,
  sameEditorConfig,
  type EditorConfig,
} from '../../shared/editor-config.ts'

export interface ConfigFormSnapshotLike {
  /** `unavailable`：dsh 没有提供这个命名空间（例如后台条目没启用）。 */
  readonly status: 'loading' | 'ready' | 'unavailable'
  readonly value: unknown
  readonly writable: boolean
  /** 写入时作版本栅栏；读到第一份之前为 undefined。 */
  readonly revision: number | undefined
}

export type SettingsPathOp = { readonly op: 'set'; readonly path: readonly string[]; readonly value: unknown }

export interface ConfigFormLike {
  getSnapshot(): ConfigFormSnapshotLike
  subscribe(listener: () => void): () => void
  /** 被 dsh 拒绝时返回 false，传输失败时 reject。 */
  mutate(ops: readonly SettingsPathOp[], expectedRevision?: number): Promise<boolean>
}

export interface ConfigFormsLike {
  get(entryId: string): ConfigFormLike
  /** 只在 dsh 提供这些命名空间时保持注册。 */
  whileServed(namespaces: readonly string[], register: () => () => void): () => void
}

/** 已就绪时立即推一次，之后每次值更新再推；还没读到值时界面保持默认。 */
export function bindEditorConfig(form: ConfigFormLike, apply: (config: EditorConfig) => void): () => void {
  const sync = (): void => {
    const snapshot = form.getSnapshot()
    if (snapshot.status === 'ready') apply(decodeEditorConfig(snapshot.value))
  }
  const stop = form.subscribe(sync)
  sync()
  return stop
}

/** 热停用 / 卸载时把插件页设置写回默认；未就绪或只读时不动。 */
export function resetEditorConfig(form: ConfigFormLike): Promise<boolean> {
  const snapshot = form.getSnapshot()
  if (snapshot.status !== 'ready' || !snapshot.writable) return Promise.resolve(false)
  if (sameEditorConfig(decodeEditorConfig(snapshot.value), DEFAULT_EDITOR_CONFIG)) return Promise.resolve(true)
  return form.mutate(
    EDITOR_CONFIG_FIELDS.map(field => ({ op: 'set', path: [field], value: DEFAULT_EDITOR_CONFIG[field] })),
    snapshot.revision,
  )
}
