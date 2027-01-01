// Regeln, Nutzungen und Sperren für Social Control (YouTube).
// Alles hier ist reine Logik ohne Oberfläche, damit sie sich gut testen lässt.

export type DayCfg = { enabled: boolean; budget: number } // Tagesbudget in Minuten

export type Channel = { id: string; title: string; handle: string; thumb: string; fetchedAt: number }

export type Settings = {
  limits: {
    enabled: boolean
    mode: 'same' | 'perDay'
    same: { budget: number }
    days: Record<number, DayCfg> // 0 = Sonntag
    pauseMinutes: number
    filterByDuration: boolean
  }
  content: {
    hideShorts: boolean
    categories: { enabled: boolean; mode: 'block' | 'allow'; list: number[] }
    channels: Channel[]
  }
}

export type Session = { start: number; end: number }
export type Usage = { date: string; sessions: Session[] }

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

const DEFAULT_DAYS: Record<number, DayCfg> = {
  0: { enabled: true, budget: 180 },
  1: { enabled: true, budget: 120 },
  2: { enabled: true, budget: 120 },
  3: { enabled: true, budget: 120 },
  4: { enabled: true, budget: 120 },
  5: { enabled: true, budget: 150 },
  6: { enabled: true, budget: 180 }
}

export const DEFAULTS: Settings = {
  limits: {
    enabled: false,
    mode: 'same',
    same: { budget: 180 },
    days: DEFAULT_DAYS,
    pauseMinutes: 15,
    filterByDuration: true
  },
  content: {
    hideShorts: true,
    categories: { enabled: false, mode: 'block', list: [] },
    channels: []
  }
}

export const MAX_SESSION_MIN = 240

// ---------- Alter der von YouTube geladenen Daten ----------
// Die YouTube-Richtlinien erlauben das Speichern höchstens 30 Tage, danach: neu laden oder löschen.
// Wir laden schon nach 25 Tagen neu, damit ein paar Tage ohne Internet nicht stören.

export const DAY_MS = 86400000
export const REFRESH_AFTER_MS = 25 * DAY_MS
export const API_MAX_AGE_MS = 30 * DAY_MS

// Zeitpunkt des letzten Abrufs. Fehlt er (ältere Version, Import), gilt der Eintrag als fällig.
export function stampOf(x: unknown, now: number): number {
  const n = Number(x)
  return Number.isFinite(n) && n > 0 ? Math.min(n, now) : now - REFRESH_AFTER_MS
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

// Tagesbudget lesen – ältere Versionen speicherten „Nutzungen × Minuten“, das rechnen wir um
function budgetOf(x: AnyObj, d: number) {
  if (x.budget !== undefined) return int(x.budget, 5, 1440, d)
  const uses = Number(x.uses)
  const max = Number(x.maxMinutes)
  if (Number.isFinite(uses) && Number.isFinite(max)) return int(uses * max, 5, 1440, d)
  return d
}

export function sanitize(raw: unknown, now = Date.now()): Settings {
  const r = obj(raw)
  const l = obj(r.limits)
  const c = obj(r.content)
  const days: Record<number, DayCfg> = {}
  for (let d = 0; d <= 6; d++) {
    const dd = obj(obj(l.days)[d])
    const def = DEFAULT_DAYS[d]
    days[d] = { enabled: bool(dd.enabled, def.enabled), budget: budgetOf(dd, def.budget) }
  }
  const cats = obj(c.categories)
  const channels = Array.isArray(c.channels) ? c.channels : []
  return {
    limits: {
      enabled: bool(l.enabled, false),
      mode: l.mode === 'perDay' ? 'perDay' : 'same',
      same: { budget: budgetOf(obj(l.same), 180) },
      days,
      pauseMinutes: int(l.pauseMinutes, 0, 1440, 15),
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
          thumb: typeof ch.thumb === 'string' && ch.thumb.startsWith('https://yt3.ggpht.com/') ? ch.thumb : '',
          fetchedAt: stampOf(ch.fetchedAt, now)
        }))
        .slice(0, 300)
    }
  }
}

export const dateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function normalizeUsage(u: unknown, now: number): Usage {
  const fresh: Usage = { date: dateKey(new Date(now)), sessions: [] }
  const r = obj(u)
  if (r.date !== fresh.date) return fresh
  const num = (x: unknown) => (Number.isFinite(Number(x)) ? Number(x) : 0)
  const raw = Array.isArray(r.sessions) ? r.sessions : r.active ? [r.active] : [] // ältere Versionen: nur „active“
  const sessions = raw
    .map(obj)
    .map(x => ({ start: num(x.start), end: num(x.end) }))
    .filter(x => x.start > 0 && x.end > x.start && x.end - x.start <= MAX_SESSION_MIN * 60000 + 1000)
    .slice(-100)
  return { date: fresh.date, sessions }
}

// ---------- Status ----------

export function dayConfig(s: Settings, now: number) {
  const l = s.limits
  if (!l.enabled) return null
  if (l.mode === 'same') return { budget: l.same.budget }
  const d = l.days[new Date(now).getDay()]
  return d && d.enabled ? { budget: d.budget } : null
}

export type Status =
  | { limited: false }
  | {
      limited: true
      budget: number // Minuten heute
      leftSec: number // noch übrig heute (laufende Sitzung schon abgezogen, soweit verbraucht)
      active: boolean
      reason?: 'pick' | 'pause' | 'dayDone'
      maxPick?: number // längste wählbare Sitzung in Minuten
      start?: number
      end?: number
      remaining?: number // Restzeit der laufenden Sitzung in Sekunden
      pauseRemaining?: number
      justEnded?: boolean
    }

const usedMs = (u: Usage, now: number) => u.sessions.reduce((a, x) => a + Math.max(0, Math.min(x.end, now) - x.start), 0)

export function status(s: Settings, uRaw: unknown, now: number): Status {
  const day = dayConfig(s, now)
  if (!day) return { limited: false }
  const u = normalizeUsage(uRaw, now)
  const leftSec = Math.max(0, day.budget * 60 - usedMs(u, now) / 1000)
  const base = { limited: true as const, budget: day.budget, leftSec }
  const act = u.sessions.find(x => x.start <= now && now < x.end)
  if (act) return { ...base, active: true, start: act.start, end: act.end, remaining: (act.end - now) / 1000 }
  const maxPick = Math.min(MAX_SESSION_MIN, Math.floor(leftSec / 60))
  if (maxPick < 1) return { ...base, active: false, reason: 'dayDone' }
  const lastEnd = u.sessions.reduce((a, x) => (x.end <= now ? Math.max(a, x.end) : a), 0)
  const pauseEnd = lastEnd + s.limits.pauseMinutes * 60000
  if (lastEnd && now < pauseEnd) return { ...base, active: false, reason: 'pause', pauseRemaining: (pauseEnd - now) / 1000 }
  return { ...base, active: false, reason: 'pick', maxPick, justEnded: !!lastEnd && now - lastEnd < 10 * 60000 }
}

// Inhalte: frei, solange keine Limits gelten – sonst nur in den ersten 5 Minuten einer Sitzung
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

// Sitzung mit gewählter Dauer starten – die Zeit läuft ab jetzt vom Tagesbudget
export function startSession(s: Settings, uRaw: unknown, minutes: number, now: number): Usage | null {
  const st = status(s, uRaw, now)
  const m = Math.round(minutes)
  if (!st.limited || st.reason !== 'pick' || !Number.isFinite(m) || m < 1 || m > (st.maxPick ?? 0)) return null
  const u = normalizeUsage(uRaw, now)
  return { ...u, sessions: [...u.sessions, { start: now, end: now + m * 60000 }] }
}

// Früher beenden: Die nicht genutzte Zeit bleibt im Tagesbudget
export function endSession(uRaw: unknown, now: number): Usage {
  const u = normalizeUsage(uRaw, now)
  return { ...u, sessions: u.sessions.map(x => (x.start <= now && now < x.end ? { ...x, end: now } : x)) }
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
