import { Marked } from 'marked'

export function isMarkdownPath(path: string): boolean {
  return /\.(?:md|markdown|mdx)$/i.test(path)
}

export interface Frontmatter {
  /** 两条 `---` 之间的原文（换行统一为 `\n`）。 */
  readonly raw: string
  /** 按行 `key: value` 拆出的键值；有一行拆不了就是 `undefined`，界面原样等宽显示 `raw`。 */
  readonly entries: readonly (readonly [string, string])[] | undefined
}

const OPEN = /^---[ \t]*\r?\n/
const CLOSE = /^(?:---|\.\.\.)[ \t]*$/
const ENTRY = /^([^\s:#-][^:]*?):(?:[ \t]+(.*))?$/
const LIST_ITEM = /^[ \t]+-[ \t]*(.*)$/

function unquote(value: string): string {
  const trimmed = value.trim()
  const quoted = trimmed.length >= 2 && (trimmed[0] === '"' || trimmed[0] === "'") && trimmed.endsWith(trimmed[0])
  return quoted ? trimmed.slice(1, -1) : trimmed
}

function parseEntries(lines: readonly string[]): [string, string][] | undefined {
  const entries: [string, string][] = []
  for (const line of lines) {
    if (line.trim() === '' || line.trimStart().startsWith('#')) continue
    const item = LIST_ITEM.exec(line)
    const last = entries.at(-1)
    if (item !== null && last !== undefined) {
      last[1] = last[1] === '' ? unquote(item[1] ?? '') : `${last[1]}, ${unquote(item[1] ?? '')}`
      continue
    }
    const entry = ENTRY.exec(line)
    if (entry === null) return undefined
    entries.push([entry[1]?.trim() ?? '', unquote(entry[2] ?? '')])
  }
  return entries
}

/** 只认文件最开头的 `---` 与其后第一条 `---` / `...`；没闭合就整篇当正文。 */
export function splitFrontmatter(text: string): { readonly frontmatter: Frontmatter | undefined; readonly body: string } {
  const source = text.startsWith('\uFEFF') ? text.slice(1) : text
  const open = OPEN.exec(source)
  if (open === null) return { frontmatter: undefined, body: text }
  const lines: string[] = []
  let offset = open[0].length
  while (offset <= source.length) {
    const newline = source.indexOf('\n', offset)
    const end = newline < 0 ? source.length : newline + 1
    const line = source.slice(offset, end).replace(/\r?\n$/, '')
    if (CLOSE.test(line)) {
      return { frontmatter: { raw: lines.join('\n'), entries: parseEntries(lines) }, body: source.slice(end) }
    }
    if (newline < 0) break
    lines.push(line)
    offset = end
  }
  return { frontmatter: undefined, body: text }
}

export type ImageSource =
  | { readonly kind: 'direct'; readonly url: string }
  /** 相对路径按当前文件所在目录解析，经 `readBytes` 读盘。 */
  | { readonly kind: 'local'; readonly path: string }
  | { readonly kind: 'blocked' }

export function classifyImage(src: string): ImageSource {
  const value = src.trim()
  if (value === '' || value.startsWith('//')) return { kind: 'blocked' }
  if (/^https?:\/\//i.test(value) || /^data:image\//i.test(value)) return { kind: 'direct', url: value }
  if (!/^[a-z]:[\\/]/i.test(value) && /^[a-z][a-z0-9+.-]*:/i.test(value)) return { kind: 'blocked' }
  const path = value.replace(/[?#].*$/, '')
  try {
    return { kind: 'local', path: decodeURIComponent(path) }
  } catch {
    return { kind: 'local', path }
  }
}

const MIME: Readonly<Record<string, string>> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp',
  svg: 'image/svg+xml', bmp: 'image/bmp', ico: 'image/x-icon', avif: 'image/avif',
}

export function imageMime(path: string): string {
  const extension = /\.([a-z0-9]+)$/i.exec(path)?.[1]?.toLowerCase()
  return extension === undefined ? '' : MIME[extension] ?? ''
}

function escapeHtml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
}

function titleAttr(title: string | null | undefined): string {
  return title === null || title === undefined || title === '' ? '' : ` title="${escapeHtml(title)}"`
}

const CLICKABLE_LINK = /^(?:https?:\/\/|mailto:)/i

const CODE_LANG_ALIAS: Readonly<Record<string, string>> = {
  ps: 'powershell', ps1: 'powershell', pwsh: 'powershell',
  sh: 'shell', bash: 'shell', zsh: 'shell',
  js: 'javascript', mjs: 'javascript', cjs: 'javascript', jsx: 'javascript',
  ts: 'typescript', mts: 'typescript', cts: 'typescript', tsx: 'typescript',
  py: 'python', rb: 'ruby', rs: 'rust', yml: 'yaml', golang: 'go',
  'c++': 'cpp', cc: 'cpp', cxx: 'cpp', hpp: 'cpp',
  'c#': 'csharp', cs: 'csharp',
  md: 'markdown', htm: 'html',
  postgres: 'pgsql', postgresql: 'pgsql', pg: 'pgsql',
  docker: 'dockerfile',
}

/** 提取围栏首词并映射常见别名为 Monaco 语言 ID；空白返回 `undefined`。 */
export function normalizeCodeLang(lang: string | undefined): string | undefined {
  const token = lang?.trim().split(/\s+/)[0]?.toLowerCase()
  if (token === undefined || token === '') return undefined
  return CODE_LANG_ALIAS[token] ?? token
}

/** Monaco `colorize` 用 `\u00a0` / `&nbsp;` 占位且末尾多一个 `<br/>`；还原普通空格好让 `pre-wrap` 按词折行。 */
export function formatColorizedHtml(html: string): string {
  return html.replaceAll('\u00a0', ' ').replaceAll('&nbsp;', ' ').replace(/<br\s*\/?>\s*$/i, '')
}

// 原文里的 HTML 不执行：注释去掉，其余转义成文字。链接只放行 http(s) / mailto，点击由预览接管。
const renderer = new Marked({
  gfm: true,
  // 小说常一行一句：单个换行就换行，不把中文句子并成一行再插空格。
  breaks: true,
  async: false,
  renderer: {
    code({ text, lang }) {
      const normalized = normalizeCodeLang(lang)
      const langAttr = normalized === undefined ? '' : ` data-lang="${escapeHtml(normalized)}"`
      return `<pre class="cui-md-pre"><code class="cui-md-code"${langAttr}>${escapeHtml(text)}</code></pre>\n`
    },
    html({ text, block }) {
      const visible = text.replace(/<!--[\s\S]*?(?:-->|$)/g, '')
      if (visible.trim() === '') return ''
      return block ? `<pre class="cui-md-html">${escapeHtml(visible.trimEnd())}</pre>\n` : escapeHtml(visible)
    },
    link({ href, title, tokens }) {
      const inner = this.parser.parseInline(tokens)
      if (!CLICKABLE_LINK.test(href)) return `<span class="cui-md-link-inert" title="${escapeHtml(href)}">${inner}</span>`
      return `<a class="cui-md-link" href="${escapeHtml(href)}"${titleAttr(title)}>${inner}</a>`
    },
    image({ href, title, text }) {
      const source = classifyImage(href)
      if (source.kind === 'blocked') return `<span class="cui-md-img-blocked">${escapeHtml(text)}</span>`
      const where = source.kind === 'direct' ? `src="${escapeHtml(source.url)}"` : `data-cui-local="${escapeHtml(source.path)}"`
      return `<img class="cui-md-img" ${where} alt="${escapeHtml(text)}"${titleAttr(title)}>`
    },
  },
})

/** 正文（已去掉 frontmatter）转 HTML；本地图片只留 `data-cui-local`，由预览读盘后填 `src`。 */
export function renderMarkdown(body: string): string {
  return renderer.parse(body) as string
}

export interface ShortcutEvent {
  readonly key: string
  readonly code: string
  readonly ctrlKey: boolean
  readonly metaKey: boolean
  readonly shiftKey: boolean
  readonly altKey: boolean
}

export function isPreviewShortcut(event: ShortcutEvent): boolean {
  return (event.ctrlKey || event.metaKey) && event.shiftKey && !event.altKey
    && (event.code === 'KeyV' || event.key.toLowerCase() === 'v')
}
