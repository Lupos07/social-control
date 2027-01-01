import { useEffect, useMemo, useRef, useState } from 'react'
import * as R from '../rules'
import { ApiError, fetchChannelPage, type Video } from '../youtube'
import { applyFilter } from '../filter'
import type { Lib } from '../App'
import VideoCard from './VideoCard'

// Zwischenspeicher für diese Sitzung der App, damit ein Kanal nicht bei jedem Öffnen neu geladen wird
export const channelCache = new Map<string, { at: number; videos: Video[]; next: { token: string; all: boolean } | null }>()
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export default function Channels({ lib }: { lib: Lib }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<R.Channel | null>(null)
  const channels = lib.settings.content.channels

  const list = useMemo(() => {
    const q = norm(query.trim())
    return [...channels]
      .sort((a, b) => a.title.localeCompare(b.title, 'de'))
      .filter(c => !q || norm(c.title).includes(q) || norm(c.handle).includes(q))
  }, [channels, query])

  if (open) return <ChannelPage channel={open} lib={lib} onBack={() => setOpen(null)} />

  return (
    <div className="narrow">
      <h2>Kanäle</h2>
      <input className="search" type="search" placeholder={`${channels.length} Kanäle durchsuchen`} value={query} onChange={e => setQuery(e.target.value)} />
      <ul className="chlist">
        {list.map(c => (
          <li key={c.id}>
            <button onClick={() => setOpen(c)}>
              {c.thumb ? <img src={c.thumb} alt="" referrerPolicy="no-referrer" /> : <span className="avatar">{c.title.slice(0, 1) || '?'}</span>}
              <span><b>{c.title || 'Kanal wird neu geladen'}</b><small>{c.handle}</small></span>
              <span className="chev">›</span>
            </button>
          </li>
        ))}
        {!list.length && <li className="muted">Kein Kanal gefunden.</li>}
      </ul>
    </div>
  )
}

function ChannelPage({ channel, lib, onBack }: { channel: R.Channel; lib: Lib; onBack: () => void }) {
  const hit = channelCache.get(channel.id)
  const [videos, setVideos] = useState<Video[]>(hit?.videos ?? [])
  const [next, setNext] = useState(hit?.next ?? null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const busy = useRef(false)

  async function load(more: boolean) {
    if (busy.current || !lib.apiKey) return
    busy.current = true
    setLoading(true)
    setError('')
    try {
      const r = await fetchChannelPage(channel.id, lib.settings.content.hideShorts, lib.apiKey, more && next ? next : undefined)
      const all = more ? [...videos, ...r.videos.filter(v => !videos.some(x => x.id === v.id))] : r.videos
      setVideos(all)
      setNext(r.next)
      channelCache.set(channel.id, { at: Date.now(), videos: all, next: r.next })
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Fehler beim Laden.')
    } finally {
      busy.current = false
      setLoading(false)
    }
  }

  useEffect(() => {
    const c = channelCache.get(channel.id)
    if (!c || Date.now() - c.at > 30 * 60 * 1000) load(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channel.id])

  const sorted = [...videos].sort((a, b) => b.publishedAt - a.publishedAt)
  const { shown, tooLong } = applyFilter(sorted, lib.filter)

  return (
    <div>
      <button className="btn small" onClick={onBack}>← Alle Kanäle</button>
      <div className="chhead">
        {channel.thumb && <img src={channel.thumb} alt="" referrerPolicy="no-referrer" />}
        <div><h2>{channel.title || 'Kanal'}</h2><span className="muted small">{channel.handle}</span></div>
      </div>
      {error && <p className="error">{error}</p>}
      {tooLong > 0 && <p className="muted small">{tooLong} {tooLong === 1 ? 'Video passt' : 'Videos passen'} nicht mehr in deine Restzeit.</p>}
      <div className="grid">
        {shown.map(v => (
          <VideoCard key={v.id} v={v} progress={lib.progress[v.id]} onOpen={lib.play} onAdd={lib.addTo} showChannel={false} />
        ))}
      </div>
      {loading && <p className="muted">Lädt …</p>}
      {!loading && !shown.length && !error && <p className="muted">Keine passenden Videos.</p>}
      {next && !loading && <button className="btn block" onClick={() => load(true)}>Mehr laden</button>}
    </div>
  )
}
