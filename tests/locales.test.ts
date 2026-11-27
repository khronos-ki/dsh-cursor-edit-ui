import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { en, zh } from '../src/client/locales.ts'

test('中文主文案：引用浮钮是「添加到对话」，不是 Cursor 原文 Add to Chat', () => {
  assert.equal(zh['quote.add'], '添加到对话')
  assert.equal(zh['quote.shortcut'], 'Ctrl+L')
  assert.equal(en['quote.add'], 'Add to Chat')
})

test('中文主文案：入口和工作台提示不夹英文产品名', () => {
  assert.equal(zh['creator.toggle'], '打开 / 收起工作台')
  assert.equal(zh['forward.opened'], '已在工作台中打开')
  assert.equal(zh['creator.mode.creator'], '工作台')
  assert.equal(zh['creator.mode.dsh'], '原界面')
})

test('文件栏右键：复制路径和在资源管理器中显示是中文', () => {
  assert.equal(zh['menu.copyPath'], '复制路径')
  assert.equal(zh['menu.copyRelative'], '复制相对路径')
  assert.equal(zh['menu.reveal'], '在资源管理器中显示')
})

test('标签右键菜单：关闭组、Markdown 预览切换与文件栏定位具备中英文案', () => {
  assert.equal(zh['tabs.close'], '关闭')
  assert.equal(zh['tabs.closeOthers'], '关闭其他')
  assert.equal(zh['tabs.closeLeft'], '关闭左侧')
  assert.equal(zh['tabs.closeRight'], '关闭右侧')
  assert.equal(zh['tabs.closeAll'], '全部关闭')
  assert.equal(zh['tabs.openPreview'], '打开预览')
  assert.equal(zh['tabs.openEdit'], '返回编辑')
  assert.equal(zh['tabs.revealInTree'], '在文件栏中定位')
  assert.equal(en['tabs.closeOthers'], 'Close Others')
  assert.equal(en['tabs.closeLeft'], 'Close to the Left')
  assert.equal(en['tabs.closeRight'], 'Close to the Right')
  assert.equal(en['tabs.closeAll'], 'Close All')
  assert.equal(en['tabs.openPreview'], 'Open Preview')
  assert.equal(en['tabs.openEdit'], 'Switch to Edit')
  assert.equal(en['tabs.revealInTree'], 'Reveal in Explorer View')
})

test('没打开文件时编辑区提示待选择文件', () => {
  assert.equal(zh['editor.empty'], '待选择文件')
  assert.equal(en['editor.empty'], 'No file selected')
})

test('文件不存在时编辑区提示可能已被移动或删除', () => {
  assert.equal(zh['editor.missing'], '文件不存在，可能已被移动或删除')
  assert.equal(en['editor.missing'], 'This file does not exist. It may have been moved or deleted.')
})

test('读失败顶部只说读取失败，不带路径或底层原因', () => {
  assert.equal(zh['error.readFailed'], '读取失败')
  assert.equal(en['error.readFailed'], 'Could not read this file')
  assert.equal(zh['preview.imageFailed'], '图片读取失败')
  assert.doesNotMatch(zh['error.readFailed'], /\{message\}|\{path\}/)
  assert.doesNotMatch(zh['preview.imageFailed'], /\{message\}|\{path\}/)
})

test('非文本给提示；音视频播不了时另说', () => {
  assert.equal(zh['editor.notText'], '这不是文本文件，无法在编辑器中打开')
  assert.equal(zh['editor.mediaFailed'], '无法播放此文件')
  assert.equal(en['editor.notText'], 'This is not a text file and cannot be opened in the editor.')
  assert.equal(en['editor.mediaFailed'], 'This file cannot be played.')
})

test('待审文件列表标题具备中英文案', () => {
  assert.equal(zh['review.files'], '{n} 个文件')
  assert.equal(en['review.files'], '{n} files')
})

test('插件页简介：口号后空一行，三条编号，末行可具体体验', () => {
  const zhMeta = JSON.parse(readFileSync(new URL('../locale/zh.json', import.meta.url), 'utf8')) as { meta: { description: string } }
  const enMeta = JSON.parse(readFileSync(new URL('../locale/en.json', import.meta.url), 'utf8')) as { meta: { description: string } }
  assert.equal(zhMeta.meta.description, [
    '以Cursor编辑交互为基础再开发。',
    '',
    '1.可打开并选中一段引用进对话；',
    '2.agent 改过的地方逐块/批量接受或拒绝。',
    '3.保存带版本校验，磁盘上已被改过时先询问再覆盖。',
    '等功能可具体体验；',
  ].join('\n'))
  assert.equal(enMeta.meta.description, [
    'Further developed on Cursor editor interaction.',
    '',
    '1. Open a file and quote a selection into the chat.',
    "2. Accept or reject the agent's changes block by block or all at once.",
    '3. Saving is version-guarded and asks before overwriting changes made on disk.',
    'These and other features can be tried in the plugin.',
  ].join('\n'))
})
