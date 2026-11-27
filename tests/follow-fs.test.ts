import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Documents } from '../src/client/editor/documents.ts'
import type { ReadOutcome } from '../src/client/editor/source.ts'
import { FsFollow, movedKey, tabsUnder } from '../src/client/shell/follow-fs.ts'
import { tabKey, WorkbenchTabs } from '../src/client/shell/tabs.ts'

const ROOT = 'E:\\Book'

function setup(dirty: string[] = []) {
  const tabs = new WorkbenchTabs()
  tabs.setSession('s1')
  const states = new Map<string, { dirty: boolean; path: string }>()
  const disposed: string[] = []
  const retargeted: [string, string, string][] = []
  const documents = {
    state: (key: string) => states.has(key) ? { dirty: states.get(key)?.dirty ?? false } as never : undefined,
    ensure: (key: string, _s: string, path: string) => { states.set(key, { dirty: false, path }); return undefined as never },
    applyDiskText: () => {},
    retarget: (fromKey: string, toKey: string, path: string) => {
      const existing = states.get(fromKey)
      if (existing === undefined) return false
      states.delete(fromKey)
      states.set(toKey, { ...existing, path })
      retargeted.push([fromKey, toKey, path])
      return true
    },
    dispose: (key: string) => { disposed.push(key); states.delete(key) },
  }
  const open = (path: string): string => {
    const key = tabs.open('s1', path)
    states.set(key, { dirty: dirty.includes(path), path })
    return key
  }
  const read = (_s: string, path: string): Promise<ReadOutcome> => Promise.resolve(path.includes('gone') || path.endsWith('.mp4')
    ? { ok: false, message: 'missing' }
    : { ok: true, text: 't', version: 'v', absolutePath: path.replaceAll('/', '\\') })
  const follow = new FsFollow({ tabs, documents, read, load: () => Promise.resolve({} as never) })
  return { tabs, follow, open, disposed, retargeted }
}

test('受影响的标签：文件本身或文件夹下面，Windows 不分大小写', () => {
  const { tabs, open } = setup()
  open('E:\\Book\\vol\\1.md')
  open('E:\\Book\\vol2\\1.md')
  open('e:\\book\\a.md')
  const hit = tabsUnder(tabs.getSnapshot().tabs, ROOT, ['VOL', 'a.md']).map(x => x.key)
  assert.deepEqual(hit, ['vol/1.md', 'a.md'])
  assert.equal(movedKey(ROOT, 'Vol/1.md', 'vol', 'book'), 'book/1.md')
})

test('改名：标签原位换到新路径、保持当前，文档原地迁移不销毁 model', async () => {
  const { tabs, follow, open, disposed, retargeted } = setup()
  const a = open('E:\\Book\\vol\\1.md')
  open('E:\\Book\\b.md')
  tabs.activate(a)
  await follow.moved(ROOT, 'vol', 'book')
  const snap = tabs.getSnapshot()
  assert.deepEqual(snap.tabs.map(tab => tab.path), ['E:\\Book\\book\\1.md', 'E:\\Book\\b.md'])
  assert.equal(snap.active, tabKey('s1', 'E:\\Book\\book\\1.md'))
  assert.equal(snap.tabs[0]?.title, '1.md')
  assert.deepEqual(retargeted, [[a, 'E:\\Book\\book\\1.md', 'E:\\Book\\book\\1.md']])
  assert.deepEqual(disposed, [])
})

test('Documents.retarget 保留同一个 Monaco model、视图状态与后续编辑监听', () => {
  const docs = new Documents()
  let changeListener: (() => void) | undefined
  let altVersion = 1
  let disposedCount = 0
  const fakeModel = {
    getValue: () => 'hello',
    getAlternativeVersionId: () => altVersion,
    onDidChangeContent: (cb: () => void) => { changeListener = cb; return { dispose: () => {} } },
    dispose: () => { disposedCount += 1 },
  }
  const fakeApi = {
    Uri: { from: () => ({}) },
    languages: { getLanguages: () => [] },
    editor: { createModel: () => fakeModel },
  } as never
  docs.ensure('E:/book/a.md', 's1', 'E:/book/a.md')
  docs.applyDiskText('E:/book/a.md', fakeApi, 'hello', 'v1', 0)
  const viewState = { cursorState: [{ position: { lineNumber: 3, column: 5 } }] } as never
  docs.saveViewState('E:/book/a.md', viewState)

  assert.equal(docs.retarget('E:/book/a.md', 'E:/book/b.md', 'E:/book/b.md', 'v2'), true)
  assert.equal(disposedCount, 0)
  assert.equal(docs.model('E:/book/a.md'), undefined)
  assert.equal(docs.model('E:/book/b.md'), fakeModel as never)
  assert.equal(docs.viewState('E:/book/b.md'), viewState)
  assert.equal(docs.state('E:/book/b.md')?.path, 'E:/book/b.md')
  assert.equal(docs.state('E:/book/b.md')?.version, 'v2')

  altVersion = 2
  changeListener?.()
  assert.equal(docs.state('E:/book/b.md')?.dirty, true)
})

test('有未保存修改的标签不动；删除时关掉受影响的标签', async () => {
  const { tabs, follow, open } = setup(['E:\\Book\\a.md'])
  open('E:\\Book\\a.md')
  open('E:\\Book\\vol\\x.md')
  assert.deepEqual(follow.dirtyUnder(ROOT, ['a.md', 'vol']), ['a.md'])
  await follow.moved(ROOT, 'a.md', 'c.md')
  assert.equal(tabs.getSnapshot().tabs[0]?.path, 'E:\\Book\\a.md')
  follow.closeUnder(ROOT, ['vol'])
  assert.deepEqual(tabs.getSnapshot().tabs.map(tab => tab.path), ['E:\\Book\\a.md'])
})

test('新路径读不到就关掉标签', async () => {
  const { tabs, follow, open } = setup()
  open('E:\\Book\\a.md')
  await follow.moved(ROOT, 'a.md', 'gone.md')
  assert.deepEqual(tabs.getSnapshot().tabs, [])
})

test('改名文件夹时音视频标签直接换到新路径，不走文本读取也不被关掉', async () => {
  const { tabs, follow } = setup()
  tabs.open('s1', 'E:\\Book\\vol\\clip.mp4')
  await follow.moved(ROOT, 'vol', '1.vol')
  assert.deepEqual(tabs.getSnapshot().tabs.map(tab => tab.path), ['E:\\Book\\1.vol\\clip.mp4'])
})

test('pauseUnder 与 resume：暂停受影响标签的监听并恢复', () => {
  const tabs = new WorkbenchTabs()
  tabs.setSession('s1')
  const k1 = tabs.open('s1', 'E:\\Book\\vol\\1.md')
  tabs.open('s1', 'E:\\Book\\b.md')
  const unwatched: string[][] = []
  let rewatched = 0
  const follow = new FsFollow({
    tabs,
    documents: { state: () => undefined, ensure: () => undefined as never, applyDiskText: () => {}, dispose: () => {} },
    read: () => Promise.resolve({ ok: false, message: 'x' }),
    load: () => Promise.resolve({} as never),
    unwatch: keys => { unwatched.push([...keys]) },
    rewatch: () => { rewatched += 1 },
  })
  follow.pauseUnder(ROOT, ['vol'])
  assert.deepEqual(unwatched, [[k1]])
  follow.resume()
  assert.equal(rewatched, 1)
})
