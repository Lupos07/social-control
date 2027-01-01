import { useEffect, useMemo, useRef, useState } from 'react'
import * as S from '../storage'
import { ApiError, fetchFeed, sanitizeCache, type Video } from '../youtube'
import { rank } from '../recommend'
import { applyFilter } from '../filter'
import type { Lib } from '../App'
import VideoCard from './VideoCard'

const REFRESH_MS = 30 * 60 * 1000
const newSeed = () => Math.floor(Math.random() * 2 ** 31)

export default function Feed({ lib, apiKey, onSettings }: { lib: Lib; apiKey: string; onSettings: () => void }) {
  const c = lib.settings.content
  const cacheKey = c.hideShorts + '|' + c.channels.map(ch => ch.id).join(',')
  const initial = useMemo(() => {
    const cached = sanitizeCache(S.loadCache())
    return cached && cached.key === cacheKey ? cached : null
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [videos, setVideos] = useState<Video[]>(initial?.videos ?? [])
  const [skipped, setSkipped] = useState<string[]>(initial?.skipped ?? [])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sort, setSort] = useState<S.SortMode>(S.loadSort)
  const [seed, setSeed] = useState(newSeed) // neue Mischung bei jedem Öffnen
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set())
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

  // „Für dich“ wird nur beim Laden/Aktualisieren neu gemischt, nicht bei jedem Klick
  const ordered = useMemo(
    () => (sort === 'new' ? videos : rank(lib.profile, videos, seed)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [videos, sort, seed]
  )
  const { shown, tooLong } = applyFilter(ordered.filter(v => !hiddenIds.has(v.id)), lib.filter)

  if (!apiKey) return <Empty title="Noch kein YouTube-Schlüssel" text="Trage in den Einstellungen deinen API-Schlüssel ein, damit Social Control die Videos deiner Creator laden kann." onSettings={onSettings} />
  if (!c.channels.length) return <Empty title="Noch keine Creator" text="Füge in den Einstellungen die YouTube-Kanäle hinzu, die du sehen möchtest." onSettings={onSettings} />

  return (
    <div className="feed">
      <div className="feedhead">
        <div className="seg compact">
          <button className={sort === 'foryou' ? 'on' : ''} onClick={() => { setSort('foryou'); S.storeSort('foryou') }}>Für dich</button>
          <button className={sort === 'new' ? 'on' : ''} onClick={() => { setSort('new'); S.storeSort('new') }}>Neueste</button>
        </div>
        <button className="btn small" disabled={loading} onClick={() => { setSeed(newSeed()); refresh(true) }}>
          {loading ? 'Lädt …' : 'Aktualisieren'}
        </button>
      </div>
      {error && <p className="error">{error}</p>}
      {skipped.length > 0 && (
        <p className="muted small">Ohne Videos übersprungen: {skipped.join(', ')}. Du kannst {skipped.length === 1 ? 'diesen Kanal' : 'diese Kanäle'} in den Einstellungen entfernen.</p>
      )}
      {tooLong > 0 && (
        <p className="muted small">{tooLong === 1 ? '1 Video ist ausgeblendet, weil es' : `${tooLong} Videos sind ausgeblendet, weil sie`} nicht mehr in deine Restzeit {tooLong === 1 ? 'passt' : 'passen'}.</p>
      )}
      <div className="grid">
        {shown.map(v => (
          <VideoCard
            key={v.id}
            v={v}
            progress={lib.progress[v.id]}
            onOpen={lib.play}
            onAdd={lib.addTo}
            onDislike={x => { lib.dislike(x); setHiddenIds(h => new Set(h).add(x.id)) }}
          />
        ))}
      </div>
      {!loading && !shown.length && !error && <p className="muted">Gerade passt kein Video zu deinen Regeln.</p>}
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
