import { useEffect, useMemo, useRef, useState } from 'react'
import * as R from '../rules'
import * as S from '../storage'
import { ApiError, fetchFeed, sanitizeCache, type Video } from '../youtube'
import type { AppState } from '../App'

const REFRESH_MS = 30 * 60 * 1000

type Props = { state: AppState; st: R.Status; onSettings: () => void }

export default function Feed({ state, st, onSettings }: Props) {
  const { settings, apiKey } = state
  const c = settings.content
  const cacheKey = c.hideShorts + '|' + c.channels.map(ch => ch.id).join(',')
  const [videos, setVideos] = useState<Video[]>(() => {
    const cached = sanitizeCache(S.loadCache())
    return cached && cached.key === cacheKey ? cached.videos : []
  })
  const [skipped, setSkipped] = useState<string[]>(() => {
    const cached = sanitizeCache(S.loadCache())
    return cached && cached.key === cacheKey ? cached.skipped : []
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [playing, setPlaying] = useState<Video | null>(null)
  const busy = useRef(false)

  async function refresh(force: boolean) {
    if (busy.current || !apiKey || !c.channels.length) return
    const cached = sanitizeCache(S.loadCache())
    if (!force && cached && cached.key === cacheKey && Date.now() - cached.at < REFRESH_MS) {
      setVideos(cached.videos)
      setSkipped(cached.skipped)
      return
    }
    busy.current = true
    setLoading(true)
    setError('')
    try {
      const r = await fetchFeed(c.channels, c.hideShorts, apiKey)
      S.storeCache({ at: Date.now(), key: cacheKey, videos: r.videos, skipped: r.skipped })
      setVideos(r.videos)
      setSkipped(r.skipped)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Unbekannter Fehler beim Laden.')
    } finally {
      busy.current = false
      setLoading(false)
    }
  }

  useEffect(() => {
    refresh(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey, apiKey])

  const remaining = st.limited && st.active && settings.limits.filterByDuration ? st.remaining ?? 0 : Infinity

  const visible = useMemo(() => {
    const cats = c.categories.enabled && c.categories.list.length ? c.categories : null
    const allowed = new Set(c.channels.map(ch => ch.id))
    return videos.filter(v => {
      if (!allowed.has(v.channelId)) return false
      if (c.hideShorts && v.fromAllUploads && v.duration <= 180) return false // Ersatzprüfung, falls die Langvideo-Liste fehlt
      if (cats) {
        const inList = cats.list.includes(v.categoryId)
        if (cats.mode === 'block' ? inList : !inList) return false
      }
      return true
    })
  }, [videos, c])

  const fitting = visible.filter(v => v.duration <= remaining)
  const tooLong = visible.length - fitting.length

  // Zeit abgelaufen -> Player schließen
  useEffect(() => {
    if (playing && remaining !== Infinity && remaining <= 0) setPlaying(null)
  }, [playing, remaining])

  if (!apiKey) {
    return (
      <Empty title="Noch kein YouTube-Schlüssel" text="Trage in den Einstellungen deinen API-Schlüssel ein, damit Social Control die Videos deiner Creator laden kann." onSettings={onSettings} />
    )
  }
  if (!c.channels.length) {
    return <Empty title="Noch keine Creator" text="Füge in den Einstellungen die YouTube-Kanäle hinzu, die du sehen möchtest." onSettings={onSettings} />
  }

  if (playing) {
    return (
      <div className="player">
        <button className="btn small" onClick={() => setPlaying(null)}>← Zurück</button>
        <div className="frame">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${playing.id}?rel=0&playsinline=1&modestbranding=1`}
            title={playing.title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            sandbox="allow-scripts allow-same-origin allow-presentation"
            allowFullScreen
          />
        </div>
        <h3>{playing.title}</h3>
        <p className="muted">{playing.channelTitle} · {R.formatDuration(playing.duration)} · {R.categoryName(playing.categoryId)}</p>
      </div>
    )
  }

  return (
    <div>
      <div className="row between">
        <h2>Neue Videos</h2>
        <button className="btn small" disabled={loading} onClick={() => refresh(true)}>{loading ? 'Lädt …' : 'Aktualisieren'}</button>
      </div>
      {error && <p className="error">{error}</p>}
      {skipped.length > 0 && (
        <p className="muted small">
          Ohne Videos übersprungen: {skipped.join(', ')}. Du kannst {skipped.length === 1 ? 'diesen Kanal' : 'diese Kanäle'} in den Einstellungen entfernen.
        </p>
      )}
      {tooLong > 0 && <p className="muted small">{tooLong === 1 ? '1 Video ist ausgeblendet, weil es' : `${tooLong} Videos sind ausgeblendet, weil sie`} nicht mehr in deine Restzeit {tooLong === 1 ? 'passt' : 'passen'}.</p>}
      <div className="list">
        {fitting.map(v => (
          <button key={v.id} className="video" onClick={() => setPlaying(v)}>
            <div className="thumb">
              {v.thumb && <img src={v.thumb} alt="" loading="lazy" referrerPolicy="no-referrer" />}
              <span className="dur">{R.formatDuration(v.duration)}</span>
            </div>
            <div className="meta">
              <b>{v.title}</b>
              <span className="muted small">{v.channelTitle} · {R.categoryName(v.categoryId)} · {new Date(v.publishedAt).toLocaleDateString('de-DE')}</span>
            </div>
          </button>
        ))}
        {!loading && !fitting.length && !error && <p className="muted">Gerade passt kein Video zu deinen Regeln.</p>}
      </div>
    </div>
  )
}

function Empty({ title, text, onSettings }: { title: string; text: string; onSettings: () => void }) {
  return (
    <div className="card center">
      <h2>{title}</h2>
      <p className="muted">{text}</p>
      <button className="btn primary" onClick={onSettings}>Zu den Einstellungen</button>
    </div>
  )
}
