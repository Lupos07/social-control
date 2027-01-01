import { useState } from 'react'
import * as S from '../storage'
import Legal, { A, GOOGLE_PRIVACY, YT_TERMS } from './Legal'

// Erster Start: Vor der Zustimmung wird nichts von YouTube geladen.
export default function Consent({ onAccept }: { onAccept: () => void }) {
  const [view, setView] = useState<'ask' | 'legal' | 'declined'>('ask')
  const [checked, setChecked] = useState(false)
  const [wiped, setWiped] = useState(false)
  const show = (v: typeof view) => {
    setView(v)
    window.scrollTo(0, 0)
  }

  if (view === 'legal') return <div className="shell"><main className="main"><Legal onBack={() => show('ask')} /></main></div>

  return (
    <div className="shell">
      <main className="main gate consent">
        <div className="card">
          <img className="hero-icon" src={`${import.meta.env.BASE_URL}logo-96.png`} alt="" />
          {view === 'declined' ? (
            <div className="center">
              <h2>Nicht zugestimmt</h2>
              <p className="muted">Solange du nicht zustimmst, lädt Social Control keine Videos und überträgt nichts an YouTube. Du kannst die Seite jetzt schließen.</p>
              <div className="stack">
                <button className="btn primary" onClick={() => show('ask')}>Zurück</button>
                <button className="btn ghost" disabled={wiped} onClick={() => { S.wipeAll(); setWiped(true) }}>{wiped ? 'Gespeicherte Daten gelöscht' : 'Früher gespeicherte Daten löschen'}</button>
              </div>
            </div>
          ) : (
            <>
              <h2 className="center">Willkommen bei Social Control</h2>
              <p className="muted">YouTube nur mit deinen Kanälen, ohne Shorts und mit festem Zeitbudget. Kurz vorab, was mit deinen Daten passiert:</p>
              <ul className="points">
                <li><strong>Gespeichert wird nur in diesem Browser.</strong> Es gibt keinen eigenen Server, kein Konto und kein Tracking.</li>
                <li><strong>Videos kommen direkt von Google.</strong> Dabei erhält Google deinen API-Schlüssel, die abgefragten Kanäle und Videos und deine IP-Adresse.</li>
                <li><strong>„Für dich“ bildet ein Nutzungsprofil</strong> aus dem, was du ansiehst. Es bleibt auf deinem Gerät und ist jederzeit löschbar.</li>
                <li><strong>Alle Beschränkungen stammen von dieser App,</strong> nicht von YouTube. Die App nutzt die YouTube API Services und ist nicht mit YouTube verbunden.</li>
              </ul>
              <button className="btn block" onClick={() => show('legal')}>Datenschutzerklärung lesen</button>
              <label className="agree">
                <input type="checkbox" checked={checked} onChange={e => setChecked(e.target.checked)} />
                <span>Ich habe die Datenschutzerklärung gelesen und stimme ihr zu. Ich stimme außerdem den <A href={YT_TERMS}>YouTube-Nutzungsbedingungen</A> zu und habe die <A href={GOOGLE_PRIVACY}>Datenschutzerklärung von Google</A> zur Kenntnis genommen.</span>
              </label>
              <div className="stack">
                <button className="btn primary" disabled={!checked} onClick={onAccept}>Zustimmen und starten</button>
                <button className="btn ghost" onClick={() => show('declined')}>Ablehnen</button>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
