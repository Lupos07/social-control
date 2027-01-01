import { useState } from 'react'
import * as R from '../rules'

type Props = {
  st: R.Status
  actions: { start: (m: number) => void; leave: () => void }
  onSettings: () => void
}

// Vor jeder Sitzung: Dauer wählen (geht vom Tagesbudget ab) – oder verlassen
export default function Gate({ st, actions, onSettings }: Props) {
  const [custom, setCustom] = useState('')
  if (!st.limited) return null
  const leftMin = Math.floor(st.leftSec / 60)
  const budgetText = `Heute noch ${leftMin} von ${st.budget} Minuten übrig.`

  if (st.reason === 'dayDone' || st.reason === 'pause') {
    return (
      <div className="gate">
        <div className="card center">
          <img className="hero-icon" src={`${import.meta.env.BASE_URL}logo-96.png`} alt="" />
          <h2>{st.reason === 'dayDone' ? 'Für heute ist Schluss' : 'Pause'}</h2>
          <p className="muted">
            {st.reason === 'dayDone'
              ? `Dein Tagesbudget von ${st.budget} Minuten ist aufgebraucht. Morgen geht es weiter.`
              : `Die nächste Sitzung ist in ${R.formatTime(st.pauseRemaining ?? 0)} möglich. ${budgetText}`}
          </p>
          <div className="stack">
            <button className="btn primary" onClick={actions.leave}>Verlassen</button>
            <button className="btn ghost" onClick={onSettings}>Einstellungen</button>
          </div>
        </div>
      </div>
    )
  }

  const max = st.maxPick ?? 0
  const presets = [5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240].filter(m => m <= max)
  if (!presets.includes(max) && presets.length < 9) presets.push(max)
  const v = Math.round(Number(custom))
  return (
    <div className="gate">
      <div className="card center">
        <img className="hero-icon" src={`${import.meta.env.BASE_URL}logo-96.png`} alt="" />
        <h2>{st.justEnded ? 'Deine Zeit ist um' : 'Wie lange willst du bleiben?'}</h2>
        <p className="muted">
          {budgetText} Die gewählte Zeit geht von deinem Tagesbudget ab. Beendest du früher, bekommst du den Rest zurück.
        </p>
        <div className="grid3">
          {presets.map(m => (
            <button key={m} className="btn" onClick={() => actions.start(m)}>{m} min</button>
          ))}
        </div>
        <div className="row gap">
          <input type="number" inputMode="numeric" min={1} max={max} placeholder={`1–${max} min`} value={custom} onChange={e => setCustom(e.target.value)} />
          <button className="btn primary" disabled={!(v >= 1 && v <= max)} onClick={() => actions.start(v)}>Starten</button>
        </div>
        <div className="stack">
          <button className="btn" onClick={actions.leave}>Nicht jetzt, verlassen</button>
          <button className="btn ghost" onClick={onSettings}>Einstellungen</button>
        </div>
      </div>
    </div>
  )
}
