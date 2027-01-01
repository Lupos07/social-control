import { useEffect, useMemo, useRef, useState } from 'react'
import * as S from '../storage'
import { ApiError, fetchFeed, sanitizeCache, searchYouTube, type Video } from '../youtube'
import { searchLocal, terms } from '../search'
import { channelCache } from './Channels'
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
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [online, setOnline] = useState<{ q: string; videos: Video[] } | null>(null)
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState('')

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 150)
    return () => clearTimeout(t)
  }, [query])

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

  // Suche: alles, was die App schon kennt (Feed, geöffnete Kanäle, Verlauf, Playlists) + Online-Treffer
  const searchActive = terms(debounced).length > 0
  const results = useMemo(() => {
    if (!searchActive) return null
    const corpus: Video[] = [...videos]
    for (const c of channelCache.values()) corpus.push(...c.videos)
    for (const p of Object.values(lib.progress)) corpus.push(p.v)
    for (const p of lib.playlists) corpus.push(...p.items)
    if (online && online.q === debounced) corpus.unshift(...online.videos)
    const known = corpus.filter(v => v.title)
    const local = searchLocal(known, debounced)
    // Online-Treffer zuerst, danach lokale (ohne Doppelte)
    const onl = online && online.q === debounced ? online.videos.map(v => v.id) : []
    const order = [...new Set([...onl, ...local.map(v => v.id)])]
    const byId = new Map(known.map(v => [v.id, v]))
    return applyFilter(order.map(id => byId.get(id)!).filter(v => !hiddenIds.has(v.id)), lib.filter)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced, videos, online, lib.progress, lib.playlists, lib.filter, hiddenIds])

  async function searchOnline() {
    const q = query.trim()
    if (!q || searching) return
    setDebounced(q)
    setSearching(true)
    setSearchError('')
    try {
      const v = await searchYouTube(q, new Set(c.channels.map(ch => ch.id)), apiKey)
      setOnline({ q, videos: v })
    } catch (e) {
      setSearchError(e instanceof ApiError ? e.message : 'Suche fehlgeschlagen.')
    } finally {
      setSearching(false)
    }
  }

  if (!apiKey) return <Empty title="Noch kein YouTube-Schlüssel" text="Trage in den Einstellungen deinen API-Schlüssel ein, damit Social Control die Videos deiner Creator laden kann." onSettings={onSettings} />
  if (!c.channels.length) return <Empty title="Noch keine Creator" text="Füge in den Einstellungen die YouTube-Kanäle hinzu, die du sehen möchtest." onSettings={onSettings} />

  const searchBox = (
    <form className="searchbar" role="search" onSubmit={e => { e.preventDefault(); searchOnline() }}>
      <svg className="sicon" viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">
        <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
        <line x1="15.5" y1="15.5" x2="20.5" y2="20.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <input
        type="search" enterKeyHint="search" placeholder="Themen, Titel oder Kanäle suchen" value={query} maxLength={100}
        onChange={e => setQuery(e.target.value)} aria-label="Suchen"
      />
      {query && <button type="button" className="sclear" aria-label="Suche leeren" onClick={() => { setQuery(''); setDebounced(''); setOnline(null) }}>✕</button>}
    </form>
  )

  if (results) {
    const onlineDone = online?.q === debounced
    return (
      <div className="feed">
        {searchBox}
        <div className="feedhead">
          <p className="muted small">{results.shown.length} {results.shown.length === 1 ? 'Treffer' : 'Treffer'} für „{debounced}“{onlineDone ? ' (inkl. YouTube, von Social Control auf deine Kanäle gefiltert)' : ''}</p>
          {!onlineDone && (
            <button className="btn small" disabled={searching} onClick={searchOnline} title="Kostet 100 von 10.000 Tageseinheiten">
              {searching ? 'Sucht …' : 'In deinen Kanälen auf YouTube suchen'}
            </button>
          )}
        </div>
        {searchError && <p className="error">{searchError}</p>}
        {results.tooLong > 0 && <p className="muted small">{results.tooLong} {results.tooLong === 1 ? 'Treffer passt' : 'Treffer passen'} nicht mehr in deine Restzeit.</p>}
        <div className="grid">
          {results.shown.map(v => (
            <VideoCard key={v.id} v={v} progress={lib.progress[v.id]} onOpen={lib.play} onAdd={lib.addTo} />
          ))}
        </div>
        {!results.shown.length && (
          <p className="muted">
            {onlineDone ? 'Auch bei YouTube nichts Passendes in deinen Kanälen gefunden.' : 'Unter den geladenen Videos nichts gefunden. Probier die Suche auf YouTube.'}
          </p>
        )}
      </div>
    )
  }

  return (
    <div className="feed">
      {searchBox}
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
