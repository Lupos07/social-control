import { useCallback, useEffect, useState } from 'react'
import * as R from './rules'
import * as S from './storage'
import Gate from './components/Gate'
import Feed from './components/Feed'
import Instagram from './components/Instagram'
import SettingsView from './components/Settings'

type Tab = 'youtube' | 'instagram' | 'settings'

export type AppState = {
  settings: R.Settings
  usage: unknown
  meta: R.Meta
  apiKey: string
  now: number
}

export default function App() {
  const [tab, setTab] = useState<Tab>('youtube')
  const [settings, setSettings] = useState<R.Settings>(S.loadSettings)
  const [usage, setUsage] = useState<unknown>(S.loadUsage)
  const [meta, setMeta] = useState<R.Meta>(S.loadMeta)
  const [apiKey, setApiKey] = useState<string>(S.loadApiKey)
  const [now, setNow] = useState(Date.now())
  const [left, setLeft] = useState(false)

  // Uhr – und beim Zurückkehren in die App sofort neu prüfen
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const t = setInterval(tick, 1000)
    const vis = () => {
      if (document.visibilityState === 'visible') {
        setUsage(S.loadUsage())
        setSettings(S.loadSettings())
        setMeta(S.loadMeta())
        tick()
      }
    }
    document.addEventListener('visibilitychange', vis)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', vis)
    }
  }, [])

  const st = R.status(settings, usage, now)
  const sessionOpen = !st.limited || st.active

  const updateUsage = useCallback((u: R.Usage | null) => {
    if (!u) return
    S.storeUsage(u)
    setUsage(u)
  }, [])

  const actions = {
    startUse: () => updateUsage(R.startUse(settings, usage, Date.now())),
    pick: (m: number) => updateUsage(R.pickDuration(settings, usage, m, Date.now())),
    end: () => updateUsage(R.endUse(usage, Date.now())),
    leave: () => setLeft(true),
    saveLimits: (next: R.Settings['limits']) => {
      const r = R.saveLimits(settings, meta, next, Date.now())
      if (!r) return false
      S.storeSettings(r.settings)
      S.storeMeta(r.meta)
      setSettings(r.settings)
      setMeta(r.meta)
      return true
    },
    saveContent: (next: R.Settings['content']) => {
      const r = R.saveContent(settings, usage, next, Date.now())
      if (!r) return false
      S.storeSettings(r)
      setSettings(r)
      return true
    },
    saveApiKey: (k: string) => {
      S.storeApiKey(k)
      setApiKey(k)
    }
  }

  const state: AppState = { settings, usage, meta, apiKey, now }

  if (left) {
    return (
      <div className="shell">
        <div className="gate">
          <div className="card center">
            <h2>Bis später 👋</h2>
            <p className="muted">Es wurde keine Nutzung verbraucht. Du kannst die App jetzt schließen.</p>
            <button className="btn" onClick={() => setLeft(false)}>Doch zurück</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="shell">
      <header className="top">
        <div className="brand">Social Control</div>
        <StatusPill st={st} />
      </header>

      <main className="main">
        {tab === 'settings' ? (
          <SettingsView state={state} st={st} actions={actions} />
        ) : !sessionOpen ? (
          <Gate st={st} actions={actions} onSettings={() => setTab('settings')} />
        ) : tab === 'youtube' ? (
          <Feed state={state} st={st} onSettings={() => setTab('settings')} />
        ) : (
          <Instagram state={state} onSettings={() => setTab('settings')} />
        )}
        {sessionOpen && st.limited && tab !== 'settings' && (
          <div className="endbar">
            <button className="btn small" onClick={actions.end}>Nutzung beenden</button>
          </div>
        )}
      </main>

      <nav className="tabs">
        <button className={tab === 'youtube' ? 'on' : ''} onClick={() => setTab('youtube')}>▶︎<span>YouTube</span></button>
        <button className={tab === 'instagram' ? 'on' : ''} onClick={() => setTab('instagram')}>◎<span>Instagram</span></button>
        <button className={tab === 'settings' ? 'on' : ''} onClick={() => setTab('settings')}>⚙︎<span>Einstellungen</span></button>
      </nav>
    </div>
  )
}

function StatusPill({ st }: { st: R.Status }) {
  if (!st.limited) return <span className="pill">∞ kein Limit</span>
  if (st.active) return <span className={'pill' + ((st.remaining ?? 0) < 120 ? ' warn' : '')}>⏱ {R.formatTime(st.remaining ?? 0)}</span>
  return <span className="pill stop">{st.usesLeft}/{st.uses} übrig</span>
}
