import type { Video } from '../src/youtube.ts'

export const CH = 'UC' + 'a'.repeat(22)
export const CH2 = 'UC' + 'b'.repeat(22)
export const DAY = 86400000
export const NOW = Date.now()

export const video = (id: string, over: Partial<Video> = {}): Video => ({
  id: id.padEnd(11, 'x'), title: 'Titel ' + id, channelId: CH, channelTitle: 'Kanal', publishedAt: NOW - 5 * DAY,
  duration: 600, categoryId: 27, thumb: '', fromAllUploads: false, fetchedAt: NOW, ...over
})

// Nachgebaute YouTube-Schnittstelle
export type Handler = (path: string, params: URLSearchParams) => unknown
export class Status { code: number; reason: string; constructor(code: number, reason: string) { this.code = code; this.reason = reason } }
export function mockApi(h: Handler): { calls: string[] } {
  const calls: string[] = []
  ;(globalThis as any).fetch = async (raw: string) => {
    calls.push(raw)
    await new Promise(r => setTimeout(r, 1))
    const u = new URL(raw)
    const r = h(u.pathname.split('/').pop()!, u.searchParams)
    if (r instanceof Status) return { ok: false, status: r.code, json: async () => ({ error: { errors: [{ reason: r.reason }] } }) }
    return { ok: true, status: 200, json: async () => r }
  }
  return { calls }
}
export const apiVideo = (id: string, over: { channelId?: string; title?: string; live?: string; dur?: string } = {}) => ({
  id, snippet: { channelId: over.channelId ?? CH, title: over.title ?? 'Neu ' + id, channelTitle: 'Kanal neu', publishedAt: '2026-12-01T00:00:00Z', categoryId: '27', liveBroadcastContent: over.live ?? 'none', thumbnails: { medium: { url: 'https://i.ytimg.com/vi/x.jpg' } } },
  contentDetails: { duration: over.dur ?? 'PT10M' }
})
export function mockStorage() {
  const m = new Map<string, string>()
  const s: any = new Proxy({}, {
    get: (_t, k: string) => ({ getItem: (x: string) => m.get(x) ?? null, setItem: (x: string, v: string) => { m.set(x, String(v)) }, removeItem: (x: string) => { m.delete(x) } } as any)[k],
    ownKeys: () => [...m.keys()],
    getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true })
  })
  Object.defineProperty(globalThis, 'localStorage', { value: s, configurable: true, writable: true })
  return m
}
