/** 任意文本。HTML / CSV / SVG 的 dsh 预览仍在下拉里，不独占。图片、PDF、Office 不接管。 */
export const TEXT_EXTENSIONS = [
  'md', 'markdown', 'mdx', 'txt', 'text', 'log',
  'html', 'htm', 'xhtml', 'svg', 'csv', 'tsv',
  'json', 'jsonc', 'json5', 'yaml', 'yml', 'toml', 'ini', 'cfg', 'conf', 'env', 'properties',
  'xml', 'css', 'scss', 'less',
  'js', 'mjs', 'cjs', 'jsx', 'ts', 'mts', 'cts', 'tsx',
  'vue', 'svelte', 'astro',
  'py', 'go', 'rs', 'java', 'kt', 'c', 'h', 'cc', 'cpp', 'hpp', 'cs', 'rb', 'php', 'lua', 'swift', 'dart',
  'sh', 'bash', 'zsh', 'ps1', 'bat', 'cmd', 'sql', 'graphql', 'proto', 'dockerfile', 'gitignore',
] as const

/** 文件名（含 `.gitignore` 这种点开头）是否落在文本接管范围。没有后缀的（Makefile、LICENSE）也当文本。 */
export function isTextPath(path: string): boolean {
  const normalized = path.replaceAll('\\', '/').toLowerCase()
  const name = normalized.slice(normalized.lastIndexOf('/') + 1)
  if (name === '' || name === '.' || name === '..') return false
  if (TEXT_EXTENSIONS.some(extension => name.endsWith(`.${extension}`))) return true
  const rest = name.startsWith('.') ? name.slice(1) : name
  return rest !== '' && !rest.includes('.')
}
