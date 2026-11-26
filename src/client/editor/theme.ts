/** dsh 主题变量 → Monaco 主题。Monaco 0.57 只认 `#rrggbb` / `#rrggbbaa`，rgb / color() 会抛错。 */

import type { MonacoApi } from './runtime.ts'

export type ColorScheme = 'light' | 'dark'

export interface ThemePalette {
  readonly base?: string | undefined
  readonly layer2?: string | undefined
  readonly layer3?: string | undefined
  readonly border1?: string | undefined
  readonly border2?: string | undefined
  readonly selection?: string | undefined
  readonly hover?: string | undefined
  readonly accent?: string | undefined
  readonly primary?: string | undefined
  readonly secondary?: string | undefined
  readonly link?: string | undefined
  readonly error?: string | undefined
  readonly warn?: string | undefined
}

export interface ThemeRule {
  readonly token: string
  readonly foreground?: string
  readonly fontStyle?: string
}

export interface EditorThemeData {
  readonly base: 'vs' | 'vs-dark'
  readonly inherit: true
  readonly rules: readonly ThemeRule[]
  readonly colors: Readonly<Record<string, string>>
}

const THEME_PREFIX = 'dsh-cursor-edit-ui-'
const HEX = /^#([0-9a-f]{3,8})$/iu
const SENTINEL = 'rgb(1, 2, 3)'

const VARS = {
  base: '--dsw-alias-bg-base',
  layer2: '--dsw-alias-bg-layer-2',
  layer3: '--dsw-alias-bg-layer-3',
  border1: '--dsw-alias-border-l1',
  border2: '--dsw-alias-border-l2',
  selection: '--dsw-alias-bg-document-selection',
  hover: '--dsw-alias-interactive-bg-hover',
  accent: '--dsw-alias-brand-primary',
  accentAlt: '--dsw-alias-brand-primary-new-colorprimary-new-color',
  primary: '--dsw-alias-label-primary',
  secondary: '--dsw-alias-label-secondary',
  link: '--dsw-alias-link',
  error: '--dsw-alias-state-error-primary',
  warn: '--dsw-alias-state-warn-primary',
} as const

export function schemeThemeId(scheme: ColorScheme): string {
  return `${THEME_PREFIX}${scheme}`
}

function byteHex(value: number): string {
  return Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0')
}

function splitChannels(body: string): { readonly rgb: readonly number[]; readonly alpha: number } | undefined {
  const slash = body.indexOf('/')
  const rgbPart = slash < 0 ? body : body.slice(0, slash)
  const alphaPart = slash < 0 ? undefined : body.slice(slash + 1).trim()
  const parts = rgbPart.trim().split(/[\s,]+/u).filter(part => part.length > 0)
  const rgbParts = parts.length === 4 && alphaPart === undefined ? parts.slice(0, 3) : parts
  const rgb = rgbParts.map(part => Number.parseFloat(part))
  if (rgb.length !== 3 || rgb.some(channel => !Number.isFinite(channel))) return undefined
  const alphaRaw = alphaPart ?? (parts.length === 4 ? parts[3] : undefined)
  const alpha = alphaRaw === undefined ? 1 : Number.parseFloat(alphaRaw)
  if (!Number.isFinite(alpha)) return undefined
  return { rgb, alpha }
}

function hexFromRgb(rgb: readonly number[], alpha: number, scale: number): string {
  const body = rgb.map(channel => byteHex(channel * scale)).join('')
  return alpha < 1 ? `#${body}${byteHex(alpha * 255)}` : `#${body}`
}

export function toHexColor(value: string): string | undefined {
  const text = value.trim()
  if (text.length === 0) return undefined
  const hex = HEX.exec(text)
  if (hex !== null) {
    const digits = (hex[1] ?? '').toLowerCase()
    if (digits.length === 3 || digits.length === 4) {
      const expanded = [...digits].map(digit => digit + digit).join('')
      return `#${expanded}`
    }
    if (digits.length === 6 || digits.length === 8) return `#${digits}`
    return undefined
  }
  const rgb = /^(?:rgb|rgba)\((.+)\)$/iu.exec(text)
  if (rgb !== null) {
    const channels = splitChannels(rgb[1] ?? '')
    return channels === undefined ? undefined : hexFromRgb(channels.rgb, channels.alpha, 1)
  }
  const srgb = /^color\(srgb\s+(.+)\)$/iu.exec(text)
  if (srgb !== null) {
    const channels = splitChannels(srgb[1] ?? '')
    return channels === undefined ? undefined : hexFromRgb(channels.rgb, channels.alpha, 255)
  }
  return undefined
}

export function tokenForeground(hex: string): string {
  return hex.startsWith('#') ? hex.slice(1).toLowerCase() : hex.toLowerCase()
}

/** 用探针元素让浏览器把 `var(--x)` / `color-mix()` 算成最终色。 */
export function resolveCssColor(variable: string): string | undefined {
  if (typeof document === 'undefined') return undefined
  const host = document.body
  if (host === null) return undefined
  const probe = document.createElement('span')
  probe.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;color:var(${variable}, ${SENTINEL})`
  host.appendChild(probe)
  try {
    const value = getComputedStyle(probe).color.trim()
    return value.length === 0 || value.replace(/\s+/gu, '') === SENTINEL.replace(/\s+/gu, '') ? undefined : value
  } finally {
    probe.remove()
  }
}

export function readPalette(resolveColor: (variable: string) => string | undefined): ThemePalette {
  const hex = (variable: string): string | undefined => {
    const raw = resolveColor(variable)
    return raw === undefined ? undefined : toHexColor(raw)
  }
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
    warn: hex(VARS.warn),
  }
}

function themeColors(palette: ThemePalette): Record<string, string> {
  const colors: Record<string, string> = {}
  const set = (key: string, value: string | undefined): void => {
    if (value !== undefined) colors[key] = value
  }
  const widget = palette.layer3 ?? palette.layer2
  set('editor.background', palette.base)
  set('editor.foreground', palette.primary)
  set('editorGutter.background', palette.base)
  set('editorLineNumber.foreground', palette.secondary)
  set('editorLineNumber.activeForeground', palette.primary)
  set('editor.lineHighlightBackground', palette.hover ?? palette.layer2)
  set('editor.selectionBackground', palette.selection)
  set('editor.inactiveSelectionBackground', palette.selection)
  set('editor.selectionHighlightBackground', palette.selection)
  set('editorCursor.foreground', palette.accent ?? palette.primary)
  set('editorIndentGuide.background1', palette.border1)
  set('editorIndentGuide.activeBackground1', palette.border2)
  set('editorWidget.background', widget)
  set('editorWidget.border', palette.border2)
  set('editorHoverWidget.background', widget)
  set('editorHoverWidget.border', palette.border2)
  set('editorSuggestWidget.background', widget)
  set('editorSuggestWidget.border', palette.border2)
  set('editorSuggestWidget.selectedBackground', palette.hover ?? palette.layer2)
  set('menu.background', widget)
  set('menu.foreground', palette.primary)
  set('menu.border', palette.border2)
  set('menu.separatorBackground', palette.border1)
  set('menu.selectionBackground', palette.hover ?? palette.selection)
  set('menu.selectionForeground', palette.primary)
  set('editorError.foreground', palette.error)
  set('editorWarning.foreground', palette.warn)
  set('scrollbarSlider.background', palette.border2)
  set('scrollbarSlider.hoverBackground', palette.border2)
  set('input.background', widget)
  set('input.border', palette.border2)
  return colors
}

/** Cursor Solarized 的语法高亮色（覆盖 Monaco vs 自带的绿注释、红字符串、深蓝变量）。 */
const SYNTAX = {
  blue: '#268bd2',
  cyan: '#2aa198',
  magenta: '#d33682',
  green: '#859900',
  yellow: '#b58900',
  red: '#dc322f',
  comment: '#93a1a1',
} as const

function tokenRules(palette: ThemePalette): ThemeRule[] {
  const rules: ThemeRule[] = []
  const ink = (token: string, color: string | undefined, fontStyle?: string): void => {
    if (color === undefined) return
    rules.push(fontStyle === undefined
      ? { token, foreground: tokenForeground(color) }
      : { token, foreground: tokenForeground(color), fontStyle })
  }
  ink('', palette.primary)
  ink('delimiter', palette.primary)
  ink('delimiter.html', palette.primary)
  ink('comment', SYNTAX.comment, 'italic')
  ink('comment.md', SYNTAX.comment, 'italic')
  for (const token of ['string', 'attribute.value', 'string.value.json', 'string.yaml', 'string.sql', 'string.html']) {
    ink(token, SYNTAX.cyan)
  }
  for (const token of ['number', 'number.hex', 'attribute.value.number', 'attribute.value.unit']) {
    ink(token, SYNTAX.magenta)
  }
  for (const token of ['variable', 'variable.predefined', 'variable.parameter', 'key', 'string.key.json', 'tag']) {
    ink(token, SYNTAX.blue)
  }
  for (const token of ['keyword', 'keyword.flow', 'keyword.json']) {
    ink(token, SYNTAX.green)
  }
  ink('type', SYNTAX.yellow)
  ink('constant', SYNTAX.yellow)
  ink('regexp', SYNTAX.red)
  ink('invalid', SYNTAX.red)
  ink('attribute.name', SYNTAX.comment)
  ink('annotation', SYNTAX.comment)
  ink('metatag', SYNTAX.comment)
  ink('keyword.md', SYNTAX.blue, 'bold')
  ink('keyword.table.header.md', SYNTAX.blue, 'bold')
  ink('strong.md', SYNTAX.magenta, 'bold')
  ink('emphasis.md', SYNTAX.magenta, 'italic')
  ink('variable.md', SYNTAX.cyan)
  ink('variable.source.md', SYNTAX.cyan)
  ink('string.link.md', palette.link)
  ink('string.md', palette.secondary)
  ink('meta.separator.md', palette.secondary)
  return rules
}

export function buildEditorTheme(scheme: ColorScheme, palette: ThemePalette): EditorThemeData {
  return {
    base: scheme === 'dark' ? 'vs-dark' : 'vs',
    inherit: true,
    rules: tokenRules(palette),
    colors: themeColors(palette),
  }
}

function monacoRule(rule: ThemeRule): { token: string; foreground?: string; fontStyle?: string } {
  const next: { token: string; foreground?: string; fontStyle?: string } = { token: rule.token }
  if (rule.foreground !== undefined) next.foreground = rule.foreground
  if (rule.fontStyle !== undefined) next.fontStyle = rule.fontStyle
  return next
}

export function applyEditorTheme(api: MonacoApi, scheme: ColorScheme): string {
  const id = schemeThemeId(scheme)
  const data = buildEditorTheme(scheme, readPalette(resolveCssColor))
  api.editor.defineTheme(id, {
    base: data.base,
    inherit: true,
    rules: data.rules.map(monacoRule),
    colors: { ...data.colors },
  })
  api.editor.setTheme(id)
  return id
}
