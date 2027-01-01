import { useRef, useState } from 'react'
import { MAX_BACKUP_BYTES } from '../backup'

export type DataActions = {
  exportData: () => string
  importData: (text: string) => string[] // Meldungen, was übernommen wurde
  revokeConsent: () => void
  wipeAll: () => void
}

// Am iPhone über „Teilen“ (dort: In Dateien sichern), sonst als normaler Download
async function saveFile(text: string) {
  const name = `social-control-export-${new Date().toISOString().slice(0, 10)}.json`
  const file = new File([text], name, { type: 'application/json' })
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return // selbst abgebrochen
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}

export default function DataSection({ actions }: { actions: DataActions }) {
  const input = useRef<HTMLInputElement>(null)
  const [msgs, setMsgs] = useState<string[]>([])
  const [err, setErr] = useState('')
  const [sure, setSure] = useState(false)

  async function pick(f?: File) {
    if (input.current) input.current.value = '' // dieselbe Datei später noch einmal wählbar
    setMsgs([])
    setErr('')
    if (!f) return
    try {
      if (f.size > MAX_BACKUP_BYTES) throw new Error('Die Datei ist zu groß.')
      setMsgs(actions.importData(await f.text()))
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Import fehlgeschlagen.')
    }
  }

  return (
    <section className="card">
      <h3>Deine Daten</h3>
      <p className="muted small">Der Export enthält Kanäle, Einstellungen, Playlists, Verlauf und Empfehlungsprofil, aber <strong>nie deinen API-Schlüssel</strong>. Damit ziehst du auf ein anderes Gerät um. Titel und Bilder lädt die App nach dem Import neu.</p>
      <div className="row gap wrap">
        <button className="btn" onClick={() => saveFile(actions.exportData())}>Exportieren</button>
        <button className="btn" onClick={() => input.current?.click()}>Importieren</button>
        <input ref={input} type="file" accept=".json,application/json" hidden onChange={e => pick(e.target.files?.[0])} />
      </div>
      {msgs.length > 0 && <ul className="muted small" role="status">{msgs.map(m => <li key={m}>{m}</li>)}</ul>}
      {err && <p className="error small">{err}</p>}

      <h4>Löschen und widerrufen</h4>
      <p className="muted small">„Alle Daten löschen“ entfernt alles, was Social Control in diesem Browser gespeichert hat, auch den API-Schlüssel. Das lässt sich nicht rückgängig machen.</p>
      <div className="row gap wrap">
        <button className={'btn' + (sure ? ' danger' : '')} onClick={() => (sure ? actions.wipeAll() : setSure(true))}>{sure ? 'Wirklich alles löschen' : 'Alle Daten löschen'}</button>
        {sure && <button className="btn ghost" onClick={() => setSure(false)}>Abbrechen</button>}
        {!sure && <button className="btn ghost" onClick={actions.revokeConsent}>Zustimmung widerrufen</button>}
      </div>
    </section>
  )
}
