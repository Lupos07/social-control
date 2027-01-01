// Ein kleiner Empfehlungs-Algorithmus, der nur auf diesem Gerät lernt.
//
// Er merkt sich, welche Kanäle, Kategorien und Themen-Wörter du dir länger ansiehst,
// und sortiert passende Videos weiter nach oben. Damit er nicht in einer Blase stecken bleibt:
//  - ein Zufallsanteil, der sich bei jedem Laden ändert (andere Videos oben),
//  - ein Bonus für neue Videos,
//  - Abwechslung zwischen Kanälen,
//  - ein langsames Vergessen alter Vorlieben (ca. 3 % pro Tag).
import { CHANNEL_ID_RE, VIDEO_ID_RE } from './rules.ts'
import type { Video } from './youtube.ts'

export type Profile = {
  channels: Record<string, number>
  cats: Record<string, number>
  words: Record<string, number>
  seen: Record<string, number> // Video-ID -> Zeitpunkt
  decayAt: number
}

const DAY = 86400000
const DECAY_PER_DAY = 0.97
const MAX_WORDS = 400
const MAX_SEEN = 3000

export const emptyProfile = (now = Date.now()): Profile => ({ channels: {}, cats: {}, words: {}, seen: {}, decayAt: now })

// Häufige Wörter, die nichts über das Thema verraten (Deutsch + Englisch)
const STOP = new Set(
  ('der die das und oder aber ein eine einer eines einem einen ist sind war wird werden wurde nicht mit von für auf aus bei nach über unter vor zum zur den dem des wie was warum wer wann wo man mehr sehr noch nur auch schon doch dann wenn weil dass dies diese dieser dieses alles alle ganz ohne gegen durch zwischen kann können muss müssen hat haben ich du er sie wir ihr mein dein sein unser euer folge teil doku dokumentation reportage video neue neuer neues '+
   'the and or but a an of to in on for with from by at as is are was were be been this that these those how what why who when where which you your our their it its not no all more most into about over after before new part full video episode official explained vs')
    .split(/\s+/)
)

export function keywords(title: string): string[] {
  const words = title
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/[\s-]+/)
    .filter(w => w.length >= 4 && w.length <= 30 && !STOP.has(w) && !/^\d+$/.test(w))
  return [...new Set(words)].slice(0, 12)
}

const clampMap = (m: unknown, keyOk: (k: string) => boolean, max: number): Record<string, number> => {
  const out: Record<string, number> = {}
  if (!m || typeof m !== 'object' || Array.isArray(m)) return out
  const entries = Object.entries(m as Record<string, unknown>)
    .filter(([k, v]) => keyOk(k) && typeof v === 'number' && Number.isFinite(v))
    .map(([k, v]) => [k, Math.max(-50, Math.min(50, v as number))] as [string, number])
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .slice(0, max)
  for (const [k, v] of entries) out[k] = v
  return out
}

export function sanitizeProfile(raw: unknown, now = Date.now()): Profile {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  return {
    channels: clampMap(r.channels, k => CHANNEL_ID_RE.test(k), 500),
    cats: clampMap(r.cats, k => /^\d{1,3}$/.test(k), 50),
    words: clampMap(r.words, k => k.length >= 4 && k.length <= 30, MAX_WORDS),
    seen: Object.fromEntries(Object.entries(r.seen && typeof r.seen === 'object' ? (r.seen as Record<string, unknown>) : {})
      .filter(([k, v]) => VIDEO_ID_RE.test(k) && typeof v === 'number' && v > 0)
      .sort((a, b) => (b[1] as number) - (a[1] as number))
      .slice(0, MAX_SEEN)) as Record<string, number>,
    decayAt: Number.isFinite(Number(r.decayAt)) && Number(r.decayAt) > 0 ? Number(r.decayAt) : now
  }
}

// Alte Vorlieben langsam vergessen
export function decay(p: Profile, now = Date.now()): Profile {
  const days = Math.floor((now - p.decayAt) / DAY)
  if (days < 1) return p
  const f = Math.pow(DECAY_PER_DAY, days)
  const scale = (m: Record<string, number>) => {
    const out: Record<string, number> = {}
    for (const [k, v] of Object.entries(m)) {
      const nv = v * f
      if (Math.abs(nv) >= 0.01) out[k] = nv
    }
    return out
  }
  return { ...p, channels: scale(p.channels), cats: scale(p.cats), words: scale(p.words), decayAt: p.decayAt + days * DAY }
}

// Nur eigene Einträge lesen: Ein Titelwort wie „constructor“ träfe sonst auf eine eingebaute Objekt-Funktion
const get = (m: Record<string, number>, k: string) => (Object.hasOwn(m, k) ? m[k] : 0)

function add(m: Record<string, number>, k: string, v: number) {
  m[k] = Math.max(-50, Math.min(50, get(m, k) + v))
}

// Du hast ein Video geöffnet und `seconds` lang angesehen.
// Kurz reingeklickt zählt wenig, ab ca. 2 Minuten zählt es voll.
export function recordWatch(p: Profile, v: Video, seconds: number, now = Date.now()): Profile {
  const n: Profile = JSON.parse(JSON.stringify(p))
  const strength = Math.min(1, Math.max(0.1, seconds / 120))
  add(n.channels, v.channelId, 1 * strength)
  add(n.cats, String(v.categoryId), 0.5 * strength)
  for (const w of keywords(v.title)) add(n.words, w, 0.4 * strength)
  n.seen[v.id] = now
  return sanitizeProfile(n, now)
}

// „Nicht interessiert“
export function recordDislike(p: Profile, v: Video, now = Date.now()): Profile {
  const n: Profile = JSON.parse(JSON.stringify(p))
  add(n.channels, v.channelId, -0.6)
  add(n.cats, String(v.categoryId), -0.3)
  for (const w of keywords(v.title)) add(n.words, w, -0.5)
  n.seen[v.id] = now // nicht mehr oben zeigen
  return sanitizeProfile(n, now)
}

// Kleiner Zufallsgenerator mit Startwert, damit eine Sortierung stabil bleibt, bis neu geladen wird
function rng(seed: number) {
  let s = seed >>> 0 || 1
  return () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return ((s >>> 0) % 100000) / 100000
  }
}

const soft = (x: number) => Math.sign(x) * Math.log1p(Math.abs(x)) // große Werte abflachen

export function score(p: Profile, v: Video, now: number, rand: number): number {
  const ch = soft(get(p.channels, v.channelId))
  const cat = soft(get(p.cats, String(v.categoryId)))
  let kw = 0
  for (const w of keywords(v.title)) kw += get(p.words, w)
  const topic = soft(kw)
  const ageDays = Math.max(0, (now - v.publishedAt) / DAY)
  const fresh = Math.exp(-ageDays / 10) // neue Videos bekommen einen Schub
  const seen = p.seen[v.id] ? -2.5 : 0 // schon Gesehenes rutscht nach unten
  const explore = rand * 1.6 // Zufall: hält den Feed abwechslungsreich
  return 1.0 * ch + 0.6 * cat + 0.8 * topic + 1.2 * fresh + seen + explore
}

// Sortiert „Für dich“. Gleicher seed = gleiche Reihenfolge; neuer seed = neue Mischung.
export function rank(p: Profile, videos: Video[], seed: number, now = Date.now()): Video[] {
  const r = rng(seed)
  const scored = videos.map(v => ({ v, s: score(p, v, now, r()) })).sort((a, b) => b.s - a.s)
  // Abwechslung: Derselbe Kanal wird mit jedem weiteren Platz oben etwas abgewertet
  const out: Video[] = []
  const perChannel: Record<string, number> = {}
  const pool = [...scored]
  while (pool.length) {
    let best = 0
    let bestS = -Infinity
    for (let i = 0; i < Math.min(pool.length, 25); i++) {
      const s = pool[i].s - 0.9 * (perChannel[pool[i].v.channelId] ?? 0)
      if (s > bestS) {
        bestS = s
        best = i
      }
    }
    const [pick] = pool.splice(best, 1)
    perChannel[pick.v.channelId] = (perChannel[pick.v.channelId] ?? 0) + 1
    out.push(pick.v)
  }
  return out
}
