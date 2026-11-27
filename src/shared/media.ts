import { PLUGIN_NAME } from './protocol.ts'

export const MEDIA_PREFIX = `/${PLUGIN_NAME}/media`

const AUDIO_EXTENSIONS = ['mp3', 'wav', 'flac', 'aac', 'ogg', 'm4a', 'opus', 'weba'] as const
const VIDEO_EXTENSIONS = ['mp4', 'webm', 'mov', 'm4v', 'ogv'] as const

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  flac: 'audio/flac',
  aac: 'audio/aac',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4',
  opus: 'audio/opus',
  weba: 'audio/webm',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  m4v: 'video/mp4',
  ogv: 'video/ogg',
}

export type MediaKind = 'audio' | 'video'

function extensionOf(path: string): string | undefined {
  const name = path.replaceAll('\\', '/').split('/').pop() ?? ''
  const dot = name.lastIndexOf('.')
  if (dot <= 0) return undefined
  return name.slice(dot + 1).toLowerCase()
}

export function mediaKind(path: string): MediaKind | undefined {
  const extension = extensionOf(path)
  if (extension === undefined) return undefined
  if ((AUDIO_EXTENSIONS as readonly string[]).includes(extension)) return 'audio'
  if ((VIDEO_EXTENSIONS as readonly string[]).includes(extension)) return 'video'
  return undefined
}

export function isMediaPath(path: string): boolean {
  return mediaKind(path) !== undefined
}

export function mediaContentType(path: string): string | undefined {
  const extension = extensionOf(path)
  return extension === undefined ? undefined : CONTENT_TYPES[extension]
}

/** 工作台 `<video>` / `<audio>` 的同源地址；带会话与路径，由后台按段读盘。 */
export function mediaFileUrl(sessionId: string, path: string): string {
  return `${MEDIA_PREFIX}?${new URLSearchParams({ sessionId, path }).toString()}`
}

export interface MediaPlaybackState {
  readonly currentTime: number
  readonly paused: boolean
  readonly playbackRate: number
}

const mediaPlaybackByPath = new Map<string, MediaPlaybackState>()

function playbackKey(path: string): string {
  return path.replaceAll('\\', '/')
}

export function saveMediaPlayback(path: string, state: MediaPlaybackState): void {
  mediaPlaybackByPath.set(playbackKey(path), state)
}

export function readMediaPlayback(path: string): MediaPlaybackState | undefined {
  return mediaPlaybackByPath.get(playbackKey(path))
}

export function transferMediaPlayback(fromPath: string, toPath: string): void {
  const fromKey = playbackKey(fromPath)
  const toKey = playbackKey(toPath)
  if (fromKey === toKey) return
  const saved = mediaPlaybackByPath.get(fromKey)
  if (saved === undefined) return
  mediaPlaybackByPath.delete(fromKey)
  mediaPlaybackByPath.set(toKey, saved)
}

