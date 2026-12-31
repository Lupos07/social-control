import { useEffect, useState } from 'react'
import * as R from '../rules'
import { API_KEY_RE } from '../storage'
import * as S from '../storage'
import { ApiError, findChannel } from '../youtube'
import type { AppState } from '../App'

type Props = {
  state: AppState
  st: R.Status
  actions: {
    saveLimits: (l: R.Settings['limits']) => boolean
    saveContent: (c: R.Settings['content']) => boolean
    saveApiKey: (k: string) => void
  }
}

const DAYS: [number, string][] = [[1, 'Mo'], [2, 'Di'], [3, 'Mi'], [4, 'Do'], [5, 'Fr'], [6, 'Sa'], [0, 'So']]
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x))

export default function SettingsView({ state, st, actions }: Props) {
  const { settings, usage, meta, apiKey, now } = state
  const [limits, setLimits] = useState(() => clone(settings.limits))
  const [content, setContent] = useState(() => clone(settings.content))
  const [dirtyL, setDirtyL] = useState(false)
  const [dirtyC, setDirtyC] = useState(false)
  const [confirmL, setConfirmL] = useState(false)
  const [msg, setMsg] = useState('')

  // Gespeicherten Stand übernehmen, solange nichts bearbeitet wird
  useEffect(() => { if (!dirtyL) setLimits(clone(settings.limits)) }, [settings.limits, dirtyL])
  useEffect(() => { if (!dirtyC) setContent(clone(settings.content)) }, [settings.content, dirtyC])

  const limEd = R.limitsEditable(settings, meta, now)
  const conEd = R.contentEditable(settings, usage, now)

  const flash = (t: string) => {
    setMsg(t)
    setTimeout(() => setMsg(''), 2500)
  }

  const L = (f: (l: R.Settings['limits']) => void) => {
    const n = clone(limits)
    f(n)
    setLimits(n)
    setDirtyL(true)
    setConfirmL(false)
  }
  const C = (f: (c: R.Settings['content']) => void) => {
    const n = clone(content)
    f(n)
    setContent(n)
    setDirtyC(true)
  }

  function saveL() {
    if (!limEd.free && !confirmL) return setConfirmL(true)
    setConfirmL(false)
    if (actions.saveLimits(limits)) {
      setDirtyL(false)
      flash('Limits gespeichert')
    } else flash('Limits sind heute gesperrt')
  }
  function saveC() {
    if (actions.saveContent(content)) {
      setDirtyC(false)
      flash('Inhalte gespeichert')
    } else flash('Inhalte sind gerade gesperrt')
  }

  return (
    <div className="settings">
      <h2>Einstellungen</h2>
      <StatusLine st={st} />

      <ApiKeySection apiKey={apiKey} onSave={actions.saveApiKey} />

      {/* ---------- INHALTE ---------- */}
      <section className="card">
        <h3>Inhalte</h3>
        <Lock text={!conEd.ok ? '🔒 Nur in den ersten 5 Minuten einer Nutzung änderbar.' : conEd.until ? `Noch ${R.formatTime((conEd.until - now) / 1000)} änderbar.` : ''} level={!conEd.ok ? 'locked' : conEd.until ? 'warn' : ''} />
        <fieldset disabled={!conEd.ok}>
          <Toggle label="Shorts ausblenden" checked={content.hideShorts} onChange={v => C(c => { c.hideShorts = v })} />

          <h4>YouTube-Creator</h4>
          <ChannelEditor apiKey={apiKey} channels={content.channels} onChange={chs => C(c => { c.channels = chs })} />

          <h4>Kategorien</h4>
          <Toggle label="Nach Kategorien filtern" checked={content.categories.enabled} onChange={v => C(c => { c.categories.enabled = v })} />
          <div className="seg">
            <button className={content.categories.mode === 'block' ? 'on' : ''} onClick={() => C(c => { c.categories.mode = 'block' })}>Auswahl ausblenden</button>
            <button className={content.categories.mode === 'allow' ? 'on' : ''} onClick={() => C(c => { c.categories.mode = 'allow' })}>Nur Auswahl zeigen</button>
          </div>
          <div className="chips">
            {R.CATEGORIES.map(([id, name]) => (
              <label key={id} className={'chip' + (content.categories.list.includes(id) ? ' on' : '')}>
                <input
                  type="checkbox" checked={content.categories.list.includes(id)}
                  onChange={e => C(c => {
                    const s = new Set(c.categories.list)
                    e.target.checked ? s.add(id) : s.delete(id)
                    c.categories.list = [...s]
                  })}
                />
                {name}
              </label>
            ))}
          </div>

          <h4>Instagram-Stories von</h4>
          <InstaEditor users={content.instagram} onChange={u => C(c => { c.instagram = u })} />
        </fieldset>
        <button className="btn primary block" disabled={!conEd.ok || !dirtyC} onClick={saveC}>Inhalte speichern</button>
      </section>

      {/* ---------- LIMITS ---------- */}
      <section className="card">
        <h3>Limits</h3>
        <Lock
          text={!limEd.ok ? '🔒 Limits wurden heute schon geändert. Wieder möglich ab morgen.' : limEd.free ? 'Solange die Nutzungen nicht begrenzt sind, kannst du frei ändern.' : 'Heute noch 1 Änderung möglich. Danach bis morgen gesperrt.'}
          level={!limEd.ok ? 'locked' : limEd.free ? '' : 'warn'}
        />
        <fieldset disabled={!limEd.ok}>
          <Toggle label="Nutzungen begrenzen" detail="Vor jeder Nutzung wirst du gefragt und wählst eine Dauer." checked={limits.enabled} onChange={v => L(l => { l.enabled = v })} />
          <div className="seg">
            <button className={limits.mode === 'same' ? 'on' : ''} onClick={() => L(l => { l.mode = 'same' })}>Jeden Tag gleich</button>
            <button className={limits.mode === 'perDay' ? 'on' : ''} onClick={() => L(l => { l.mode = 'perDay' })}>Pro Wochentag</button>
          </div>
          {limits.mode === 'same' ? (
            <div className="row gap wrap">
              <Num label="Nutzungen pro Tag" value={limits.same.uses} min={0} max={20} onChange={v => L(l => { l.same.uses = v })} />
              <Num label="Max. Minuten je Nutzung" value={limits.same.maxMinutes} min={1} max={240} onChange={v => L(l => { l.same.maxMinutes = v })} />
            </div>
          ) : (
            <table className="days">
              <thead><tr><th>Tag</th><th>Limit</th><th>Nutzungen</th><th>Max. min</th></tr></thead>
              <tbody>
                {DAYS.map(([d, name]) => (
                  <tr key={d}>
                    <td>{name}</td>
                    <td><input type="checkbox" checked={limits.days[d].enabled} onChange={e => L(l => { l.days[d].enabled = e.target.checked })} /></td>
                    <td><NumInput value={limits.days[d].uses} min={0} max={20} onChange={v => L(l => { l.days[d].uses = v })} /></td>
                    <td><NumInput value={limits.days[d].maxMinutes} min={1} max={240} onChange={v => L(l => { l.days[d].maxMinutes = v })} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <Num label="Pause zwischen Nutzungen (min)" value={limits.pauseMinutes} min={0} max={1440} onChange={v => L(l => { l.pauseMinutes = v })} />
          <Toggle label="Nur Videos zeigen, die in die Restzeit passen" checked={limits.filterByDuration} onChange={v => L(l => { l.filterByDuration = v })} />
        </fieldset>
        <button className={'btn block ' + (confirmL ? 'danger' : 'primary')} disabled={!limEd.ok || !dirtyL} onClick={saveL}>
          {confirmL ? 'Wirklich speichern? Danach bis morgen gesperrt' : 'Limits speichern'}
        </button>
      </section>

      <section className="card">
        <h3>Empfehlungen</h3>
        <p className="muted small">„Für dich“ lernt nur auf diesem Gerät aus den Videos, die du öffnest, wie lange du sie schaust und was du mit ✕ ausblendest.</p>
        <button className="btn" onClick={() => { if (confirm('Alles Gelernte löschen?')) { S.resetProfile(); flash('Empfehlungen zurückgesetzt') } }}>Empfehlungen zurücksetzen</button>
      </section>

      <p className="muted small center">Alle Einstellungen bleiben auf diesem Gerät. Social Control hat keinen Server und sammelt keine Daten.</p>
      {msg && <div className="toast">{msg}</div>}
    </div>
  )
}

function StatusLine({ st }: { st: R.Status }) {
  let t = 'Heute kein Limit.'
  if (st.limited) {
    if (st.active) t = `Nutzung ${st.started} von ${st.uses} läuft – noch ${R.formatTime(st.remaining ?? 0)}.`
    else t = `${st.usesLeft} von ${st.uses} Nutzungen heute übrig.`
  }
  return <p className="statusline">{t}</p>
}

function Lock({ text, level }: { text: string; level: string }) {
  return text ? <div className={'lock ' + level}>{text}</div> : null
}

function Toggle({ label, detail, checked, onChange }: { label: string; detail?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="toggle">
      <span>{label}{detail && <small>{detail}</small>}</span>
      <input type="checkbox" role="switch" checked={checked} onChange={e => onChange(e.target.checked)} />
    </label>
  )
}

function NumInput({ value, min, max, onChange }: { value: number; min: number; max: number; onChange: (v: number) => void }) {
  const [raw, setRaw] = useState(String(value))
  useEffect(() => setRaw(String(value)), [value])
  return (
    <input
      type="number" inputMode="numeric" min={min} max={max} value={raw}
      onChange={e => {
        setRaw(e.target.value)
        const v = Math.round(Number(e.target.value))
        if (e.target.value !== '' && Number.isFinite(v)) onChange(Math.min(max, Math.max(min, v)))
      }}
      onBlur={() => setRaw(String(value))}
    />
  )
}

function Num(p: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <label className="num">
      <span>{p.label}</span>
      <NumInput value={p.value} min={p.min} max={p.max} onChange={p.onChange} />
    </label>
  )
}

function ApiKeySection({ apiKey, onSave }: { apiKey: string; onSave: (k: string) => void }) {
  const [edit, setEdit] = useState(!apiKey)
  const [val, setVal] = useState('')
  const valid = API_KEY_RE.test(val.trim())
  return (
    <section className="card">
      <h3>YouTube-Schlüssel</h3>
      {!edit ? (
        <div className="row between">
          <span className="muted">Gespeichert (…{apiKey.slice(-4)})</span>
          <button className="btn small" onClick={() => { setVal(''); setEdit(true) }}>Ändern</button>
        </div>
      ) : (
        <>
          <p className="muted small">Wird nur auf diesem Gerät gespeichert. Schränke den Schlüssel in Google Cloud auf diese Website und die YouTube Data API ein.</p>
          <div className="row gap">
            <input type="password" autoComplete="off" spellCheck={false} placeholder="API-Schlüssel einfügen" value={val} onChange={e => setVal(e.target.value)} />
            <button className="btn primary" disabled={!valid} onClick={() => { onSave(val.trim()); setEdit(false) }}>Speichern</button>
          </div>
          {val && !valid && <p className="error small">Das sieht nicht wie ein Google-API-Schlüssel aus.</p>}
        </>
      )}
    </section>
  )
}

// Ein Eintrag oder eine ganze Liste (pro Zeile, mit Leerzeichen oder Komma getrennt)
export function parseEntries(text: string): string[] {
  return [...new Set(text.split(/[\s,;]+/).map(x => x.trim()).filter(Boolean))].slice(0, 300)
}

function ChannelEditor({ apiKey, channels, onChange }: { apiKey: string; channels: R.Channel[]; onChange: (c: R.Channel[]) => void }) {
  const [val, setVal] = useState('')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [err, setErr] = useState('')
  const [failed, setFailed] = useState<string[]>([])
  const entries = parseEntries(val)

  async function add() {
    setErr('')
    setFailed([])
    if (!apiKey) return setErr('Bitte zuerst oben den YouTube-Schlüssel eintragen.')
    setBusy(true)
    const found: R.Channel[] = []
    const bad: string[] = []
    let done = 0
    let stop = ''
    const queue = [...entries]
    const worker = async () => {
      while (queue.length && !stop) {
        const e = queue.shift()!
        try {
          found.push(await findChannel(e, apiKey))
        } catch (x) {
          // Schlüssel- oder Kontingent-Probleme betreffen alle weiteren Einträge -> abbrechen
          if (x instanceof ApiError && (x.status === 400 || x.status === 403)) stop = x.message
          else bad.push(e)
        }
        done++
        setProgress(`${done} / ${entries.length}`)
      }
    }
    await Promise.all([worker(), worker(), worker()])
    const known = new Set(channels.map(c => c.id))
    const fresh = found.filter(c => !known.has(c.id) && (known.add(c.id), true))
    if (fresh.length) onChange([...channels, ...fresh])
    setFailed(bad)
    setErr(stop)
    setProgress(fresh.length ? `${fresh.length} Kanal${fresh.length === 1 ? '' : 'e'} hinzugefügt – Speichern nicht vergessen.` : found.length ? 'Alle schon vorhanden.' : '')
    setVal(bad.join('\n'))
    setBusy(false)
  }

  return (
    <div>
      <textarea
        rows={entries.length > 1 ? 6 : 2}
        placeholder={'@kurzgesagt oder Kanal-Link – auch eine ganze Liste, ein Eintrag pro Zeile'}
        value={val}
        onChange={e => setVal(e.target.value)}
        spellCheck={false}
        autoCapitalize="off"
      />
      <button className="btn block" disabled={busy || !entries.length} onClick={add}>
        {busy ? `Suche … ${progress}` : entries.length > 1 ? `${entries.length} Kanäle hinzufügen` : 'Hinzufügen'}
      </button>
      {!busy && progress && <p className="muted small">{progress}</p>}
      {err && <p className="error small">{err}</p>}
      {failed.length > 0 && <p className="error small">Nicht gefunden: {failed.join(', ')}. Sie stehen noch im Feld – prüfe sie oder kopiere den Kanal-Link aus YouTube.</p>}
      <p className="muted small">{channels.length} Kanäle</p>
      <ul className="items">
        {channels.map(c => (
          <li key={c.id}>
            {c.thumb && <img src={c.thumb} alt="" referrerPolicy="no-referrer" />}
            <span><b>{c.title}</b><small>{c.handle}</small></span>
            <button className="btn small" onClick={() => onChange(channels.filter(x => x.id !== c.id))}>Entfernen</button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function InstaEditor({ users, onChange }: { users: string[]; onChange: (u: string[]) => void }) {
  const [val, setVal] = useState('')
  const norm = val.trim().toLowerCase().replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/\/.*$/, '')
  const ok = R.IG_USER_RE.test(norm) && !users.includes(norm)
  return (
    <div>
      <div className="row gap">
        <input placeholder="@accountname" value={val} onChange={e => setVal(e.target.value)} onKeyDown={e => e.key === 'Enter' && ok && (onChange([...users, norm]), setVal(''))} />
        <button className="btn" disabled={!ok} onClick={() => { onChange([...users, norm]); setVal('') }}>Hinzufügen</button>
      </div>
      <ul className="items">
        {users.map(u => (
          <li key={u}>
            <span><b>@{u}</b></span>
            <button className="btn small" onClick={() => onChange(users.filter(x => x !== u))}>Entfernen</button>
          </li>
        ))}
      </ul>
    </div>
  )
}
