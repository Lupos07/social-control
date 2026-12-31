import { IG_USER_RE } from '../rules'
import type { AppState } from '../App'

// Instagram bietet keine Schnittstelle für Nachrichten oder Stories privater Konten.
// Darum führen wir per Direkt-Link genau dorthin – ohne Umweg über Feed oder Reels.
export default function Instagram({ state, onSettings }: { state: AppState; onSettings: () => void }) {
  const users = state.settings.content.instagram.filter(u => IG_USER_RE.test(u))
  return (
    <div>
      <h2>Instagram</h2>
      <a className="btn primary block" href="https://www.instagram.com/direct/inbox/" target="_blank" rel="noopener noreferrer">
        ✉︎ Nachrichten öffnen
      </a>

      <h3>Stories</h3>
      {users.length ? (
        <div className="list">
          {users.map(u => (
            <a key={u} className="btn block left" href={`https://www.instagram.com/stories/${encodeURIComponent(u)}/`} target="_blank" rel="noopener noreferrer">
              ◎ @{u}
            </a>
          ))}
        </div>
      ) : (
        <p className="muted">
          Noch keine Accounts. <button className="link" onClick={onSettings}>In den Einstellungen hinzufügen</button>
        </p>
      )}
      <p className="muted small">
        Instagram öffnet sich in Safari. Blende dort mit #blockit Feed, Reels und „Entdecken“ aus und sperre die
        Instagram-App per Bildschirmzeit.
      </p>
    </div>
  )
}
