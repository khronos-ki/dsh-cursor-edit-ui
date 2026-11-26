import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  classifyImage, formatColorizedHtml, imageMime, isMarkdownPath, isPreviewShortcut, normalizeCodeLang, renderMarkdown, splitFrontmatter,
} from '../src/client/editor/markdown.ts'

test('只有 .md / .markdown / .mdx 可以预览', () => {
  assert.equal(isMarkdownPath('D:/book/第一章.md'), true)
  assert.equal(isMarkdownPath('D:\\book\\README.MARKDOWN'), true)
  assert.equal(isMarkdownPath('/x/post.mdx'), true)
  assert.equal(isMarkdownPath('/x/notes.txt'), false)
  assert.equal(isMarkdownPath('/x/md'), false)
})

test('开头 --- 包起来的是 frontmatter，按行拆成键值，正文不含它', () => {
  const { frontmatter, body } = splitFrontmatter('---\r\ntitle: "第一章"\r\nstatus: draft\r\n---\r\n# 正文\r\n')
  assert.deepEqual(frontmatter?.entries, [['title', '第一章'], ['status', 'draft']])
  assert.equal(body, '# 正文\r\n')
})

test('frontmatter 里的缩进列表并到上一个键', () => {
  const { frontmatter } = splitFrontmatter('---\ntags:\n  - 悬疑\n  - 长篇\nwords: 3000\n---\n')
  assert.deepEqual(frontmatter?.entries, [['tags', '悬疑, 长篇'], ['words', '3000']])
})

test('解析不了的 frontmatter 原样保留、不给键值', () => {
  const { frontmatter, body } = splitFrontmatter('\uFEFF---\nauthor:\n  name: 某人\n---\n正文')
  assert.equal(frontmatter?.entries, undefined)
  assert.equal(frontmatter?.raw, 'author:\n  name: 某人')
  assert.equal(body, '正文')
})

test('没有闭合的 --- 或不在开头时不算 frontmatter', () => {
  assert.deepEqual(splitFrontmatter('---\ntitle: x\n正文'), { frontmatter: undefined, body: '---\ntitle: x\n正文' })
  assert.deepEqual(splitFrontmatter('正文\n---\na: b\n---\n'), { frontmatter: undefined, body: '正文\n---\na: b\n---\n' })
})

test('图片地址：网络与 data 图直接用，相对与绝对路径读盘，其它协议拦掉', () => {
  assert.deepEqual(classifyImage('https://example.com/a.png'), { kind: 'direct', url: 'https://example.com/a.png' })
  assert.deepEqual(classifyImage('data:image/png;base64,AAAA'), { kind: 'direct', url: 'data:image/png;base64,AAAA' })
  assert.deepEqual(classifyImage('images/%E5%B0%81%E9%9D%A2.png?v=2#x'), { kind: 'local', path: 'images/封面.png' })
  assert.deepEqual(classifyImage('../插图/a b.jpg'), { kind: 'local', path: '../插图/a b.jpg' })
  assert.deepEqual(classifyImage('D:\\book\\cover.png'), { kind: 'local', path: 'D:\\book\\cover.png' })
  assert.deepEqual(classifyImage('bad%E5.png'), { kind: 'local', path: 'bad%E5.png' })
  assert.deepEqual(classifyImage('javascript:alert(1)'), { kind: 'blocked' })
  assert.deepEqual(classifyImage('file:///C:/x.png'), { kind: 'blocked' })
  assert.deepEqual(classifyImage('//evil.example/x.png'), { kind: 'blocked' })
  assert.deepEqual(classifyImage('   '), { kind: 'blocked' })
})

test('图片 MIME 按扩展名，SVG 必须带类型才能显示', () => {
  assert.equal(imageMime('a/b.SVG'), 'image/svg+xml')
  assert.equal(imageMime('a.jpeg'), 'image/jpeg')
  assert.equal(imageMime('a.webp'), 'image/webp')
  assert.equal(imageMime('a.unknown'), '')
})

test('渲染标题、段落、列表', () => {
  const html = renderMarkdown('# 标题\n\n第一段\n\n- 甲\n- 乙\n')
  assert.match(html, /<h1>标题<\/h1>/)
  assert.match(html, /<p>第一段<\/p>/)
  assert.match(html, /<ul>\s*<li>甲<\/li>\s*<li>乙<\/li>\s*<\/ul>/)
})

test('原文里的 HTML 一律转义，注释直接去掉', () => {
  const html = renderMarkdown('<script>alert(1)</script>\n\n段落 <img src=x onerror="alert(1)"> 尾\n\n<!-- 备注 -->\n')
  assert.doesNotMatch(html, /<script/i)
  assert.doesNotMatch(html, /<img src=x/i)
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/)
  assert.match(html, /&lt;img src=x onerror=&quot;alert\(1\)&quot;&gt;/)
  assert.doesNotMatch(html, /备注/)
})

test('只有 http(s) / mailto 链接成为可点链接，其它只显示文字', () => {
  const html = renderMarkdown('[官网](https://example.com "t") [坏](javascript:alert(1)) [下一章](./ch2.md) <https://a.example>')
  assert.match(html, /<a class="cui-md-link" href="https:\/\/example\.com" title="t">官网<\/a>/)
  assert.match(html, /<a class="cui-md-link" href="https:\/\/a\.example">https:\/\/a\.example<\/a>/)
  assert.doesNotMatch(html, /href="javascript/)
  assert.match(html, /<span class="cui-md-link-inert" title="javascript:alert\(1\)">坏<\/span>/)
  assert.match(html, /<span class="cui-md-link-inert" title=".\/ch2.md">下一章<\/span>/)
})

test('本地图片留占位等读盘，网络图片直接给地址，被拦的只显示替代文字', () => {
  const html = renderMarkdown('![封面](images/cover.png) ![远程](https://example.com/a.png) ![坏](javascript:x)')
  assert.match(html, /<img class="cui-md-img" data-cui-local="images\/cover.png" alt="封面">/)
  assert.match(html, /<img class="cui-md-img" src="https:\/\/example.com\/a.png" alt="远程">/)
  assert.match(html, /<span class="cui-md-img-blocked">坏<\/span>/)
})

test('属性值里的引号被转义', () => {
  const html = renderMarkdown('![a" onload="x](p.png)')
  assert.doesNotMatch(html, /" onload="/)
})

test('围栏代码块标注归一化后的语言，供 Monaco colorize 着色', () => {
  assert.equal(normalizeCodeLang('PowerShell'), 'powershell')
  assert.equal(normalizeCodeLang('ps1'), 'powershell')
  assert.equal(normalizeCodeLang('bash'), 'shell')
  assert.equal(normalizeCodeLang('sh'), 'shell')
  assert.equal(normalizeCodeLang('ts title="a.ts"'), 'typescript')
  assert.equal(normalizeCodeLang('js'), 'javascript')
  assert.equal(normalizeCodeLang('py'), 'python')
  assert.equal(normalizeCodeLang('yml'), 'yaml')
  assert.equal(normalizeCodeLang('   '), undefined)
  assert.equal(normalizeCodeLang(undefined), undefined)

  const withLang = renderMarkdown('```ps1\n$env:A = "1"\n```\n')
  assert.match(withLang, /<pre class="cui-md-pre"><code class="cui-md-code" data-lang="powershell">\$env:A = &quot;1&quot;<\/code><\/pre>/)

  const plain = renderMarkdown('```\nplain text\n```\n')
  assert.match(plain, /<pre class="cui-md-pre"><code class="cui-md-code">plain text<\/code><\/pre>/)
  assert.doesNotMatch(plain, /data-lang=/)
})

test('Monaco colorize 输出里的不换行空格转普通空格并去掉末尾多余 br', () => {
  const raw = '<span><span class="mtk8">#\u00a01.&nbsp;数据库</span></span><br/><span><span class="mtk1">go\u00a0test</span></span><br/>'
  assert.equal(
    formatColorizedHtml(raw),
    '<span><span class="mtk8"># 1. 数据库</span></span><br/><span><span class="mtk1">go test</span></span>',
  )
})

test('Ctrl+Shift+V（mac 为 Cmd）才算切换快捷键', () => {
  const base = { key: 'V', code: 'KeyV', ctrlKey: true, metaKey: false, shiftKey: true, altKey: false }
  assert.equal(isPreviewShortcut(base), true)
  assert.equal(isPreviewShortcut({ ...base, ctrlKey: false, metaKey: true }), true)
  assert.equal(isPreviewShortcut({ ...base, shiftKey: false }), false)
  assert.equal(isPreviewShortcut({ ...base, altKey: true }), false)
  assert.equal(isPreviewShortcut({ ...base, key: 'c', code: 'KeyC' }), false)
})
