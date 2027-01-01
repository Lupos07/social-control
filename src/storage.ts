// Lokaler Speicher dieses Browsers – Social Control hat keinen eigenen Server.
import { sanitize, type Meta, type Settings } from './rules.ts'

const KEYS = { settings: 'sc.settings', usage: 'sc.usage', meta: 'sc.meta', apiKey: 'sc.apiKey', cache: 'sc.cache', profile: 'sc.profile', sort: 'sc.sort', progress: 'sc.progress', playlists: 'sc.playlists', consent: 'sc.consent' } as const

function read(key: string): unknown {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* Speicher voll oder gesperrt – ignorieren */
  }
}

export const loadSettings = (): Settings => sanitize(read(KEYS.settings))
export const storeSettings = (s: Settings) => write(KEYS.settings, s)

export const loadUsage = (): unknown => read(KEYS.usage)
export const storeUsage = (u: unknown) => write(KEYS.usage, u)

export function loadMeta(): Meta {
  const m = read(KEYS.meta) as Record<string, unknown> | null
  return { limitsChangedDate: typeof m?.limitsChangedDate === 'string' ? m.limitsChangedDate : '' }
}
export const storeMeta = (m: Meta) => write(KEYS.meta, m)

// Ein Google-API-Schlüssel besteht aus Buchstaben, Ziffern, - und _
export const API_KEY_RE = /^[A-Za-z0-9_-]{30,60}$/
export function loadApiKey(): string {
  const k = read(KEYS.apiKey)
  return typeof k === 'string' && API_KEY_RE.test(k) ? k : ''
}
export const storeApiKey = (k: string) => write(KEYS.apiKey, k)

export const loadCache = (): unknown => read(KEYS.cache)
export const storeCache = (c: unknown) => write(KEYS.cache, c)

export const loadProfile = (): unknown => read(KEYS.profile)
export const storeProfile = (p: unknown) => write(KEYS.profile, p)

export type SortMode = 'foryou' | 'new'
export const loadSort = (): SortMode => (read(KEYS.sort) === 'new' ? 'new' : 'foryou')
export const storeSort = (m: SortMode) => write(KEYS.sort, m)
export const resetProfile = () => {
  try {
    localStorage.removeItem(KEYS.profile)
  } catch {
    /* egal */
  }
}

export const loadProgressRaw = (): unknown => read(KEYS.progress)
export const storeProgress = (p: unknown) => write(KEYS.progress, p)
export const loadPlaylistsRaw = (): unknown => read(KEYS.playlists)
export const storePlaylists = (p: unknown) => write(KEYS.playlists, p)
export const clearHistory = () => {
  try {
    localStorage.removeItem(KEYS.progress)
  } catch {
    /* egal */
  }
}

// ---------- Zustimmung ----------
// Ändert sich die Datenschutzerklärung wesentlich, hier die Version erhöhen: Dann wird neu gefragt.
export const CONSENT_VERSION = '2027-01'
export const CONSENT_KEY = KEYS.consent
export function hasConsent(): boolean {
  const c = read(KEYS.consent) as Record<string, unknown> | null
  return c?.version === CONSENT_VERSION
}
export const giveConsent = (now = Date.now()) => write(KEYS.consent, { version: CONSENT_VERSION, at: now })
export const revokeConsent = () => {
  try {
    localStorage.removeItem(KEYS.consent)
  } catch {
    /* egal */
  }
}

// ---------- Alles löschen ----------
// Entfernt alles, was Social Control gespeichert hat. Andere Projekte unter derselben Adresse bleiben unberührt.
export function wipeAll() {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith('sc.')) localStorage.removeItem(k)
  } catch {
    /* egal */
  }
}
