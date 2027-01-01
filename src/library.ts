// Bibliothek: Fortschritt, Verlauf und Playlists. Alles bleibt im Speicher dieses Geräts.
import { VIDEO_ID_RE } from './rules.ts'
import { sanitizeVideo, type Video } from './youtube.ts'

export type Progress = { t: number; d: number; at: number; v: Video } // t = Position in Sekunden
export type Playlist = { id: string; name: string; at: number; items: Video[] }

const MAX_PROGRESS = 400
const MAX_PLAYLISTS = 50
const MAX_ITEMS = 500

export function sanitizeProgress(raw: unknown, now = Date.now()): Record<string, Progress> {
  const out: Record<string, Progress> = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  const list = Object.entries(raw as Record<string, any>)
    .filter(([k, p]) => VIDEO_ID_RE.test(k) && p && typeof p === 'object')
    .map(([k, p]) => {
      const v = sanitizeVideo(p.v, now)
      const d = Number(p.d) > 0 ? Number(p.d) : v?.duration ?? 0
      const t = Math.max(0, Number(p.t) || 0)
      // d = 0: Die Videolänge wurde gelöscht und wird noch neu geladen – die Position bleibt erhalten
      return v && v.id === k ? { k, p: { t: d ? Math.min(d, t) : t, d, at: Number(p.at) || 0, v } } : null
    })
    .filter((x): x is { k: string; p: Progress } => x !== null)
    .sort((a, b) => b.p.at - a.p.at)
    .slice(0, MAX_PROGRESS)
  for (const { k, p } of list) out[k] = p
  return out
}

export const isFinished = (p?: Progress) => !!p && p.d > 0 && (p.t >= p.d * 0.95 || p.d - p.t < 20)

// Wo geht es weiter? (0 = von vorne)
export const resumeAt = (p?: Progress) => (p && !isFinished(p) && p.t > 5 ? Math.floor(p.t - 2) : 0)

// Wie viel vom Video ist noch übrig? Zählt gegen die Restzeit der Sitzung.
export const leftToWatch = (v: Video, p?: Progress) => Math.max(0, v.duration - resumeAt(p))

export const fraction = (p?: Progress) => (p && p.d > 0 ? Math.min(1, p.t / p.d) : 0)

export function updateProgress(all: Record<string, Progress>, v: Video, t: number, now = Date.now()) {
  const d = v.duration || all[v.id]?.d || 0
  const next = { ...all, [v.id]: { t: Math.max(0, Math.min(d || t, t)), d, at: now, v } }
  return sanitizeProgress(next, now)
}

const newId = () => {
  const a = new Uint8Array(8)
  crypto.getRandomValues(a)
  return Array.from(a, b => b.toString(16).padStart(2, '0')).join('')
}

export function sanitizePlaylists(raw: unknown, now = Date.now()): Playlist[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter(p => p && typeof p === 'object' && typeof p.id === 'string' && /^[a-f0-9]{16}$/.test(p.id))
    .map(p => {
      const seen = new Set<string>()
      const items = (Array.isArray(p.items) ? p.items : [])
        .map((v: unknown) => sanitizeVideo(v, now))
        .filter((v: Video | null): v is Video => v !== null && !seen.has(v.id) && (seen.add(v.id), true))
        .slice(0, MAX_ITEMS)
      return { id: p.id as string, name: String(p.name ?? '').trim().slice(0, 60) || 'Playlist', at: Number(p.at) || 0, items }
    })
    .slice(0, MAX_PLAYLISTS)
}

export const createPlaylist = (lists: Playlist[], name: string): Playlist[] =>
  lists.length >= MAX_PLAYLISTS ? lists : [...lists, { id: newId(), name: name.trim().slice(0, 60) || 'Playlist', at: Date.now(), items: [] }]

export const renamePlaylist = (lists: Playlist[], id: string, name: string) =>
  lists.map(p => (p.id === id ? { ...p, name: name.trim().slice(0, 60) || p.name } : p))

export const deletePlaylist = (lists: Playlist[], id: string) => lists.filter(p => p.id !== id)

export function toggleInPlaylist(lists: Playlist[], id: string, v: Video): Playlist[] {
  return lists.map(p => {
    if (p.id !== id) return p
    const has = p.items.some(x => x.id === v.id)
    if (has) return { ...p, items: p.items.filter(x => x.id !== v.id) }
    return p.items.length >= MAX_ITEMS ? p : { ...p, items: [...p.items, v] }
  })
}
