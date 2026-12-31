import { useState } from 'react'
import * as R from '../rules'

type Props = {
  st: R.Status
  actions: { startUse: () => void; pick: (m: number) => void; leave: () => void }
  onSettings: () => void
}

// Abfrage vor jeder Nutzung, Auswahl der Dauer, Pause und Tagesende
export default function Gate({ st, actions, onSettings }: Props) {
  const [custom, setCustom] = useState('')
  if (!st.limited) return null
  const usesText = `Heute noch ${st.usesLeft} von ${st.uses} Nutzung${st.uses === 1 ? '' : 'en'}.`

  if (st.reason === 'pickDuration') {
    const max = st.maxMinutes
    const presets = [5, 10, 15, 20, 30, 45, 60, 90, 120].filter(m => m <= max)
    if (!presets.includes(max)) presets.push(max)
    const v = Math.round(Number(custom))
    return (
      <div className="gate">
        <div className="card center">
          <h2>Wie lange willst du bleiben?</h2>
          <p className="muted">
            Höchstens {max} Minuten. Danach ist diese Nutzung vorbei. In den ersten 5 Minuten kannst du noch
            einstellen, was angezeigt wird.
          </p>
          <div className="grid3">
            {presets.map(m => (
              <button key={m} className="btn" onClick={() => actions.pick(m)}>{m} min</button>
            ))}
          </div>
          <div className="row gap">
            <input
              type="number" inputMode="numeric" min={1} max={max} placeholder={`1–${max} min`}
              value={custom} onChange={e => setCustom(e.target.value)}
            />
            <button className="btn primary" disabled={!(v >= 1 && v <= max)} onClick={() => actions.pick(v)}>Starten</button>
          </div>
        </div>
      </div>
    )
  }

  let title = 'Social Control jetzt nutzen?'
  let text = `${usesText} „Ja“ verbraucht eine Nutzung. „Nein“ verbraucht nichts.`
  let canStart = true
  if (st.reason === 'dayDone') {
    title = 'Für heute ist Schluss'
    text = `Du hast alle ${st.uses} Nutzungen für heute verbraucht. Morgen geht es weiter.`
    canStart = false
  } else if (st.reason === 'pause') {
    title = 'Pause'
    text = `Die nächste Nutzung ist in ${R.formatTime(st.pauseRemaining ?? 0)} möglich. ${usesText}`
    canStart = false
  } else if (st.justEnded) {
    title = 'Deine Zeit ist um'
  }

  return (
    <div className="gate">
      <div className="card center">
        <h2>{title}</h2>
        <p className="muted">{text}</p>
        <div className="stack">
          {canStart && <button className="btn primary" onClick={actions.startUse}>Ja, nutzen</button>}
          <button className="btn" onClick={actions.leave}>{canStart ? 'Nein, verlassen' : 'Verlassen'}</button>
          <button className="btn ghost" onClick={onSettings}>Einstellungen</button>
        </div>
      </div>
    </div>
  )
}
