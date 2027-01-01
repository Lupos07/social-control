import { useEffect, useRef } from 'react'
import * as R from '../rules'
import type { Video } from '../youtube'

const YT_ORIGIN = 'https://www.youtube-nocookie.com'

type Props = {
  v: Video
  startAt: number // Sekunden: hier weiterschauen
  remaining: number // Restzeit der Sitzung in Sekunden (Infinity = kein Limit)
  onProgress: (t: number) => void // regelmäßig die aktuelle Position
  onClose: (watchedSeconds: number, lastPosition: number) => void
  onAdd: (v: Video) => void
}

// Der eingebettete YouTube-Player meldet per postMessage seine Position („infoDelivery“).
// So brauchen wir kein fremdes YouTube-Skript in unserer App. Nachrichten akzeptieren wir nur
// vom YouTube-Player-Fenster selbst und lesen daraus nur Zahlen.
export default function Player({ v, startAt, remaining, onProgress, onClose, onAdd }: Props) {
  const frame = useRef<HTMLIFrameElement>(null)
  const pos = useRef(startAt)
  const gotInfo = useRef(false)
  const openedAt = useRef(Date.now())
  const lastSaved = useRef(0)
  const closed = useRef(false)
  // immer die neuesten Funktionen verwenden (auch beim automatischen Schließen)
  const cb = useRef({ onProgress, onClose })
  cb.current = { onProgress, onClose }

  const src =
    `${YT_ORIGIN}/embed/${v.id}?enablejsapi=1&rel=0&playsinline=1&modestbranding=1` +
    `&origin=${encodeURIComponent(window.location.origin)}` +
    (startAt > 0 ? `&start=${Math.floor(startAt)}` : '')

  function finish() {
    if (closed.current) return
    closed.current = true
    // Ohne Meldungen des Players schätzen wir die Position über die Zeit im Player
    const est = gotInfo.current ? pos.current : startAt + (Date.now() - openedAt.current) / 1000
    const end = Math.min(v.duration || est, est)
    const watched = gotInfo.current ? Math.max(0, end - startAt) : (Date.now() - openedAt.current) / 1000
    cb.current.onClose(watched, end)
  }

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== YT_ORIGIN || !frame.current || e.source !== frame.current.contentWindow) return
      let data: any
      try {
        data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data
      } catch {
        return
      }
      const t = Number(data?.info?.currentTime)
      if (data?.event === 'infoDelivery' && Number.isFinite(t) && t >= 0 && t <= (v.duration || 86400) + 5) {
        gotInfo.current = true
        pos.current = t
        if (Date.now() - lastSaved.current > 5000) {
          lastSaved.current = Date.now()
          cb.current.onProgress(t)
        }
      }
    }
    window.addEventListener('message', onMsg)
    // Den Player bitten, seine Position zu melden (mehrmals, bis er antwortet)
    let tries = 0
    const ask = setInterval(() => {
      if (gotInfo.current || tries++ > 15) return clearInterval(ask)
      frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'sc', channel: 'widget' }), YT_ORIGIN)
    }, 1000)
    return () => {
      window.removeEventListener('message', onMsg)
      clearInterval(ask)
      finish() // auch beim automatischen Schließen (Sitzung vorbei) speichern
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="player">
      <div className="row between">
        <button className="btn small" onClick={finish}>← Zurück</button>
        <button className="btn small" onClick={() => onAdd(v)}>＋ Playlist</button>
      </div>
      <div className="frame">
        <iframe
          ref={frame}
          src={src}
          title={v.title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-same-origin allow-presentation"
          allowFullScreen
        />
      </div>
      <h3>{v.title}</h3>
      <p className="muted">
        {v.channelTitle} · {R.formatDuration(v.duration)} · {R.categoryName(v.categoryId)}
        {startAt > 0 && ` · weiter ab ${R.formatDuration(Math.floor(startAt))}`}
      </p>
      {remaining !== Infinity && <p className="muted small">Noch {R.formatTime(remaining)} in dieser Sitzung.</p>}
    </div>
  )
}
