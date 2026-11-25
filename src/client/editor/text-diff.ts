export interface TextEdit {
  /** `before` 中被替换区间的 UTF-16 偏移，左闭右开。 */
  readonly start: number
  readonly end: number
  readonly text: string
}

function isHighSurrogate(code: number): boolean {
  return code >= 0xd800 && code <= 0xdbff
}

function isLowSurrogate(code: number): boolean {
  return code >= 0xdc00 && code <= 0xdfff
}

/** 去掉公共前后缀后的单段替换：只动变了的地方，光标和撤销步骤不被整篇替换打乱。 */
export function minimalEdit(before: string, after: string): TextEdit | undefined {
  if (before === after) return undefined
  const limit = Math.min(before.length, after.length)
  let prefix = 0
  while (prefix < limit && before.charCodeAt(prefix) === after.charCodeAt(prefix)) prefix++
  if (prefix > 0 && isHighSurrogate(before.charCodeAt(prefix - 1))) prefix--
  let suffix = 0
  while (suffix < limit - prefix
    && before.charCodeAt(before.length - 1 - suffix) === after.charCodeAt(after.length - 1 - suffix)) suffix++
  if (suffix > 0 && isLowSurrogate(before.charCodeAt(before.length - suffix))) suffix--
  return { start: prefix, end: before.length - suffix, text: after.slice(prefix, after.length - suffix) }
}
