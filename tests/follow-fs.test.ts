import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { ReadOutcome } from '../src/client/editor/source.ts'
import { ExplorerPrefs, parseShowHidden } from '../src/client/explorer/prefs.ts'
import { FsFollow, movedKey, tabsUnder } from '../src/client/shell/follow-fs.ts'
import { tabKey, WorkbenchTabs } from '../src/client/shell/tabs.ts'

const ROOT = 'E:\\Book'

function setup(dirty: string[] = []) {
  const tabs = new WorkbenchTabs()
  tabs.setSession('s1')
  const states = new Map<string, { dirty: boolean; path: string }>()
  const disposed: string[] = []
  const documents = {
    state: (key: string) => states.has(key) ? { dirty: states.get(key)?.dirty ?? false } as never : undefined,
    ensure: (key: string, _s: string, path: string) => { states.set(key, { dirty: false, path }); return undefined as never },
    applyDiskText: () => {},
    dispose: (key: string) => { disposed.push(key); states.delete(key) },
  }
  const open = (path: string): string => {
    const key = tabs.open('s1', path)
    states.set(key, { dirty: dirty.includes(path), path })
    return key
  }
  const read = (_s: string, path: string): Promise<ReadOutcome> => Promise.resolve(path.includes('gone')
    ? { ok: false, message: 'missing' }
    : { ok: true, text: 't', version: 'v', absolutePath: path.replaceAll('/', '\\') })
  const follow = new FsFollow({ tabs, documents, read, load: () => Promise.resolve({} as never) })
  return { tabs, follow, open, disposed }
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

test('改名：标签原位换到新路径、保持当前，旧文档释放', async () => {
  const { tabs, follow, open, disposed } = setup()
  const a = open('E:\\Book\\vol\\1.md')
  open('E:\\Book\\b.md')
  tabs.activate(a)
  await follow.moved(ROOT, 'vol', 'book')
  const snap = tabs.getSnapshot()
  assert.deepEqual(snap.tabs.map(tab => tab.path), ['E:\\Book\\book\\1.md', 'E:\\Book\\b.md'])
  assert.equal(snap.active, tabKey('s1', 'E:\\Book\\book\\1.md'))
  assert.equal(snap.tabs[0]?.title, '1.md')
  assert.deepEqual(disposed, [a])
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

test('隐藏文件开关记在 localStorage，默认不显示', () => {
  const store = new Map<string, string>()
  const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v) } }
  assert.equal(new ExplorerPrefs(storage).getSnapshot(), false)
  new ExplorerPrefs(storage).setShowHidden(true)
  assert.equal(new ExplorerPrefs(storage).getSnapshot(), true)
  assert.equal(parseShowHidden('not json'), false)
})
