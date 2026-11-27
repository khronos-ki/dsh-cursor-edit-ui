/** dsh 原生 `@file` 语法，对齐 `dsh-file-reference` 的 `formatFileMention`。 */

export type FileMentionKind = 'file' | 'directory'

function normalizePath(path: string): string {
  const slash = path.replaceAll('\\', '/')
  return path.endsWith('/') || path.endsWith('\\') ? `${slash.replace(/\/+$/u, '')}/` : slash
}

/**
 * 选中的相对路径写成发给模型的 `@path`。
 * 空白用 `@"path"`；文件夹带尾斜杠，有空白时引号按 dsh 语法不闭合。
 */
export function formatFileMention(path: string, kind: FileMentionKind): string | undefined {
  const relative = normalizePath(path)
  const withSlash = kind === 'directory' && !relative.endsWith('/') ? `${relative}/` : relative
  if (withSlash === '' || withSlash === '/') return undefined
  if (/[\u0000-\u001f\u007f-\u009f"]/u.test(withSlash)) return undefined
  if (!/\s/u.test(withSlash)) return `@${withSlash}`
  return kind === 'directory' ? `@"${withSlash}` : `@"${withSlash}"`
}
