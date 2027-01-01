// Eine Stelle für alle Regeln – gilt im Feed, in Kanälen, im Verlauf und in Playlists gleich.
import type { Settings } from './rules'
import type { Video } from './youtube'
import { leftToWatch, type Progress } from './library'

export type Verdict = 'ok' | 'channel' | 'shorts' | 'category' | 'tooLong'

export function makeFilter(settings: Settings, remainingSec: number, progress: Record<string, Progress>) {
  const c = settings.content
  const allowed = new Set(c.channels.map(ch => ch.id))
  const cats = c.categories.enabled && c.categories.list.length ? c.categories : null
  return (v: Video): Verdict => {
    if (!allowed.has(v.channelId)) return 'channel' // Creator wurde entfernt
    if (c.hideShorts && v.fromAllUploads && v.duration <= 180) return 'shorts'
    if (cats) {
      const inList = cats.list.includes(v.categoryId)
      if (cats.mode === 'block' ? inList : !inList) return 'category'
    }
    // Bei angefangenen Videos zählt nur der Rest
    if (leftToWatch(v, progress[v.id]) > remainingSec) return 'tooLong'
    return 'ok'
  }
}

// Videos aufteilen in „anzeigen“ und „ausgeblendet, weil zu lang“
export function applyFilter(videos: Video[], f: (v: Video) => Verdict) {
  const shown: Video[] = []
  let tooLong = 0
  for (const v of videos) {
    const r = f(v)
    if (r === 'ok') shown.push(v)
    else if (r === 'tooLong') tooLong++
  }
  return { shown, tooLong }
}
