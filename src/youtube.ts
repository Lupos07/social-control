// Anbindung an die offizielle YouTube Data API v3 (nur öffentliche Daten, kein Login).
// Verbrauch pro Aktualisierung: 1 Einheit je Creator + 1 Einheit je 50 Videos.
import { CHANNEL_ID_RE, DAY_MS, VIDEO_ID_RE, stampOf, type Channel } from './rules.ts'

const API = 'https://www.googleapis.com/youtube/v3/'

export type Video = {
  id: string
  title: string
  channelId: string
  channelTitle: string
  publishedAt: number
  duration: number // Sekunden
  categoryId: number
  thumb: string
  fromAllUploads: boolean // true = aus der Gesamtliste (Shorts nicht vorgefiltert)
  fetchedAt: number // wann zuletzt von YouTube geladen (siehe retention.ts)
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function call(path: string, params: Record<string, string>, key: string): Promise<any> {
  const url = new URL(path, API)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  url.searchParams.set('key', key)
  let res: Response
  try {
    res = await fetch(url.toString(), { credentials: 'omit', referrerPolicy: 'strict-origin-when-cross-origin' })
  } catch {
    throw new ApiError('Keine Verbindung zu YouTube.', 0)
  }
  if (!res.ok) {
    let reason = ''
    try {
      reason = (await res.json())?.error?.errors?.[0]?.reason ?? ''
    } catch {
      /* egal */
    }
    if (res.status === 403 && reason === 'quotaExceeded') throw new ApiError('Das Tageskontingent der YouTube-Schnittstelle ist aufgebraucht. Morgen geht es wieder.', 403)
    if (res.status === 403 || res.status === 400) throw new ApiError('Der API-Schlüssel wurde abgelehnt. Prüfe den Schlüssel und seine Einschränkungen in Google Cloud.', res.status)
    throw new ApiError(`YouTube hat mit Fehler ${res.status} geantwortet.`, res.status)
  }
  return res.json()
}

const safeThumb = (u: unknown, host: string) => (typeof u === 'string' && u.startsWith(`https://${host}/`) ? u : '')

// ISO-8601-Dauer wie "PT1H2M3S" in Sekunden
export function parseDuration(iso: string): number {
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(iso || '')
  if (!m) return 0
  return (+(m[1] || 0)) * 86400 + (+(m[2] || 0)) * 3600 + (+(m[3] || 0)) * 60 + (+(m[4] || 0))
}

function toChannel(item: any): Channel {
  return {
    id: item.id,
    title: String(item.snippet?.title ?? '').slice(0, 120),
    handle: String(item.snippet?.customUrl ?? '').slice(0, 120),
    thumb: safeThumb(item.snippet?.thumbnails?.default?.url, 'yt3.ggpht.com'),
    fetchedAt: Date.now()
  }
}

function toVideo(it: any, fromAll: boolean): Video | null {
  if (!VIDEO_ID_RE.test(it?.id) || !CHANNEL_ID_RE.test(it?.snippet?.channelId)) return null
  return {
    id: it.id,
    title: String(it.snippet?.title ?? '').slice(0, 200),
    channelId: it.snippet.channelId,
    channelTitle: String(it.snippet?.channelTitle ?? '').slice(0, 120),
    publishedAt: Date.parse(it.snippet?.publishedAt) || 0,
    duration: parseDuration(it.contentDetails?.duration),
    categoryId: Number(it.snippet?.categoryId) || 0,
    thumb: safeThumb(it.snippet?.thumbnails?.medium?.url, 'i.ytimg.com'),
    fromAllUploads: fromAll,
    fetchedAt: Date.now()
  }
}
const isLive = (it: any) => !!it?.snippet?.liveBroadcastContent && it.snippet.liveBroadcastContent !== 'none' // live oder geplant

// "@kurzgesagt", "kurzgesagt" oder "https://www.youtube.com/@kurzgesagt" -> Kanal
export async function findChannel(input: string, key: string): Promise<Channel> {
  let v = input.trim()
  v = v.replace(/^https?:\/\/(www\.|m\.)?youtube\.com\//i, '')
  const idMatch = /^channel\/(UC[A-Za-z0-9_-]{22})/.exec(v) || /^(UC[A-Za-z0-9_-]{22})$/.exec(v)
  const params: Record<string, string> = { part: 'snippet' }
  if (idMatch) params.id = idMatch[1]
  else {
    const handle = v.replace(/^@/, '').replace(/[/?#].*$/, '')
    if (!/^[A-Za-z0-9._-]{3,100}$/.test(handle)) throw new ApiError('Bitte gib ein gültiges @Handle oder einen Kanal-Link ein.', 0)
    params.forHandle = '@' + handle
  }
  const data = await call('channels', params, key)
  const item = data?.items?.[0]
  if (!item || !CHANNEL_ID_RE.test(item.id)) throw new ApiError('Diesen Kanal habe ich nicht gefunden.', 404)
  return toChannel(item)
}

// Holt die neuesten Video-IDs eines Kanals.
// Mit longOnly wird YouTubes Liste „nur lange Videos“ (UULF…) genutzt – Shorts sind dann nicht enthalten.
async function latestIds(channelId: string, longOnly: boolean, key: string): Promise<{ ids: string[]; all: boolean }> {
  const suffix = channelId.slice(2)
  if (longOnly) {
    try {
      const d = await call('playlistItems', { part: 'contentDetails', playlistId: 'UULF' + suffix, maxResults: '12' }, key)
      return { ids: (d.items ?? []).map((i: any) => i?.contentDetails?.videoId).filter((x: unknown) => typeof x === 'string' && VIDEO_ID_RE.test(x)), all: false }
    } catch (e) {
      if (!(e instanceof ApiError) || e.status !== 404) throw e
      // Liste gibt es (noch) nicht – auf alle Uploads ausweichen
    }
  }
  const d = await call('playlistItems', { part: 'contentDetails', playlistId: 'UU' + suffix, maxResults: '12' }, key)
  return { ids: (d.items ?? []).map((i: any) => i?.contentDetails?.videoId).filter((x: unknown) => typeof x === 'string' && VIDEO_ID_RE.test(x)), all: true }
}

export type FeedResult = { videos: Video[]; skipped: string[] }

// Lädt mehrere Kanäle gleichzeitig (höchstens `limit` auf einmal)
async function mapLimit<T, R>(items: T[], limit: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length)
  let next = 0
  const worker = async () => {
    while (next < items.length) {
      const i = next++
      out[i] = await fn(items[i])
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return out
}

export async function fetchFeed(channels: Channel[], longOnly: boolean, key: string): Promise<FeedResult> {
  const fromAll = new Set<string>()
  const ids: string[] = []
  const skipped: string[] = []
  const results = await mapLimit(channels, 6, async ch => {
    try {
      return await latestIds(ch.id, longOnly, key)
    } catch (e) {
      // Kanal ohne Videos oder gelöscht: überspringen statt den ganzen Feed abzubrechen.
      // Schlüssel- oder Kontingent-Fehler betreffen alle Kanäle und werden weitergegeben.
      if (e instanceof ApiError && e.status === 404) {
        skipped.push(ch.title || ch.handle || ch.id)
        return { ids: [] as string[], all: false }
      }
      throw e
    }
  })
  for (const r of results) {
    for (const id of r.ids) {
      if (r.all) fromAll.add(id)
      ids.push(id)
    }
  }
  const unique = [...new Set(ids)]
  const chunks: string[][] = []
  for (let i = 0; i < unique.length; i += 50) chunks.push(unique.slice(i, i + 50))
  const pages = await mapLimit(chunks, 4, chunk =>
    call('videos', { part: 'snippet,contentDetails', id: chunk.join(','), maxResults: '50' }, key)
  )
  const videos: Video[] = []
  for (const d of pages) {
    for (const it of d.items ?? []) {
      const v = isLive(it) ? null : toVideo(it, fromAll.has(it?.id))
      if (v) videos.push(v)
    }
  }
  return { videos: videos.sort((a, b) => b.publishedAt - a.publishedAt), skipped: skipped.slice(0, 50) }
}

// Ein einzelnes gespeichertes Video prüfen (für Cache, Verlauf und Playlists)
export function sanitizeVideo(v: any, now = Date.now()): Video | null {
  if (!v || !VIDEO_ID_RE.test(v.id) || !CHANNEL_ID_RE.test(v.channelId) || !Number.isFinite(Number(v.duration))) return null
  return {
    id: v.id, title: String(v.title ?? '').slice(0, 200), channelId: v.channelId,
    channelTitle: String(v.channelTitle ?? '').slice(0, 120), publishedAt: Number(v.publishedAt) || 0,
    duration: Math.max(0, Number(v.duration) || 0), categoryId: Number(v.categoryId) || 0,
    thumb: safeThumb(v.thumb, 'i.ytimg.com'), fromAllUploads: v.fromAllUploads === true,
    fetchedAt: stampOf(v.fetchedAt, now)
  }
}

async function videoDetails(ids: string[], key: string, fromAll: Set<string>): Promise<Video[]> {
  const out: Video[] = []
  for (let i = 0; i < ids.length; i += 50) {
    const d = await call('videos', { part: 'snippet,contentDetails', id: ids.slice(i, i + 50).join(','), maxResults: '50' }, key)
    for (const it of d.items ?? []) {
      const v = isLive(it) ? null : toVideo(it, fromAll.has(it?.id))
      if (v) out.push(v)
    }
  }
  return out
}

// Gespeicherte Einträge auffrischen (1 Einheit je 50 Stück). `asked` enthält nur, was wirklich
// beantwortet wurde: Bricht die Verbindung ab, gilt der Rest als unverändert und nicht als gelöscht.
export type Refreshed<T> = { asked: Set<string>; found: Map<string, T>; error: ApiError | null }

async function refreshByIds<T>(path: string, part: string, ids: string[], key: string, map: (it: any) => T | null): Promise<Refreshed<T>> {
  const out: Refreshed<T> = { asked: new Set(), found: new Map(), error: null }
  for (let i = 0; i < ids.length; i += 50) {
    const chunk = ids.slice(i, i + 50)
    try {
      const d = await call(path, { part, id: chunk.join(','), maxResults: '50' }, key)
      for (const it of Array.isArray(d?.items) ? d.items : []) {
        const x = map(it)
        if (x) out.found.set(it.id, x)
      }
      for (const id of chunk) out.asked.add(id)
    } catch (e) {
      out.error = e instanceof ApiError ? e : new ApiError('Unbekannter Fehler beim Laden.', 0)
      break
    }
  }
  return out
}
export const refreshVideos = (ids: string[], key: string) => refreshByIds<Video>('videos', 'snippet,contentDetails', ids, key, it => toVideo(it, false))
export const refreshChannels = (ids: string[], key: string) =>
  refreshByIds<Channel>('channels', 'snippet', ids, key, it => (CHANNEL_ID_RE.test(it?.id) ? toChannel(it) : null))

// Online-Suche bei YouTube (100 Einheiten) – es bleiben nur Videos der eigenen Creator übrig
export async function searchYouTube(query: string, channelIds: Set<string>, key: string): Promise<Video[]> {
  const q = query.trim().slice(0, 100)
  if (!q) return []
  const d = await call('search', { part: 'snippet', type: 'video', q, maxResults: '50', safeSearch: 'moderate' }, key)
  const ids = (d.items ?? [])
    .filter((i: any) => VIDEO_ID_RE.test(i?.id?.videoId) && channelIds.has(i?.snippet?.channelId))
    .map((i: any) => i.id.videoId as string)
  if (!ids.length) return []
  const unique = [...new Set<string>(ids)]
  // Herkunft unbekannt: wie „alle Uploads“ behandeln, damit kurze Videos (mögliche Shorts) gefiltert werden
  return videoDetails(unique, key, new Set(unique))
}

// Alle Videos eines Kanals, seitenweise (50 pro Seite, neueste zuerst)
export async function fetchChannelPage(
  channelId: string, longOnly: boolean, key: string, page?: { token: string; all: boolean }
): Promise<{ videos: Video[]; next: { token: string; all: boolean } | null }> {
  const suffix = channelId.slice(2)
  let all = page ? page.all : !longOnly
  const params = (pl: string) => ({ part: 'contentDetails', playlistId: pl, maxResults: '50', ...(page ? { pageToken: page.token } : {}) })
  let d: any
  try {
    d = await call('playlistItems', params((all ? 'UU' : 'UULF') + suffix), key)
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 404) throw e
    if (all) return { videos: [], next: null } // Kanal ohne Videos
    all = true
    try {
      d = await call('playlistItems', params('UU' + suffix), key)
    } catch (e2) {
      if (e2 instanceof ApiError && e2.status === 404) return { videos: [], next: null }
      throw e2
    }
  }
  const ids = (d.items ?? []).map((i: any) => i?.contentDetails?.videoId).filter((x: unknown) => typeof x === 'string' && VIDEO_ID_RE.test(x))
  const videos = await videoDetails(ids, key, all ? new Set(ids) : new Set())
  const token = typeof d.nextPageToken === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(d.nextPageToken) ? d.nextPageToken : ''
  return { videos: videos.sort((a, b) => b.publishedAt - a.publishedAt), next: token ? { token, all } : null }
}

export const CACHE_MAX_AGE_MS = 7 * DAY_MS

// Zwischengespeicherte Videos aus dem Speicher prüfen (älter als 7 Tage: verwerfen)
export function sanitizeCache(raw: unknown, now = Date.now()): { at: number; key: string; videos: Video[]; skipped: string[] } | null {
  const r = raw as Record<string, unknown> | null
  if (!r || !Array.isArray(r.videos)) return null
  const at = Number(r.at) || 0
  if (now - at > CACHE_MAX_AGE_MS) return null
  const videos = (r.videos as any[]).map(v => sanitizeVideo(v, now)).filter((v): v is Video => v !== null)
  const skipped = Array.isArray(r.skipped) ? (r.skipped as unknown[]).filter((x): x is string => typeof x === 'string').map(x => x.slice(0, 120)).slice(0, 50) : []
  return { at, key: String(r.key ?? ''), videos, skipped }
}
