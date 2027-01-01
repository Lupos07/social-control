import * as R from '../rules'
import type { Video } from '../youtube'
import { fraction, isFinished, type Progress } from '../library'

type Props = {
  v: Video
  progress?: Progress
  onOpen: (v: Video) => void
  onAdd: (v: Video) => void
  onDislike?: (v: Video) => void
  onRemove?: (v: Video) => void
  showChannel?: boolean
}

export default function VideoCard({ v, progress, onOpen, onAdd, onDislike, onRemove, showChannel = true }: Props) {
  const f = fraction(progress)
  const done = isFinished(progress)
  return (
    <article className="vcard">
      <button className="vopen" onClick={() => onOpen(v)}>
        <div className="thumb">
          {v.thumb && <img src={v.thumb} alt="" loading="lazy" referrerPolicy="no-referrer" />}
          <span className="dur">{R.formatDuration(v.duration)}</span>
          {done && <span className="seen">Angesehen</span>}
          {f > 0.01 && (
            <span className="bar" aria-label={`${Math.round(f * 100)} % angesehen`}>
              <span style={{ width: `${Math.round(f * 100)}%` }} />
            </span>
          )}
        </div>
        <b className="vtitle">{v.title}</b>
        {showChannel && <span className="muted small">{v.channelTitle}</span>}
        <span className="muted small">{R.categoryName(v.categoryId)} · {relTime(v.publishedAt)}</span>
      </button>
      <div className="vtools">
        <button title="Zu Playlist hinzufügen" aria-label="Zu Playlist hinzufügen" onClick={() => onAdd(v)}>＋</button>
        {onDislike && <button title="Nicht interessiert" aria-label="Nicht interessiert" onClick={() => onDislike(v)}>✕</button>}
        {onRemove && <button title="Aus Playlist entfernen" aria-label="Aus Playlist entfernen" onClick={() => onRemove(v)}>🗑</button>}
      </div>
    </article>
  )
}

export function relTime(t: number) {
  const d = Math.floor((Date.now() - t) / 86400000)
  if (d <= 0) return 'heute'
  if (d === 1) return 'gestern'
  if (d < 7) return `vor ${d} Tagen`
  if (d < 30) return `vor ${Math.floor(d / 7)} Wo.`
  if (d < 365) return `vor ${Math.floor(d / 30)} Mon.`
  return `vor ${Math.floor(d / 365)} J.`
}
