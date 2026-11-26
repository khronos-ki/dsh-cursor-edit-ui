import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  baseName, canDropInto, clipboardPaths, isWithin, keyFolder, nameProblem, nativeAbsolute, nativeRelative,
  parentKey, relativeKey, remapKey, tabClipboardPath, topLevel, workspaceLabel,
} from '../src/client/explorer/tree-paths.ts'

test('父键、名字、包含关系', () => {
  assert.equal(parentKey('a/b/c.md'), 'a/b')
  assert.equal(parentKey('c.md'), '')
  assert.equal(baseName('a/b/c.md'), 'c.md')
  assert.equal(isWithin('a/b', 'a'), true)
  assert.equal(isWithin('ab', 'a'), false)
  assert.equal(isWithin('x', ''), true)
})

test('改名换键：本身与下面的都换，前缀相同的兄弟不动', () => {
  assert.equal(remapKey('vol', 'vol', 'book'), 'book')
  assert.equal(remapKey('vol/1.md', 'vol', 'book'), 'book/1.md')
  assert.equal(remapKey('vol2/1.md', 'vol', 'book'), 'vol2/1.md')
})

test('只对最外层动手', () => {
  assert.deepEqual(topLevel(['vol/1.md', 'vol', 'a.md', 'vol/ch/2.md']), ['vol', 'a.md'])
})

test('拖拽：不能拖进自己或子目录，全都已在目标里也不算', () => {
  assert.equal(canDropInto(['vol'], 'vol'), false)
  assert.equal(canDropInto(['vol'], 'vol/ch'), false)
  assert.equal(canDropInto(['vol/1.md'], 'vol'), false)
  assert.equal(canDropInto(['vol/1.md', 'a.md'], 'vol'), true)
  assert.equal(canDropInto(['vol/1.md'], ''), true)
  assert.equal(canDropInto(['a.md'], ''), false)
  assert.equal(canDropInto([], 'vol'), false)
})

test('文件名：空、点段、分隔符与 Windows 禁用字符不行', () => {
  assert.equal(nameProblem('  '), 'empty')
  assert.equal(nameProblem('..'), 'invalid')
  assert.equal(nameProblem('a/b'), 'invalid')
  assert.equal(nameProblem('a:b'), 'invalid')
  assert.equal(nameProblem('第1章.md'), undefined)
  assert.equal(nameProblem('.gitignore'), undefined)
})

test('绝对路径转相对键：Windows 不分大小写、两种分隔符都认', () => {
  assert.equal(relativeKey('E:\\Book', 'e:\\book\\卷一\\1.md'), '卷一/1.md')
  assert.equal(relativeKey('E:\\Book', 'E:/Book/a.md'), 'a.md')
  assert.equal(relativeKey('E:\\Book', 'E:\\Book2\\a.md'), undefined)
  assert.equal(relativeKey('/work', '/Work/a.md'), undefined)
  assert.equal(relativeKey('/work', '/work/a.md'), 'a.md')
  assert.equal(relativeKey('/', '/a.md'), 'a.md')
  assert.equal(keyFolder('E:\\Book')('A.md'), 'a.md')
  assert.equal(keyFolder('/work')('A.md'), 'A.md')
})

test('工作区名取路径最后一段，两种分隔符都认', () => {
  assert.equal(workspaceLabel('E:\\BaiduSyncdisk\\Stu\\to_a_creator'), 'to_a_creator')
  assert.equal(workspaceLabel('E:\\BaiduSyncdisk\\Stu\\to_a_creator\\'), 'to_a_creator')
  assert.equal(workspaceLabel('/work/book'), 'book')
  assert.equal(workspaceLabel('/work/book/'), 'book')
})

test('复制路径：按工作目录的分隔符拼绝对/相对路径，多选换行', () => {
  assert.equal(nativeAbsolute('/book', 'a.md'), '/book/a.md')
  assert.equal(nativeAbsolute('/book', 'vol/a.md'), '/book/vol/a.md')
  assert.equal(nativeAbsolute('E:\\book', 'vol/a.md'), 'E:\\book\\vol\\a.md')
  assert.equal(nativeAbsolute('E:\\book\\', 'a.md'), 'E:\\book\\a.md')
  assert.equal(nativeRelative('/book', 'vol/a.md'), 'vol/a.md')
  assert.equal(nativeRelative('E:\\book', 'vol/a.md'), 'vol\\a.md')
  assert.equal(nativeRelative('E:\\book', ''), '.')
  assert.equal(clipboardPaths('E:\\book', ['a.md', 'vol/b.md'], 'absolute'), 'E:\\book\\a.md\nE:\\book\\vol\\b.md')
  assert.equal(clipboardPaths('/book', ['a.md', 'vol/b.md'], 'relative'), 'a.md\nvol/b.md')
  assert.equal(tabClipboardPath('E:\\book', 'E:/book/vol/a.md', 'absolute'), 'E:\\book\\vol\\a.md')
  assert.equal(tabClipboardPath('E:\\book', 'E:/book/vol/a.md', 'relative'), 'vol\\a.md')
  assert.equal(tabClipboardPath('/book', '/other/a.md', 'relative'), '/other/a.md')
})
