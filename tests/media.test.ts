import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  isMediaPath,
  mediaContentType,
  mediaFileUrl,
  mediaKind,
  readMediaPlayback,
  saveMediaPlayback,
  transferMediaPlayback,
} from '../src/shared/media.ts'
import { parseRangeHeader, resolveByteSlice } from '../src/routes/media.ts'

test('按后缀区分音频、视频，其它不算媒体', () => {
  assert.equal(mediaKind('a.mp3'), 'audio')
  assert.equal(mediaKind('视频/1344.MP4'), 'video')
  assert.equal(mediaKind('clip.webm'), 'video')
  assert.equal(isMediaPath('pic.png'), false)
  assert.equal(isMediaPath('a.md'), false)
  assert.equal(isMediaPath('Makefile'), false)
})

test('媒体 Content-Type 与播放地址', () => {
  assert.equal(mediaContentType('a.mp3'), 'audio/mpeg')
  assert.equal(mediaContentType('a.mp4'), 'video/mp4')
  assert.equal(
    mediaFileUrl('s1', 'D:/book/视频/a.mp4'),
    '/dsh-cursor-edit-ui/media?sessionId=s1&path=D%3A%2Fbook%2F%E8%A7%86%E9%A2%91%2Fa.mp4',
  )
})

test('Range 头：整段、后缀、越界与 206 标记', () => {
  assert.equal(parseRangeHeader(undefined), undefined)
  assert.deepEqual(parseRangeHeader('bytes=0-9'), { kind: 'bounded', start: 0, end: 9 })
  assert.deepEqual(parseRangeHeader('bytes=100-'), { kind: 'bounded', start: 100 })
  assert.deepEqual(parseRangeHeader('bytes=-50'), { kind: 'suffix', length: 50 })
  assert.deepEqual(resolveByteSlice(1000, { kind: 'bounded', start: 0, end: 9 }), { start: 0, end: 9, partial: true })
  assert.deepEqual(resolveByteSlice(1000, { kind: 'bounded', start: 0 }), { start: 0, end: 999, partial: true })
  assert.deepEqual(resolveByteSlice(1000, { kind: 'bounded', start: 100 }), { start: 100, end: 999, partial: true })
  assert.deepEqual(resolveByteSlice(1000, { kind: 'suffix', length: 50 }), { start: 950, end: 999, partial: true })
  assert.deepEqual(resolveByteSlice(1000, undefined), { start: 0, end: 999, partial: false })
  assert.equal(resolveByteSlice(1000, { kind: 'bounded', start: 1000, end: 2000 }), undefined)
})

test('音视频改名后保留播放进度与暂停状态', () => {
  saveMediaPlayback('E:\\Book\\灵感\\视频\\1.mp4', { currentTime: 83.5, paused: false, playbackRate: 1.25 })
  transferMediaPlayback('E:\\Book\\灵感\\视频\\1.mp4', 'E:\\Book\\1.灵感\\视频\\1.mp4')
  assert.equal(readMediaPlayback('E:\\Book\\灵感\\视频\\1.mp4'), undefined)
  assert.deepEqual(readMediaPlayback('E:\\Book\\1.灵感\\视频\\1.mp4'), {
    currentTime: 83.5,
    paused: false,
    playbackRate: 1.25,
  })
})
