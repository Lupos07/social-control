// Speicherfristen: was wann neu geladen oder gelöscht wird. Reine Logik ohne Oberfläche.
//
//  - Von YouTube geladene Angaben (Titel, Kanalname, Länge, Bildadresse): nach 25 Tagen neu laden,
//    nach 30 Tagen ohne erfolgreiches Neuladen löschen. Übrig bleibt dann nur die Kennung (ID), damit
//    Playlists und Verlauf nicht verloren gehen; die Angaben kommen beim nächsten Abruf zurück.
//  - Videos, die es bei YouTube nicht mehr gibt, verschwinden aus Verlauf und Playlists.
//  - Verlauf: 12 Monate. Gesehen-Markierungen im Empfehlungsprofil: 180 Tage.
import { API_MAX_AGE_MS, DAY_MS, REFRESH_AFTER_MS, type Channel } from './rules.ts'
import type { Playlist, Progress } from './library.ts'
import type { Profile } from './recommend.ts'
import type { Refreshed, Video } from './youtube.ts'

export const HISTORY_MAX_AGE_MS = 365 * DAY_MS
export const SEEN_MAX_AGE_MS = 180 * DAY_MS

type Dated = { title: string; fetchedAt: number }
const due = (x: Dated, now: number) => !x.title || now - x.fetchedAt >= REFRESH_AFTER_MS
const expired = (x: Dated, now: number) => !!x.title && now - x.fetchedAt >= API_MAX_AGE_MS

// Nur die Kennungen behalten
export const bareVideo = (v: Video): Video => ({
  id: v.id, channelId: v.channelId, fromAllUploads: v.fromAllUploads,
  title: '', channelTitle: '', publishedAt: 0, duration: 0, categoryId: 0, thumb: '', fetchedAt: 0
})
export const bareChannel = (c: Channel): Channel => ({ id: c.id, title: '', handle: '', thumb: '', fetchedAt: 0 })

// ---------- Was ist fällig? ----------
export function dueVideoIds(progress: Record<string, Progress>, playlists: Playlist[], now: number): string[] {
  const all = [...Object.values(progress).map(p => p.v), ...playlists.flatMap(p => p.items)]
  return [...new Set(all.filter(v => due(v, now)).map(v => v.id))]
}
export const dueChannelIds = (channels: Channel[], now: number) => channels.filter(c => due(c, now)).map(c => c.id)

// ---------- Neu geladene Angaben einsetzen ----------
// undefined = bei YouTube nicht mehr vorhanden
function renew(v: Video, r: Refreshed<Video>): Video | undefined {
  if (!r.asked.has(v.id)) return v
  const f = r.found.get(v.id)
  return f && { ...f, fromAllUploads: v.fromAllUploads }
}
export function renewProgress(all: Record<string, Progress>, r: Refreshed<Video>): Record<string, Progress> {
  const out: Record<string, Progress> = {}
  for (const [k, p] of Object.entries(all)) {
    const v = renew(p.v, r)
    if (v) out[k] = v === p.v ? p : { ...p, v, d: v.duration, t: v.duration ? Math.min(p.t, v.duration) : p.t }
  }
  return out
}
export const renewPlaylists = (lists: Playlist[], r: Refreshed<Video>): Playlist[] =>
  lists.map(p => ({ ...p, items: p.items.map(v => renew(v, r)).filter((v): v is Video => v !== undefined) }))
// Kanäle bleiben in der Liste, auch wenn YouTube sie nicht mehr kennt – entfernen soll sie nur der Nutzer
export const renewChannels = (channels: Channel[], r: Refreshed<Channel>): Channel[] =>
  channels.map(c => (r.asked.has(c.id) ? r.found.get(c.id) ?? bareChannel(c) : c))

// ---------- Abgelaufenes löschen ----------
const purgeVideo = (v: Video, now: number) => (expired(v, now) ? bareVideo(v) : v)
export function purgeProgress(all: Record<string, Progress>, now: number): Record<string, Progress> {
  const out: Record<string, Progress> = {}
  for (const [k, p] of Object.entries(all)) {
    if (now - p.at >= HISTORY_MAX_AGE_MS) continue
    const v = purgeVideo(p.v, now)
    out[k] = v === p.v ? p : { ...p, v, d: 0 }
  }
  return out
}
export const purgePlaylists = (lists: Playlist[], now: number): Playlist[] =>
  lists.map(p => ({ ...p, items: p.items.map(v => purgeVideo(v, now)) }))
export const purgeChannels = (channels: Channel[], now: number): Channel[] =>
  channels.map(c => (expired(c, now) ? bareChannel(c) : c))
export const purgeProfile = (p: Profile, now: number): Profile => ({
  ...p, seen: Object.fromEntries(Object.entries(p.seen).filter(([, at]) => now - at < SEEN_MAX_AGE_MS))
})
