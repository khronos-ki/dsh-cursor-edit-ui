import { decodeEditorConfig, EDITOR_CONFIG_FIELDS, type EditorConfig, type EditorConfigField } from '../../shared/editor-config.ts'
import type { ConfigFormLike, ConfigFormSnapshotLike, SettingsPathOp } from './config-form.ts'

export interface SettingsPageState {
  readonly status: ConfigFormSnapshotLike['status']
  readonly writable: boolean
  /** dsh 那边当前生效的值。 */
  readonly value: EditorConfig
  /** 页面上显示的值：生效值叠上暂存的改动。 */
  readonly draft: EditorConfig
  readonly dirty: boolean
  readonly saving: boolean
  readonly failed: boolean
}

/** 插件页表单：dsh 插件页的约定是改动只暂存，点保存才写，离开页面丢弃草稿。 */
export class SettingsDraft {
  readonly #form: ConfigFormLike
  #edits: Partial<Record<EditorConfigField, boolean>> = {}
  #saving = false
  #failed = false
  #snapshot: SettingsPageState
  readonly #listeners = new Set<() => void>()
  readonly #unsubscribe: () => void

  constructor(form: ConfigFormLike) {
    this.#form = form
    this.#snapshot = this.#derive()
    this.#unsubscribe = form.subscribe(() => { this.#publish() })
  }

  readonly getSnapshot = (): SettingsPageState => this.#snapshot

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => { this.#listeners.delete(listener) }
  }

  edit(field: EditorConfigField, value: boolean): void {
    this.#edits = { ...this.#edits, [field]: value }
    this.#failed = false
    this.#publish()
  }

  discard(): void {
    this.#edits = {}
    this.#failed = false
    this.#publish()
  }

  async save(): Promise<void> {
    const state = this.#snapshot
    if (this.#saving || !state.dirty || state.status !== 'ready' || !state.writable) return
    const ops: SettingsPathOp[] = EDITOR_CONFIG_FIELDS
      .filter(field => state.draft[field] !== state.value[field])
      .map(field => ({ op: 'set', path: [field], value: state.draft[field] }))
    this.#saving = true
    this.#failed = false
    this.#publish()
    let accepted = false
    try {
      accepted = await this.#form.mutate(ops, this.#form.getSnapshot().revision)
    } catch {
      accepted = false
    }
    this.#saving = false
    if (accepted) this.#edits = {}
    else this.#failed = true
    this.#publish()
  }

  dispose(): void {
    this.#unsubscribe()
    this.#listeners.clear()
  }

  #derive(): SettingsPageState {
    const form = this.#form.getSnapshot()
    const value = decodeEditorConfig(form.value)
    const draft = { ...value, ...this.#edits }
    return {
      status: form.status,
      writable: form.writable,
      value,
      draft,
      dirty: EDITOR_CONFIG_FIELDS.some(field => draft[field] !== value[field]),
      saving: this.#saving,
      failed: this.#failed,
    }
  }

  #publish(): void {
    this.#snapshot = this.#derive()
    for (const listener of this.#listeners) listener()
  }
}
