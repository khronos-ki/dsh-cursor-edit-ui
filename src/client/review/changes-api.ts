import type { Hunk } from './baseline.ts'

/**
 * dsh 的轮次改动路由（`dsh-client-ui-deliverables` 同用）：相对文档地址的 GET，
 * 凭窗口自身的登录态认证；会话释放后 404。
 */
const SUMMARY_ROUTE = 'api/changes.summary'
const DIFF_ROUTE = 'api/changes.diff'

export interface ChangedFile {
  /** 在会话工作目录内为相对路径（Windows 保留原生分隔符），否则为绝对路径。 */
  readonly path: string
  readonly binary?: true
  readonly oversized?: true
}

export interface ChangesSummary {
  readonly turn: number
  readonly files: readonly ChangedFile[]
}

export type FileDiff =
  | { readonly kind: 'text'; readonly before: boolean; readonly after: boolean; readonly coarse: boolean; readonly hunks: readonly Hunk[] }
  | { readonly kind: 'binary' | 'oversized' }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

export function isChangesSummary(value: unknown): value is ChangesSummary {
  if (!isRecord(value) || !isCount(value.turn) || !Array.isArray(value.files)) return false
  return value.files.every(file => isRecord(file) && typeof file.path === 'string' && file.path !== '')
}

function isHunk(value: unknown): value is Hunk {
  if (!isRecord(value)) return false
  const { oldStart, oldLines, newStart, newLines, lines } = value
  return [oldStart, oldLines, newStart, newLines].every(isCount)
    && Array.isArray(lines) && lines.every(line => typeof line === 'string' && /^[+ -]/u.test(line))
}

export function isFileDiff(value: unknown): value is FileDiff {
  if (!isRecord(value)) return false
  if (value.kind === 'binary' || value.kind === 'oversized') return true
  return value.kind === 'text' && typeof value.before === 'boolean' && typeof value.after === 'boolean'
    && typeof value.coarse === 'boolean' && Array.isArray(value.hunks) && value.hunks.every(isHunk)
}

export function summaryUrl(sessionId: string, seq: number): string {
  return `${SUMMARY_ROUTE}?${new URLSearchParams({ sessionId, seq: String(seq) }).toString()}`
}

export function diffUrl(sessionId: string, seq: number, index: number): string {
  return `${DIFF_ROUTE}?${new URLSearchParams({ sessionId, seq: String(seq), index: String(index) }).toString()}`
}

/** @returns 解析后的 JSON；非 2xx（含会话已释放的 404）为 `undefined`。 */
export async function getJson(url: string, signal?: AbortSignal): Promise<unknown> {
  const response = await fetch(url, signal === undefined ? {} : { signal })
  if (!response.ok) return undefined
  return response.json() as Promise<unknown>
}
