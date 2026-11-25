import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolveAssetPath } from '../src/routes/assets.ts'

test('白名单扩展名按 Content-Type 放行', () => {
  assert.deepEqual(resolveAssetPath('loader.js'), { relativePath: 'loader.js', contentType: 'text/javascript; charset=utf-8' })
  assert.deepEqual(resolveAssetPath('editor/editor.main.css'), { relativePath: 'editor/editor.main.css', contentType: 'text/css; charset=utf-8' })
  assert.deepEqual(resolveAssetPath('nls/lang/zh-cn.js'), { relativePath: 'nls/lang/zh-cn.js', contentType: 'text/javascript; charset=utf-8' })
})

test('查询串不影响路径', () => {
  assert.deepEqual(resolveAssetPath('loader.js?v=1'), { relativePath: 'loader.js', contentType: 'text/javascript; charset=utf-8' })
})

test('百分号转义只解码一次', () => {
  assert.equal(resolveAssetPath('nls/zh%2Dcn.js')?.relativePath, 'nls/zh-cn.js')
  assert.equal(resolveAssetPath('%252e%252e/x.js')?.relativePath, '%2e%2e/x.js')
})

test('点段、编码后的上级目录、反斜杠、非白名单扩展名、坏转义都返回 undefined', () => {
  for (const bad of ['', '../package.json', '%2e%2e/x.js', 'a/%2e/b.js', 'a\\..\\b.js', 'editor/x.ts', 'editor/', 'a%zz.js', 'a%00.js']) {
    assert.equal(resolveAssetPath(bad), undefined, bad)
  }
})
