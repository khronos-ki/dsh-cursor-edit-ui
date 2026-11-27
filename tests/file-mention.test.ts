import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatFileMention } from '../src/client/quote/file-mention.ts'

test('普通文件是 @相对路径', () => {
  assert.equal(formatFileMention('extract_douyin.py', 'file'), '@extract_douyin.py')
  assert.equal(formatFileMention('novel/ch1.md', 'file'), '@novel/ch1.md')
})

test('文件夹带尾斜杠', () => {
  assert.equal(formatFileMention('novel', 'directory'), '@novel/')
})

test('路径有空格时用引号；文件夹的引号按 dsh 语法不闭合', () => {
  assert.equal(formatFileMention('a b.txt', 'file'), '@"a b.txt"')
  assert.equal(formatFileMention('my dir', 'directory'), '@"my dir/')
})

test('反斜杠收成正斜杠', () => {
  assert.equal(formatFileMention('novel\\ch1.md', 'file'), '@novel/ch1.md')
})

test('含引号或控制字符的路径插不了', () => {
  assert.equal(formatFileMention('say"hi.txt', 'file'), undefined)
  assert.equal(formatFileMention('a\nb.txt', 'file'), undefined)
})
