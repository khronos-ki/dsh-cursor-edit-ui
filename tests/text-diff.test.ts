import assert from 'node:assert/strict'
import { test } from 'node:test'
import { minimalEdit } from '../src/client/editor/text-diff.ts'

function apply(before: string, after: string): string {
  const edit = minimalEdit(before, after)
  return edit === undefined ? before : before.slice(0, edit.start) + edit.text + before.slice(edit.end)
}

test('内容相同没有编辑', () => {
  assert.equal(minimalEdit('abc', 'abc'), undefined)
})

test('只替换中间变了的一段，前后相同部分不动', () => {
  assert.deepEqual(minimalEdit('第一行\n第二行\n第三行', '第一行\n改过\n第三行'), { start: 4, end: 7, text: '改过' })
})

test('末尾追加、开头删除、整体清空都能还原', () => {
  for (const [before, after] of [['ab', 'abcd'], ['xxab', 'ab'], ['abc', ''], ['', 'abc'], ['aaa', 'aa']] as const) {
    assert.equal(apply(before, after), after)
  }
})

test('不从代理对中间切开', () => {
  const edit = minimalEdit('a😀b', 'a😃b')
  assert.ok(edit !== undefined)
  assert.equal(edit.start, 1)
  assert.equal(edit.end, 3)
  assert.equal(edit.text, '😃')
})
