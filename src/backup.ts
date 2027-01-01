// Export und Import. Der API-Schlüssel ist nie enthalten, ebenso wenig das heutige Zeitkonto.
// Von Videos und Kanälen stehen nur die Kennungen in der Datei: Titel und Bilder unterliegen der
// 30-Tage-Frist und werden nach dem Import frisch geladen.
import { sanitize, type Settings } from './rules.ts'
import { sanitizePlaylists, sanitizeProgress, type Playlist, type Progress } from './library.ts'
import { sanitizeProfile, type Profile } from './recommend.ts'
import type { Video } from './youtube.ts'

const APP = 'social-control'
const FORMAT = 1
export const MAX_BACKUP_BYTES = 10 * 1024 * 1024

export type BackupData = {
  settings: Settings
  playlists: Playlist[]
  progress: Record<string, Progress>
  profile: Profile
  theme: string
}

const slim = (v: Video) => ({ id: v.id, channelId: v.channelId, duration: 0, fromAllUploads: v.fromAllUploads })

export function buildBackup(d: BackupData, now = Date.now()): string {
  return JSON.stringify(
    {
      app: APP,
      format: FORMAT,
      exportedAt: new Date(now).toISOString(),
      settings: { ...d.settings, content: { ...d.settings.content, channels: d.settings.content.channels.map(c => ({ id: c.id })) } },
      playlists: d.playlists.map(p => ({ id: p.id, name: p.name, at: p.at, items: p.items.map(slim) })),
      progress: Object.fromEntries(Object.entries(d.progress).map(([k, p]) => [k, { t: p.t, d: 0, at: p.at, v: slim(p.v) }])),
      profile: d.profile,
      theme: d.theme
    },
    null,
    2
  )
}

// Prüft eine Datei. Alles läuft durch dieselben Prüfungen wie der eigene Speicher.
export function parseBackup(text: string, now = Date.now()): BackupData {
  let r: any
  try {
    r = text.length <= MAX_BACKUP_BYTES ? JSON.parse(text) : null
  } catch {
    r = null
  }
  if (!r || typeof r !== 'object' || r.app !== APP) throw new Error('Das ist keine Exportdatei von Social Control.')
  if (r.format !== FORMAT) throw new Error('Diese Datei stammt aus einer neueren Version. Bitte aktualisiere zuerst die App.')
  return {
    settings: sanitize(r.settings, now),
    playlists: sanitizePlaylists(r.playlists, now),
    progress: sanitizeProgress(r.progress, now),
    profile: sanitizeProfile(r.profile, now),
    theme: typeof r.theme === 'string' ? r.theme : ''
  }
}

// ---------- Zusammenführen: Vorhandenes bleibt, Neues kommt dazu ----------
export function mergeChannels(cur: Settings['content']['channels'], add: Settings['content']['channels']) {
  const known = new Set(cur.map(c => c.id))
  return [...cur, ...add.filter(c => !known.has(c.id))]
}
export function mergePlaylists(cur: Playlist[], add: Playlist[]): Playlist[] {
  const out = cur.map(p => {
    const same = add.find(a => a.id === p.id)
    if (!same) return p
    const known = new Set(p.items.map(v => v.id))
    return { ...p, items: [...p.items, ...same.items.filter(v => !known.has(v.id))] }
  })
  const ids = new Set(cur.map(p => p.id))
  return sanitizePlaylists([...out, ...add.filter(p => !ids.has(p.id))])
}
export function mergeProgress(cur: Record<string, Progress>, add: Record<string, Progress>): Record<string, Progress> {
  const out = { ...cur }
  for (const [k, p] of Object.entries(add)) {
    if (!out[k]) out[k] = p
    else if (p.at > out[k].at) out[k] = { ...out[k], t: p.t, at: p.at } // neuere Position, vorhandene Videodaten
  }
  return sanitizeProgress(out)
}
export const isEmptyProfile = (p: Profile) => ![p.channels, p.cats, p.words, p.seen].some(m => Object.keys(m).length)
