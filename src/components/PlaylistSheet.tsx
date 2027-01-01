import { useState } from 'react'
import type { Video } from '../youtube'
import type { Playlist } from '../library'

type Props = {
  v: Video
  playlists: Playlist[]
  onToggle: (id: string) => void
  onCreate: (name: string) => void
  onClose: () => void
}

export default function PlaylistSheet({ v, playlists, onToggle, onCreate, onClose }: Props) {
  const [name, setName] = useState('')
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()} role="dialog" aria-label="Zu Playlist hinzufügen">
        <div className="row between">
          <h3>Speichern in …</h3>
          <button className="btn small" onClick={onClose}>Fertig</button>
        </div>
        <p className="muted small clamp1">{v.title}</p>
        <ul className="items">
          {playlists.map(p => {
            const has = p.items.some(x => x.id === v.id)
            return (
              <li key={p.id}>
                <label className="pl-row">
                  <input type="checkbox" checked={has} onChange={() => onToggle(p.id)} />
                  <span><b>{p.name}</b><small>{p.items.length} {p.items.length === 1 ? "Video" : "Videos"}</small></span>
                </label>
              </li>
            )
          })}
          {!playlists.length && <li className="muted small">Noch keine Playlists.</li>}
        </ul>
        <div className="row gap">
          <input placeholder="Neue Playlist" maxLength={60} value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && name.trim()) { onCreate(name); setName('') } }} />
          <button className="btn" disabled={!name.trim()} onClick={() => { onCreate(name); setName('') }}>Erstellen</button>
        </div>
      </div>
    </div>
  )
}
