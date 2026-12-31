// Regeln, Nutzungen und Sperren – übernommen aus SocialFokus.
// Alles hier ist reine Logik ohne Oberfläche, damit sie sich gut testen lässt.

export type DayCfg = { enabled: boolean; uses: number; maxMinutes: number }

export type Channel = { id: string; title: string; handle: string; thumb: string }

export type Settings = {
  limits: {
    enabled: boolean
    mode: 'same' | 'perDay'
    same: { uses: number; maxMinutes: number }
    days: Record<number, DayCfg> // 0 = Sonntag
    pauseMinutes: number
    filterByDuration: boolean
  }
  content: {
    hideShorts: boolean
    categories: { enabled: boolean; mode: 'block' | 'allow'; list: number[] }
    channels: Channel[]
    instagram: string[]
  }
}

export type Usage = {
  date: string
  started: number
  pending: boolean
  active: { start: number; end: number } | null
  lastEnd: number
}

export type Meta = { limitsChangedDate: string }

export const EDIT_WINDOW_MS = 5 * 60 * 1000

// YouTube-Kategorien (IDs der offiziellen Schnittstelle)
export const CATEGORIES: [number, string][] = [
  [1, 'Film & Animation'], [2, 'Autos & Fahrzeuge'], [10, 'Musik'], [15, 'Tiere'],
  [17, 'Sport'], [19, 'Reisen & Events'], [20, 'Gaming'], [22, 'Menschen & Blogs'],
  [23, 'Comedy'], [24, 'Unterhaltung'], [25, 'Nachrichten & Politik'], [26, 'Anleitungen & Stil'],
  [27, 'Bildung'], [28, 'Wissenschaft & Technik'], [29, 'Soziales Engagement']
]
const CATEGORY_IDS = new Set(CATEGORIES.map(c => c[0]))
export const categoryName = (id: number) => CATEGORIES.find(c => c[0] === id)?.[1] ?? 'Sonstiges'

export const CHANNEL_ID_RE = /^UC[A-Za-z0-9_-]{22}$/
export const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/
export const IG_USER_RE = /^[a-z0-9._]{1,30}$/

const DEFAULT_DAYS: Record<number, DayCfg> = {
  0: { enabled: true, uses: 4, maxMinutes: 45 },
  1: { enabled: true, uses: 3, maxMinutes: 20 },
  2: { enabled: true, uses: 3, maxMinutes: 20 },
  3: { enabled: true, uses: 3, maxMinutes: 20 },
  4: { enabled: true, uses: 3, maxMinutes: 20 },
  5: { enabled: true, uses: 3, maxMinutes: 30 },
  6: { enabled: true, uses: 4, maxMinutes: 45 }
}

export const DEFAULTS: Settings = {
  limits: {
    enabled: false,
    mode: 'same',
    same: { uses: 3, maxMinutes: 30 },
    days: DEFAULT_DAYS,
    pauseMinutes: 30,
    filterByDuration: true
  },
  content: {
    hideShorts: true,
    categories: { enabled: false, mode: 'block', list: [] },
    channels: [],
    instagram: []
  }
}

// ---------- Prüfung gespeicherter Daten ----------

type AnyObj = Record<string, unknown>
const obj = (x: unknown): AnyObj => (x && typeof x === 'object' && !Array.isArray(x) ? (x as AnyObj) : {})
const bool = (x: unknown, d: boolean) => (typeof x === 'boolean' ? x : d)
const int = (x: unknown, min: number, max: number, d: number) => {
  const v = Math.round(Number(x))
  return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d
}
const str = (x: unknown, max: number) => (typeof x === 'string' ? x.slice(0, max) : '')

export function sanitize(raw: unknown): Settings {
  const r = obj(raw)
  const l = obj(r.limits)
  const c = obj(r.content)
  const same = obj(l.same)
  const days: Record<number, DayCfg> = {}
  for (let d = 0; d <= 6; d++) {
    const dd = obj(obj(l.days)[d])
    const def = DEFAULT_DAYS[d]
    days[d] = {
      enabled: bool(dd.enabled, def.enabled),
      uses: int(dd.uses, 0, 20, def.uses),
      maxMinutes: int(dd.maxMinutes, 1, 240, def.maxMinutes)
    }
  }
  const cats = obj(c.categories)
  const channels = Array.isArray(c.channels) ? c.channels : []
  const instagram = Array.isArray(c.instagram) ? c.instagram : []
  return {
    limits: {
      enabled: bool(l.enabled, false),
      mode: l.mode === 'perDay' ? 'perDay' : 'same',
      same: { uses: int(same.uses, 0, 20, 3), maxMinutes: int(same.maxMinutes, 1, 240, 30) },
      days,
      pauseMinutes: int(l.pauseMinutes, 0, 1440, 30),
      filterByDuration: bool(l.filterByDuration, true)
    },
    content: {
      hideShorts: bool(c.hideShorts, true),
      categories: {
        enabled: bool(cats.enabled, false),
        mode: cats.mode === 'allow' ? 'allow' : 'block',
        list: (Array.isArray(cats.list) ? cats.list : [])
          .map(Number)
          .filter(n => CATEGORY_IDS.has(n))
          .slice(0, 20)
      },
      channels: channels
        .map(obj)
        .filter(ch => typeof ch.id === 'string' && CHANNEL_ID_RE.test(ch.id))
        .map(ch => ({
          id: ch.id as string,
          title: str(ch.title, 120),
          handle: str(ch.handle, 120),
          thumb: typeof ch.thumb === 'string' && ch.thumb.startsWith('https://yt3.ggpht.com/') ? ch.thumb : ''
        }))
        .slice(0, 200),
      instagram: instagram
        .filter((u): u is string => typeof u === 'string')
        .map(u => u.trim().toLowerCase().replace(/^@/, ''))
        .filter(u => IG_USER_RE.test(u))
        .slice(0, 200)
    }
  }
}

export const dateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function normalizeUsage(u: unknown, now: number): Usage {
  const fresh: Usage = { date: dateKey(new Date(now)), started: 0, pending: false, active: null, lastEnd: 0 }
  const r = obj(u)
  if (r.date !== fresh.date) return fresh
  const num = (x: unknown) => (Number.isFinite(Number(x)) ? Number(x) : 0)
  const a = obj(r.active)
  return {
    date: fresh.date,
    started: Math.max(0, Math.floor(num(r.started))),
    pending: r.pending === true,
    active: num(a.end) > num(a.start) ? { start: num(a.start), end: num(a.end) } : null,
    lastEnd: num(r.lastEnd)
  }
}

// ---------- Status ----------

export function dayConfig(s: Settings, now: number) {
  const l = s.limits
  if (!l.enabled) return null
  if (l.mode === 'same') return { uses: l.same.uses, maxMinutes: l.same.maxMinutes }
  const d = l.days[new Date(now).getDay()]
  return d && d.enabled ? { uses: d.uses, maxMinutes: d.maxMinutes } : null
}

export type Status =
  | { limited: false }
  | {
      limited: true
      uses: number
      maxMinutes: number
      started: number
      usesLeft: number
      active: boolean
      reason?: 'ask' | 'pickDuration' | 'pause' | 'dayDone'
      start?: number
      end?: number
      remaining?: number
      pauseRemaining?: number
      justEnded?: boolean
    }

export function status(s: Settings, uRaw: unknown, now: number): Status {
  const day = dayConfig(s, now)
  if (!day) return { limited: false }
  const u = normalizeUsage(uRaw, now)
  const base = { limited: true as const, uses: day.uses, maxMinutes: day.maxMinutes, started: u.started, usesLeft: Math.max(0, day.uses - u.started) }
  if (u.pending) return { ...base, active: false, reason: 'pickDuration' }
  if (u.active && now < u.active.end) {
    return { ...base, active: true, start: u.active.start, end: u.active.end, remaining: (u.active.end - now) / 1000 }
  }
  const lastEnd = Math.max(u.lastEnd, u.active ? u.active.end : 0)
  if (base.usesLeft <= 0) return { ...base, active: false, reason: 'dayDone' }
  const pauseEnd = lastEnd + s.limits.pauseMinutes * 60000
  if (lastEnd && now < pauseEnd) return { ...base, active: false, reason: 'pause', pauseRemaining: (pauseEnd - now) / 1000 }
  return { ...base, active: false, reason: 'ask', justEnded: !!lastEnd && now - lastEnd < 10 * 60000 }
}

// Inhalte: frei, solange keine Limits gelten – sonst nur in den ersten 5 Minuten einer Nutzung
export function contentEditable(s: Settings, u: unknown, now: number): { ok: boolean; until?: number } {
  const st = status(s, u, now)
  if (!st.limited) return { ok: true }
  if (st.active && st.start !== undefined && now - st.start < EDIT_WINDOW_MS) return { ok: true, until: st.start + EDIT_WINDOW_MS }
  return { ok: false }
}

// Limits: frei, solange sie aus sind – sonst 1× pro Tag
export function limitsEditable(s: Settings, meta: Meta, now: number): { ok: boolean; free?: boolean } {
  if (!s.limits.enabled) return { ok: true, free: true }
  if (meta.limitsChangedDate === dateKey(new Date(now))) return { ok: false }
  return { ok: true }
}

// ---------- Aktionen (geben neuen Zustand zurück oder null, wenn nicht erlaubt) ----------

export function startUse(s: Settings, uRaw: unknown, now: number): Usage | null {
  const st = status(s, uRaw, now)
  if (!st.limited || st.reason !== 'ask') return null
  const u = normalizeUsage(uRaw, now)
  return { ...u, started: u.started + 1, pending: true, active: null }
}

export function pickDuration(s: Settings, uRaw: unknown, minutes: number, now: number): Usage | null {
  const st = status(s, uRaw, now)
  const m = Math.round(minutes)
  if (!st.limited || st.reason !== 'pickDuration' || !Number.isFinite(m) || m < 1 || m > st.maxMinutes) return null
  const u = normalizeUsage(uRaw, now)
  return { ...u, pending: false, active: { start: now, end: now + m * 60000 } }
}

export function endUse(uRaw: unknown, now: number): Usage {
  const u = normalizeUsage(uRaw, now)
  if (u.active && now < u.active.end) return { ...u, active: { ...u.active, end: now }, lastEnd: now }
  return u
}

export function saveLimits(s: Settings, meta: Meta, next: Settings['limits'], now: number): { settings: Settings; meta: Meta } | null {
  const ed = limitsEditable(s, meta, now)
  if (!ed.ok) return null
  const settings = sanitize({ ...s, limits: next })
  return { settings, meta: ed.free ? meta : { limitsChangedDate: dateKey(new Date(now)) } }
}

export function saveContent(s: Settings, u: unknown, next: Settings['content'], now: number): Settings | null {
  if (!contentEditable(s, u, now).ok) return null
  return sanitize({ ...s, content: next })
}

export function formatTime(sec: number) {
  sec = Math.max(0, Math.round(sec))
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = String(sec % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

export function formatDuration(sec: number) {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`
}
