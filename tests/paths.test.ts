import assert from 'node:assert/strict'
import { posix, win32 } from 'node:path'
import { test } from 'node:test'
import { containedPath, hasUnsafeSegment } from '../src/shared/paths.ts'

test('拒绝点段、NUL 与段内反斜杠伪装的上级目录', () => {
  assert.equal(hasUnsafeSegment('/work/novel/ch1.md'), false)
  assert.equal(hasUnsafeSegment('C:\\work\\novel\\ch1.md'), false)
  assert.equal(hasUnsafeSegment('/work/./ch1.md'), true)
  assert.equal(hasUnsafeSegment('/work/../etc/passwd'), true)
  assert.equal(hasUnsafeSegment('C:\\work\\..\\secret.txt'), true)
  assert.equal(hasUnsafeSegment('/work/a\\..\\b'), true)
  assert.equal(hasUnsafeSegment('/work/ch1.md\0.txt'), true)
  assert.equal(hasUnsafeSegment(''), true)
})

test('posix：工作目录内的绝对与相对路径解析为绝对路径', () => {
  assert.equal(containedPath('/work', '/work/novel/ch1.md', posix), '/work/novel/ch1.md')
  assert.equal(containedPath('/work', 'novel/ch1.md', posix), '/work/novel/ch1.md')
})

test('posix：工作目录外、前缀相同的兄弟目录、工作目录本身都拒绝', () => {
  assert.equal(containedPath('/work', '/etc/passwd', posix), undefined)
  assert.equal(containedPath('/work', '/work-other/a.md', posix), undefined)
  assert.equal(containedPath('/work', '/work', posix), undefined)
  assert.equal(containedPath('/work', '/work/../etc/passwd', posix), undefined)
})

test('win32：盘符大小写不同仍算在工作目录内，别的盘拒绝', () => {
  assert.equal(containedPath('E:\\Novel', 'e:\\novel\\卷一\\第1章.md', win32), 'e:\\novel\\卷一\\第1章.md')
  assert.equal(containedPath('E:\\Novel', '卷一/第1章.md', win32), 'E:\\Novel\\卷一\\第1章.md')
  assert.equal(containedPath('E:\\Novel', 'D:\\Novel\\a.md', win32), undefined)
  assert.equal(containedPath('E:\\Novel', 'E:\\Novel2\\a.md', win32), undefined)
})
