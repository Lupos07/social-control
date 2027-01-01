// Datenschutz & Nutzungsbedingungen – über die Fußzeile und vor der Zustimmung erreichbar.
// Wer diese Kopie betreibt, steht in src/betreiber.ts.
import { BETREIBER } from '../betreiber'

export const YT_TERMS = 'https://www.youtube.com/t/terms'
export const GOOGLE_PRIVACY = 'https://www.google.com/policies/privacy'
const GITHUB_PRIVACY = 'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement'
const AUTHORITIES = 'https://www.bfdi.bund.de/DE/Service/Anschriften/Laender/Laender-node.html'

export const A = ({ href, children }: { href: string; children: string }) => (
  <a className="link" href={href} target="_blank" rel="noopener noreferrer">{children}</a>
)

// Bei GitHub Pages lässt sich das zugehörige Konto und Repository aus der Adresse ablesen
function repoUrl(): string {
  const owner = /^([a-z0-9-]+)\.github\.io$/i.exec(location.hostname)?.[1]
  const repo = /^\/([A-Za-z0-9._-]+)\//.exec(location.pathname)?.[1]
  return owner ? `https://github.com/${owner}${repo ? '/' + repo : ''}` : ''
}

const LOCAL = 'Speicherung für die von dir gewünschte Funktion (§ 25 Abs. 2 Nr. 2 TDDDG)'
const CONSENT = 'Deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO)'

// Daten | Zweck | Rechtsgrundlage | Empfänger | Speicherdauer | Löschen
const FLOWS: [string, string, string, string, string, string][] = [
  ['YouTube-API-Schlüssel', 'Abruf öffentlicher Kanal- und Videodaten', `${LOCAL}; Übermittlung: ${CONSENT}`, 'Google, bei jedem Abruf', 'Bis du ihn löschst', 'Alle Daten löschen; zusätzlich in der Google Cloud Console'],
  ['Kanalliste, Filter, Limits, Farbschema', 'Auswahl und Darstellung der Videos', `${LOCAL}; Übermittlung: ${CONSENT}`, 'Google erhält die Kennungen der abgefragten Kanäle, sonst niemand', 'Bis du sie löschst', 'Kanal entfernen oder alle Daten löschen'],
  ['Angaben von YouTube: Titel, Kanalname, Länge, Kategorie, Bildadresse', 'Anzeige, Suche und Prüfung der Restzeit', `${LOCAL}; Abruf: ${CONSENT}`, 'Google erhält die Kennungen der abgefragten Videos', 'Höchstens 30 Tage, danach neu geladen oder gelöscht; Videoliste der Startseite höchstens 7 Tage', 'Automatisch; oder alle Daten löschen'],
  ['Verlauf und Wiedergabeposition', '„Weiterschauen“ und Fortschrittsbalken', LOCAL, 'Niemand; beim Auffrischen der Titel erhält Google die Video-Kennungen', '12 Monate, höchstens 400 Videos', 'Bibliothek → Verlauf löschen'],
  ['Playlists', 'Eigene Sammlungen', LOCAL, 'Niemand; beim Auffrischen der Titel erhält Google die Video-Kennungen', 'Bis du sie löschst', 'Playlist löschen oder alle Daten löschen'],
  ['Heutige Sitzungen', 'Tagesbudget', LOCAL, 'Niemand', 'Bis zur nächsten Nutzung an einem anderen Tag', 'Automatisch; oder alle Daten löschen'],
  ['Empfehlungsprofil', 'Sortierung „Für dich“', 'Deine Einwilligung (§ 25 Abs. 1 TDDDG, Art. 6 Abs. 1 lit. a DSGVO)', 'Niemand', 'Verblasst um 3 % pro Tag; Gesehen-Markierungen 180 Tage', 'Einstellungen → Empfehlungen zurücksetzen'],
  ['Suchbegriff der YouTube-Suche', 'Suche in deinen Kanälen', CONSENT, 'Google, nur wenn du die YouTube-Suche startest', 'Wird von der App nicht gespeichert', 'Entfällt'],
  ['IP-Adresse und technische Daten bei Abrufen, Bildern und Videos', 'Übertragung der Inhalte', CONSENT, 'Google (YouTube)', 'Nach den Regeln von Google', 'Über Google'],
  ['IP-Adresse beim Öffnen der Website', 'Auslieferung und Sicherheit der Website', 'Berechtigtes Interesse an einer sicheren Bereitstellung (Art. 6 Abs. 1 lit. f DSGVO)', 'GitHub (GitHub Pages)', 'Nach den Regeln von GitHub', 'Über GitHub'],
  ['Deine Zustimmung (Version und Zeitpunkt)', 'Nachweis auf deinem Gerät', LOCAL, 'Niemand', 'Bis du sie widerrufst', 'Einstellungen → Zustimmung widerrufen']
]
const HEAD = ['Daten', 'Zweck', 'Rechtsgrundlage', 'Empfänger', 'Speicherdauer', 'Löschen']

export default function Legal({ onBack }: { onBack: () => void }) {
  const repo = repoUrl()
  const filled = BETREIBER.name.trim() || BETREIBER.email.trim()
  const mail = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(BETREIBER.email.trim()) ? BETREIBER.email.trim() : ''
  return (
    <div className="legal">
      <button className="btn small ghost" onClick={onBack}>← Zurück</button>
      <h2>Datenschutz & Nutzungsbedingungen</h2>
      <p className="small">Stand: Januar 2027</p>

      <section className="card">
        <h3>Kurz gefasst</h3>
        <ul>
          <li>Social Control hat <strong>keinen eigenen Server</strong>, keine Konten, keine Werbung und kein Tracking. Der Betreiber dieser Seite sieht nicht, was du hier tust.</li>
          <li>Deine Daten liegen im Speicher dieses Browsers (localStorage), unverschlüsselt.</li>
          <li>Um Videos zu laden, spricht dein Browser <strong>direkt mit Google</strong>. Dabei gehen dein API-Schlüssel, die Kennungen der abgefragten Kanäle und Videos und deine IP-Adresse an Google.</li>
          <li>„Für dich“ bildet auf deinem Gerät ein <strong>Nutzungsprofil</strong>. Es wird nicht übertragen.</li>
        </ul>
      </section>

      <section className="card">
        <h3>Wer ist verantwortlich?</h3>
        {filled ? (
          <p>
            {BETREIBER.name.trim()}
            {BETREIBER.anschrift.trim() && <><br />{BETREIBER.anschrift.trim()}</>}
            {mail && <><br /><a className="link" href={`mailto:${mail}`}>{mail}</a></>}
          </p>
        ) : (
          <p>
            Für diese Kopie sind keine Betreiberangaben hinterlegt.
            {repo && <> Kontakt über das <A href={repo}>GitHub-Repository dieser Kopie</A>.</>}
          </p>
        )}
        <p>Verantwortlich ist, wer diese Kopie der Website betreibt. Die Autoren des Quellcodes erhalten durch fremde Kopien keine Daten. Google und GitHub sind für die Verarbeitung auf ihren eigenen Systemen selbst verantwortlich.</p>
      </section>

      <section className="card">
        <h3>YouTube API Services</h3>
        <p>Diese App nutzt die YouTube API Services. <strong>Mit der Nutzung der App stimmst du den <A href={YT_TERMS}>YouTube-Nutzungsbedingungen</A> zu.</strong> Für Daten, die an YouTube bzw. Google übertragen werden, gilt die <A href={GOOGLE_PRIVACY}>Datenschutzerklärung von Google</A>.</p>
        <p>Die App meldet dich nicht bei Google an und greift nur auf öffentliche Daten zu. Social Control ist ein unabhängiges Open-Source-Projekt und wird von YouTube oder Google weder betrieben noch unterstützt noch geprüft.</p>
        <p><strong>Alle Beschränkungen stammen von dieser App, nicht von YouTube:</strong> die Auswahl der Kanäle, das Ausblenden von Shorts und Kategorien, die auf deine Kanäle gefilterten Suchtreffer und die Zeitlimits. Das vollständige Angebot findest du auf <A href="https://www.youtube.com">youtube.com</A>.</p>
      </section>

      <section className="card">
        <h3>Welche Daten wohin fließen</h3>
        <table className="flows">
          <thead><tr>{HEAD.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
          <tbody>
            {FLOWS.map(row => (
              <tr key={row[0]}>
                {row.map((cell, i) => (i === 0 ? <th key={i} scope="row">{cell}</th> : <td key={i} data-label={HEAD[i]}>{cell}</td>))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h3>Das Empfehlungsprofil</h3>
        <p>Für die Sortierung „Für dich“ merkt sich die App, wie lange du Videos ansiehst und was du mit ✕ ausblendest. Daraus berechnet sie Vorlieben für Kanäle, Kategorien und Wörter aus Videotiteln. Das ist ein Nutzungsprofil. Es beeinflusst nur die Reihenfolge der Videos, wird ausschließlich auf deinem Gerät berechnet und gespeichert und nicht an den Betreiber, Google oder andere übertragen.</p>
        <p>Unter <em>Einstellungen → Empfehlungen</em> kannst du es jederzeit löschen. Mit „Neueste“ sortierst du stattdessen nach Datum.</p>
      </section>

      <section className="card">
        <h3>Verbindungen zu Dritten</h3>
        <ul>
          <li><strong>YouTube Data API</strong> (googleapis.com): öffentliche Kanal- und Videodaten.</li>
          <li><strong>Vorschaubilder</strong> (i.ytimg.com, yt3.ggpht.com).</li>
          <li><strong>YouTube-Player</strong> (youtube-nocookie.com): wird erst geladen, wenn du ein Video öffnest. Er kann Werbung zeigen und beim Abspielen selbst Daten auf deinem Gerät speichern oder auslesen.</li>
          <li><strong>GitHub Pages</strong>: liefert die Website aus und protokolliert dabei zur Sicherheit die IP-Adresse, siehe <A href={GITHUB_PRIVACY}>GitHub-Datenschutzerklärung</A>. Bei eigener Domain oder anderem Hosting gilt der dortige Anbieter.</li>
        </ul>
        <p>Google und GitHub können Daten auch in den USA verarbeiten. Einzelheiten stehen in deren Datenschutzerklärungen.</p>
      </section>

      <section className="card">
        <h3>Deine Rechte</h3>
        <ul>
          <li><strong>Auskunft und Mitnahme:</strong> <em>Einstellungen → Deine Daten → Exportieren</em>.</li>
          <li><strong>Löschen:</strong> <em>Einstellungen → Deine Daten → Alle Daten löschen</em>. Das wirkt sofort und umfasst alles, was Social Control in diesem Browser gespeichert hat. Daten bei Google oder YouTube werden dadurch nicht gelöscht.</li>
          <li><strong>Widerruf:</strong> Deine Zustimmung kannst du in den Einstellungen jederzeit für die Zukunft widerrufen. Die App ist dann bis zu einer neuen Zustimmung nicht nutzbar.</li>
        </ul>
        <p>Soweit der Betreiber personenbezogene Daten verarbeitet, hast du nach der DSGVO außerdem Rechte auf Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch (Art. 15 bis 21) sowie auf Beschwerde bei einer <A href={AUTHORITIES}>Datenschutz-Aufsichtsbehörde</A> (Art. 77). Für Daten bei Google oder GitHub wendest du dich direkt an diese Anbieter.</p>
      </section>
    </div>
  )
}
