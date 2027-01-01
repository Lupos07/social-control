import { useState } from 'react'
import { applyFilter } from '../filter'
import { isFinished } from '../library'
import type { Lib } from '../App'
import VideoCard from './VideoCard'

export default function Library({ lib }: { lib: Lib }) {
  const [openId, setOpenId] = useState<string | null>(null)
  const [newName, setNewName] = useState('')
  const open = lib.playlists.find(p => p.id === openId)
  if (open) return <PlaylistPage id={open.id} lib={lib} onBack={() => setOpenId(null)} />

  const history = Object.values(lib.progress).sort((a, b) => b.at - a.at)
  const cont = applyFilter(history.filter(p => !isFinished(p)).map(p => p.v), lib.filter)
  const recent = applyFilter(history.map(p => p.v), lib.filter)

  return (
    <div>
      <h2>Bibliothek</h2>
      {recent.stale > 0 && <p className="muted small">{recent.stale} {recent.stale === 1 ? 'Eintrag erscheint' : 'Einträge erscheinen'} wieder, sobald die Titel neu von YouTube geladen sind.</p>}

      <h3>Weiterschauen</h3>
      {cont.shown.length ? (
        <div className="grid">
          {cont.shown.slice(0, 12).map(v => <VideoCard key={v.id} v={v} progress={lib.progress[v.id]} onOpen={lib.play} onAdd={lib.addTo} />)}
        </div>
      ) : (
        <p className="muted small">Angefangene Videos erscheinen hier.</p>
      )}
      {cont.tooLong > 0 && <p className="muted small">{cont.tooLong} angefangene{cont.tooLong === 1 ? 's Video passt' : ' Videos passen'} nicht mehr in deine Restzeit.</p>}

      <h3>Playlists</h3>
      <div className="plgrid">
        {lib.playlists.map(p => (
          <button key={p.id} className="plcard" onClick={() => setOpenId(p.id)}>
            <div className="thumb">{p.items[0]?.thumb && <img src={p.items[0].thumb} alt="" referrerPolicy="no-referrer" />}<span className="dur">{p.items.length} {p.items.length === 1 ? "Video" : "Videos"}</span></div>
            <b>{p.name}</b>
          </button>
        ))}
      </div>
      <div className="row gap">
        <input placeholder="Neue Playlist" maxLength={60} value={newName} onChange={e => setNewName(e.target.value)} />
        <button className="btn" disabled={!newName.trim()} onClick={() => { lib.createPlaylist(newName); setNewName('') }}>Erstellen</button>
      </div>

      <h3>Verlauf</h3>
      {recent.shown.length ? (
        <div className="grid">
          {recent.shown.slice(0, 40).map(v => <VideoCard key={v.id} v={v} progress={lib.progress[v.id]} onOpen={lib.play} onAdd={lib.addTo} />)}
        </div>
      ) : (
        <p className="muted small">Noch nichts angesehen.</p>
      )}
      {history.length > 0 && (
        <button className="btn ghost" onClick={() => { if (confirm('Verlauf und Fortschritt löschen?')) lib.clearHistory() }}>Verlauf löschen</button>
      )}
    </div>
  )
}

function PlaylistPage({ id, lib, onBack }: { id: string; lib: Lib; onBack: () => void }) {
  const p = lib.playlists.find(x => x.id === id)!
  const [name, setName] = useState(p.name)
  const { shown, tooLong, stale } = applyFilter(p.items, lib.filter)
  const hidden = p.items.length - shown.length - tooLong - stale
  return (
    <div>
      <button className="btn small" onClick={onBack}>← Bibliothek</button>
      <div className="row gap wrap plhead">
        <input value={name} maxLength={60} onChange={e => setName(e.target.value)} onBlur={() => lib.renamePlaylist(id, name)} aria-label="Name der Playlist" />
        <button className="btn ghost" onClick={() => { if (confirm(`Playlist „${p.name}“ löschen?`)) { lib.deletePlaylist(id); onBack() } }}>Löschen</button>
      </div>
      <p className="muted small">
        {p.items.length} {p.items.length === 1 ? "Video" : "Videos"}
        {tooLong > 0 && ` · ${tooLong} passen nicht mehr in deine Restzeit`}
        {stale > 0 && ` · ${stale} werden neu geladen`}
        {hidden > 0 && ` · ${hidden} durch deine Filter ausgeblendet`}
      </p>
      <div className="grid">
        {shown.map(v => <VideoCard key={v.id} v={v} progress={lib.progress[v.id]} onOpen={lib.play} onAdd={lib.addTo} onRemove={x => lib.toggle(id, x)} />)}
      </div>
      {!p.items.length && <p className="muted">Füge Videos über ＋ hinzu.</p>}
    </div>
  )
}
