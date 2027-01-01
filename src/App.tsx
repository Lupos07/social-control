import { useCallback, useEffect, useMemo, useState } from 'react'
import * as R from './rules'
import * as S from './storage'
import * as L from './library'
import { makeFilter, type Verdict } from './filter'
import * as T from './retention'
import * as B from './backup'
import { decay, recordDislike, recordWatch, sanitizeProfile, type Profile } from './recommend'
import { refreshChannels, refreshVideos, sanitizeCache, type Video } from './youtube'
import { loadTheme, setTheme } from './theme'
import Consent from './components/Consent'
import Gate from './components/Gate'
import Feed from './components/Feed'
import Channels from './components/Channels'
import Library from './components/Library'
import Player from './components/Player'
import PlaylistSheet from './components/PlaylistSheet'
import SettingsView from './components/Settings'
import Legal, { YT_TERMS } from './components/Legal'

type Tab = 'home' | 'channels' | 'library' | 'settings' | 'legal'
const TABS: [Tab, string][] = [['home', 'Start'], ['channels', 'Kanäle'], ['library', 'Bibliothek'], ['settings', 'Einstellungen']]

export type AppState = {
  settings: R.Settings
  usage: unknown
  meta: R.Meta
  apiKey: string
  now: number
}

// Alles, was die Ansichten brauchen, an einer Stelle
export type Lib = {
  settings: R.Settings
  apiKey: string
  progress: Record<string, L.Progress>
  playlists: L.Playlist[]
  profile: Profile
  filter: (v: Video) => Verdict
  play: (v: Video) => void
  addTo: (v: Video) => void
  dislike: (v: Video) => void
  toggle: (playlistId: string, v: Video) => void
  createPlaylist: (name: string) => void
  renamePlaylist: (id: string, name: string) => void
  deletePlaylist: (id: string) => void
  clearHistory: () => void
}

// Ohne Zustimmung startet die App nicht: kein Abruf, keine Bilder, nichts wird gespeichert.
export default function App() {
  const [consent, setConsent] = useState(S.hasConsent)

  // In einem anderen Tab widerrufen oder alles gelöscht: auch hier von vorn beginnen
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if ((e.key === S.CONSENT_KEY && e.newValue === null) || e.key === null) location.reload()
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  if (!consent) return <Consent onAccept={() => { S.giveConsent(); setConsent(true); window.scrollTo(0, 0) }} />
  return <Main onRevoke={() => { S.revokeConsent(); setConsent(false); window.scrollTo(0, 0) }} />
}

function Main({ onRevoke }: { onRevoke: () => void }) {
  const [tab, setTab] = useState<Tab>('home')
  const [settings, setSettings] = useState<R.Settings>(S.loadSettings)
  const [usage, setUsage] = useState<unknown>(S.loadUsage)
  const [meta, setMeta] = useState<R.Meta>(S.loadMeta)
  const [apiKey, setApiKey] = useState<string>(S.loadApiKey)
  const [progress, setProgress] = useState(() => L.sanitizeProgress(S.loadProgressRaw()))
  const [playlists, setPlaylists] = useState(() => L.sanitizePlaylists(S.loadPlaylistsRaw()))
  const [profile, setProfile] = useState<Profile>(() => decay(sanitizeProfile(S.loadProfile())))
  const [playing, setPlaying] = useState<{ v: Video; start: number } | null>(null)
  const [sheet, setSheet] = useState<Video | null>(null)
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

  // Speicherfristen einhalten: beim Start, nach dem Import und danach stündlich.
  // Erst Fälliges neu laden, dann löschen, was trotzdem zu alt ist (z. B. ohne Internet).
  const [maintain, setMaintain] = useState(0)
  useEffect(() => {
    let stop = false
    const setChannels = (f: (c: R.Channel[]) => R.Channel[]) =>
      setSettings(prev => {
        const next = { ...prev, content: { ...prev.content, channels: f(prev.content.channels) } }
        S.storeSettings(next)
        return next
      })
    const changeProgress = (f: (p: Record<string, L.Progress>) => Record<string, L.Progress>) =>
      setProgress(prev => {
        const next = f(prev)
        S.storeProgress(next)
        return next
      })
    const changePlaylists = (f: (p: L.Playlist[]) => L.Playlist[]) =>
      setPlaylists(prev => {
        const next = f(prev)
        S.storePlaylists(next)
        return next
      })
    const run = async () => {
      const t = Date.now()
      const vids = T.dueVideoIds(L.sanitizeProgress(S.loadProgressRaw()), L.sanitizePlaylists(S.loadPlaylistsRaw()), t)
      const chans = T.dueChannelIds(S.loadSettings().content.channels, t)
      if (apiKey && chans.length) {
        const r = await refreshChannels(chans, apiKey)
        if (stop) return
        setChannels(c => T.renewChannels(c, r))
      }
      if (apiKey && vids.length) {
        const r = await refreshVideos(vids, apiKey)
        if (stop) return
        changeProgress(p => T.renewProgress(p, r))
        changePlaylists(p => T.renewPlaylists(p, r))
      }
      const end = Date.now()
      setChannels(c => T.purgeChannels(c, end))
      changeProgress(p => T.purgeProgress(p, end))
      changePlaylists(p => T.purgePlaylists(p, end))
      setProfile(prev => {
        const next = T.purgeProfile(decay(prev, end), end)
        S.storeProfile(next)
        return next
      })
      if (!sanitizeCache(S.loadCache(), end)) S.storeCache(null)
      S.storeUsage(R.normalizeUsage(S.loadUsage(), end)) // Sitzungen früherer Tage entfernen
    }
    run()
    const h = setInterval(run, 60 * 60 * 1000)
    return () => {
      stop = true
      clearInterval(h)
    }
  }, [apiKey, maintain])

  const st = R.status(settings, usage, now)
  const sessionOpen = !st.limited || st.active
  const remaining = st.limited && st.active && settings.limits.filterByDuration ? st.remaining ?? 0 : Infinity

  // Sitzung vorbei -> Player schließen (er speichert dabei selbst die Position)
  useEffect(() => {
    if (playing && !sessionOpen) setPlaying(null)
  }, [playing, sessionOpen])

  const updateUsage = useCallback((u: R.Usage | null) => {
    if (!u) return
    S.storeUsage(u)
    setUsage(u)
  }, [])

  const saveProgress = (v: Video, t: number) =>
    setProgress(prev => {
      const next = L.updateProgress(prev, v, t)
      S.storeProgress(next)
      return next
    })
  const savePlaylists = (next: L.Playlist[]) => {
    const clean = L.sanitizePlaylists(next)
    S.storePlaylists(clean)
    setPlaylists(clean)
  }
  const saveProfile = (p: Profile) => {
    S.storeProfile(p)
    setProfile(p)
  }

  const filter = useMemo(() => makeFilter(settings, remaining, progress), [settings, remaining, progress])

  const lib: Lib = {
    settings, apiKey, progress, playlists, profile, filter,
    play: v => {
      if (['tooLong', 'stale'].includes(filter(v))) return // passt nicht in die Restzeit oder Länge unbekannt
      setPlaying({ v, start: L.resumeAt(progress[v.id]) })
    },
    addTo: v => setSheet(v),
    dislike: v => saveProfile(recordDislike(profile, v)),
    toggle: (id, v) => savePlaylists(L.toggleInPlaylist(playlists, id, v)),
    createPlaylist: name => savePlaylists(L.createPlaylist(playlists, name)),
    renamePlaylist: (id, name) => savePlaylists(L.renamePlaylist(playlists, id, name)),
    deletePlaylist: id => savePlaylists(L.deletePlaylist(playlists, id)),
    clearHistory: () => {
      S.clearHistory()
      setProgress({})
    }
  }

  const actions = {
    start: (m: number) => updateUsage(R.startSession(settings, usage, m, Date.now())),
    end: () => updateUsage(R.endSession(usage, Date.now())),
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

  const dataActions = {
    exportData: () => B.buildBackup({ settings, playlists, progress, profile, theme: loadTheme() }),
    importData: (text: string): string[] => {
      const b = B.parseBackup(text)
      const t = Date.now()
      const out: string[] = []
      let s = settings
      let m = meta
      // Sperren gelten auch für den Import, sonst ließen sich die Limits damit umgehen
      const content = R.saveContent(s, usage, { ...b.settings.content, channels: B.mergeChannels(s.content.channels, b.settings.content.channels) }, t)
      if (content) {
        s = content
        out.push(`Kanäle und Filter übernommen (jetzt ${s.content.channels.length} Kanäle).`)
      } else out.push('Kanäle und Filter nicht übernommen: nur in den ersten 5 Minuten einer Sitzung änderbar.')
      if (JSON.stringify(s.limits) !== JSON.stringify(b.settings.limits)) {
        const r = R.saveLimits(s, m, b.settings.limits, t)
        if (r) {
          s = r.settings
          m = r.meta
          out.push('Limits übernommen.')
        } else out.push('Limits nicht übernommen: heute schon geändert, morgen wieder möglich.')
      }
      S.storeSettings(s)
      S.storeMeta(m)
      setSettings(s)
      setMeta(m)
      savePlaylists(B.mergePlaylists(playlists, b.playlists))
      const pr = B.mergeProgress(progress, b.progress)
      S.storeProgress(pr)
      setProgress(pr)
      out.push(`${b.playlists.length} ${b.playlists.length === 1 ? 'Playlist' : 'Playlists'} und ${Object.keys(b.progress).length} Verlaufseinträge ergänzt.`)
      if (B.isEmptyProfile(profile) && !B.isEmptyProfile(b.profile)) {
        saveProfile(b.profile)
        out.push('Empfehlungsprofil übernommen.')
      }
      setTheme(b.theme)
      if (!apiKey) out.push('Trage jetzt noch deinen API-Schlüssel ein, damit Titel und Bilder geladen werden.')
      setMaintain(x => x + 1) // Titel und Bilder gleich nachladen
      return out
    },
    revokeConsent: onRevoke,
    wipeAll: () => {
      S.wipeAll()
      location.reload()
    }
  }

  const state: AppState = { settings, usage, meta, apiKey, now }

  if (left) {
    return (
      <div className="shell">
        <div className="gate">
          <div className="card center">
            <img className="hero-icon" src={`${import.meta.env.BASE_URL}logo-96.png`} alt="" />
            <h2>Bis später</h2>
            <p className="muted">Es wurde keine Zeit verbraucht. Du kannst die App jetzt schließen.</p>
            <button className="btn" onClick={() => setLeft(false)}>Doch zurück</button>
          </div>
        </div>
      </div>
    )
  }

  const go = (t: Tab) => {
    setPlaying(null)
    setTab(t)
    window.scrollTo(0, 0)
  }

  return (
    <div className="shell">
      <header className="top">
        <button className="logo" onClick={() => go('home')} aria-label="Social Control – Start">
          <img src={`${import.meta.env.BASE_URL}logo-96.png`} alt="" />
        </button>
        <nav className="nav" aria-label="Bereiche">
          {TABS.map(([t, label]) => (
            <button key={t} className={tab === t ? 'on' : ''} aria-current={tab === t ? 'page' : undefined} onClick={() => go(t)}>
              {label}
            </button>
          ))}
        </nav>
        <StatusPill st={st} />
      </header>

      <main className="main">
        {tab === 'legal' ? (
          <Legal onBack={() => go('home')} />
        ) : tab === 'settings' ? (
          <SettingsView state={state} st={st} actions={actions} dataActions={dataActions} onResetProfile={() => setProfile(sanitizeProfile(null))} />
        ) : !sessionOpen ? (
          <Gate st={st} actions={actions} onSettings={() => go('settings')} />
        ) : playing ? (
          <Player
            key={playing.v.id}
            v={playing.v}
            startAt={playing.start}
            remaining={remaining}
            onProgress={t => saveProgress(playing.v, t)}
            onAdd={v => setSheet(v)}
            onClose={(watched, last) => {
              const v = playing.v
              saveProgress(v, last)
              setProfile(prev => {
                const p = recordWatch(prev, v, watched)
                S.storeProfile(p)
                return p
              })
              setPlaying(null)
            }}
          />
        ) : tab === 'home' ? (
          <Feed lib={lib} apiKey={apiKey} onSettings={() => go('settings')} />
        ) : tab === 'channels' ? (
          <Channels lib={lib} />
        ) : (
          <Library lib={lib} />
        )}
        {sessionOpen && st.limited && tab !== 'settings' && tab !== 'legal' && !playing && (
          <div className="endbar">
            <button className="btn small" onClick={actions.end}>Sitzung beenden</button>
          </div>
        )}
      </main>

      <footer className="foot">
        <span>Nutzt die YouTube API Services · nicht mit YouTube verbunden</span>
        <button className="link" onClick={() => go('legal')}>Datenschutz</button>
        <a className="link" href={YT_TERMS} target="_blank" rel="noopener noreferrer">YouTube-Nutzungsbedingungen</a>
      </footer>

      {sheet && (
        <PlaylistSheet
          v={sheet}
          playlists={playlists}
          onToggle={id => savePlaylists(L.toggleInPlaylist(playlists, id, sheet))}
          onCreate={name => {
            // neue Playlist anlegen und das Video gleich hineinlegen
            const created = L.createPlaylist(playlists, name)
            const fresh = created[created.length - 1]
            savePlaylists(created.length > playlists.length ? L.toggleInPlaylist(created, fresh.id, sheet) : created)
          }}
          onClose={() => setSheet(null)}
        />
      )}

    </div>
  )
}

function StatusPill({ st }: { st: R.Status }) {
  if (!st.limited) return <span className="pill">∞ kein Limit</span>
  if (st.active) return <span className={'pill' + ((st.remaining ?? 0) < 120 ? ' warn' : '')}>⏱ {R.formatTime(st.remaining ?? 0)}</span>
  return <span className="pill stop">{Math.floor(st.leftSec / 60)} min übrig</span>
}
