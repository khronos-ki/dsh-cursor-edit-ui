import { useEffect, useRef, useState } from 'react'
import type { ReactNode, SyntheticEvent } from 'react'
import type { Translate } from '../types.ts'
import { mediaFileUrl, mediaKind, readMediaPlayback, saveMediaPlayback } from '../../shared/media.ts'

export function MediaPane({
  sessionId,
  path,
  t,
}: {
  readonly sessionId: string
  readonly path: string
  readonly t: Translate
}): ReactNode {
  const [failed, setFailed] = useState(false)
  const loadedSrcRef = useRef<string | undefined>(undefined)
  useEffect(() => {
    setFailed(false)
  }, [sessionId, path])
  const kind = mediaKind(path)
  const src = mediaFileUrl(sessionId, path)
  if (kind === undefined) return null
  const remember = (event: SyntheticEvent<HTMLMediaElement>): void => {
    const el = event.currentTarget
    if (loadedSrcRef.current !== src || el.readyState < 1) return
    saveMediaPlayback(path, {
      currentTime: el.currentTime,
      paused: el.paused,
      playbackRate: el.playbackRate,
    })
  }
  const restore = (event: SyntheticEvent<HTMLMediaElement>): void => {
    setFailed(false)
    const saved = readMediaPlayback(path)
    const el = event.currentTarget
    if (saved !== undefined) {
      if (Number.isFinite(saved.playbackRate) && saved.playbackRate > 0) el.playbackRate = saved.playbackRate
      if (Number.isFinite(saved.currentTime) && saved.currentTime > 0) el.currentTime = saved.currentTime
      if (!saved.paused) void el.play().catch(() => {})
    }
    loadedSrcRef.current = src
  }
  const mediaProps = {
    controls: true,
    preload: 'metadata' as const,
    src,
    style: failed ? ({ display: 'none' } as const) : undefined,
    onLoadedMetadata: restore,
    onTimeUpdate: remember,
    onPlay: remember,
    onPause: remember,
    onRateChange: remember,
    onError: () => { setFailed(true) },
  }
  return (
    <div className="cui-media-pane">
      {failed ? t('editor.mediaFailed') : null}
      {kind === 'audio' ? <audio {...mediaProps} /> : <video {...mediaProps} />}
    </div>
  )
}

