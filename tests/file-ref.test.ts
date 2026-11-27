import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  addFileRefsToChat, FILE_REF_SOURCE, fileReferenceInsert,
} from '../src/client/quote/file-ref.ts'
import type { ChatInput, InputActionsLike } from '../src/client/quote/insert.ts'

function fakeInput(accept: boolean, log: string[], draft = ''): ChatInput {
  let rev = 1
  return {
    insertReference: (insert, span) => {
      log.push(`ref ${insert.source} ${insert.ref} ${insert.label} ${String(insert.appearance)} ${insert.clipboardText} ${String(span.start)}@${String(span.draftRev)}`)
      rev += 1
      return accept
    },
    insertQuote: () => accept,
    focus: () => { log.push('focus') },
    state: { getSnapshot: () => ({ draft, draftRev: rev, occurrences: [] }) },
  }
}

function fakeActions(log: string[]): InputActionsLike {
  let start = 0
  return {
    captureInsertion: () => {
      const span = { start, end: start, draftRev: 7 }
      start += 1
      log.push(`cap ${String(span.start)}`)
      return span
    },
    insertText: () => true,
  }
}

test('文件标签走 dsh 原生 reference，标签是文件名，发给模型的是 @路径', () => {
  const insert = fileReferenceInsert({ path: 'extract_douyin.py', type: 'file' })
  assert.deepEqual(insert, {
    source: FILE_REF_SOURCE,
    ref: '@extract_douyin.py',
    label: 'extract_douyin.py',
    appearance: 'file',
    clipboardText: '@extract_douyin.py',
  })
})

test('文件夹标签带尾斜杠、appearance 是 folder', () => {
  const insert = fileReferenceInsert({ path: 'novel', type: 'directory' })
  assert.equal(insert?.ref, '@novel/')
  assert.equal(insert?.label, 'novel/')
  assert.equal(insert?.appearance, 'folder')
})

test('多选按顺序插多颗：先记下光标再聚焦再插，光标才会落在标签后面', () => {
  const log: string[] = []
  const outcome = addFileRefsToChat(
    [{ path: 'a.py', type: 'file' }, { path: 'novel', type: 'directory' }],
    { input: fakeInput(true, log), actions: fakeActions(log) },
  )
  assert.equal(outcome, 'reference')
  assert.deepEqual(log, [
    'cap 0',
    'focus',
    `ref ${FILE_REF_SOURCE} @a.py a.py file @a.py 0@7`,
    'cap 1',
    `ref ${FILE_REF_SOURCE} @novel/ novel/ folder @novel/ 1@7`,
  ])
})

test('输入框忙且一颗都没插上：busy；已为插入聚焦过', () => {
  const log: string[] = []
  assert.equal(addFileRefsToChat(
    [{ path: 'a.py', type: 'file' }],
    { input: fakeInput(false, log), actions: fakeActions(log) },
  ), 'busy')
  assert.deepEqual(log, ['cap 0', 'focus', `ref ${FILE_REF_SOURCE} @a.py a.py file @a.py 0@7`])
})

test('已经插上后面又忙：留下已插入的，仍把焦点还给输入框', () => {
  const log: string[] = []
  let calls = 0
  const input = fakeInput(true, log)
  input.insertReference = (insert, span) => {
    calls += 1
    log.push(`ref ${insert.ref} ${String(span.start)}`)
    return calls === 1
  }
  const outcome = addFileRefsToChat(
    [{ path: 'a.py', type: 'file' }, { path: 'b.py', type: 'file' }],
    { input, actions: fakeActions(log) },
  )
  assert.equal(outcome, 'reference')
  assert.deepEqual(log, ['cap 0', 'focus', 'ref @a.py 0', 'cap 1', 'ref @b.py 1'])
})

test('没有输入门面：unavailable', () => {
  assert.equal(addFileRefsToChat([{ path: 'a.py', type: 'file' }], { input: undefined, actions: undefined }), 'unavailable')
})

test('插不了的路径跳过；全跳过则 unavailable', () => {
  assert.equal(addFileRefsToChat(
    [{ path: 'say"hi.txt', type: 'file' }],
    { input: fakeInput(true, []), actions: undefined },
  ), 'unavailable')
})
