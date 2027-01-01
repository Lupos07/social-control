// Suche: zuerst lokal über alle bekannten Videos, optional online in den eigenen Kanälen.
import { categoryName } from './rules.ts'
import type { Video } from './youtube.ts'

// Kleinschreibung, ohne Akzente/Umlaut-Punkte, nur Buchstaben/Ziffern
export const normalize = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

export function terms(query: string): string[] {
  return [...new Set(normalize(query).split(' ').filter(t => t.length >= 2))].slice(0, 8)
}

// Alle Suchbegriffe müssen vorkommen (in Titel, Kanal oder Kategorie). Treffer im Titel zählen mehr.
export function searchLocal(videos: Video[], query: string, limit = 120): Video[] {
  const ts = terms(query)
  if (!ts.length) return []
  const seen = new Set<string>()
  const scored: { v: Video; s: number }[] = []
  for (const v of videos) {
    if (seen.has(v.id)) continue
    seen.add(v.id)
    const title = ' ' + normalize(v.title) + ' '
    const channel = ' ' + normalize(v.channelTitle) + ' '
    const cat = ' ' + normalize(categoryName(v.categoryId)) + ' '
    let s = 0
    let all = true
    for (const t of ts) {
      const inTitle = title.includes(t)
      const inOther = channel.includes(t) || cat.includes(t)
      if (!inTitle && !inOther) {
        all = false
        break
      }
      if (inTitle) s += title.includes(' ' + t + ' ') ? 3 : title.includes(' ' + t) ? 2 : 1
      if (channel.includes(t)) s += 1.5
      if (cat.includes(t)) s += 0.5
    }
    if (!all) continue
    if (title.includes(' ' + ts.join(' ') + ' ')) s += 3 // ganze Phrase im Titel
    s += Math.max(0, 1 - (Date.now() - v.publishedAt) / (365 * 86400000)) // neuere leicht bevorzugt
    scored.push({ v, s })
  }
  return scored.sort((a, b) => b.s - a.s).slice(0, limit).map(x => x.v)
}
