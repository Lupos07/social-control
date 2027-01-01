// Datenschutz & Nutzungsbedingungen – jederzeit über die Fußzeile erreichbar.
// Die YouTube-API-Richtlinien verlangen einen Link zu den YouTube-Nutzungsbedingungen,
// den Hinweis auf die YouTube API Services und einen Link zur Google-Datenschutzerklärung.
export const YT_TERMS = 'https://www.youtube.com/t/terms'
export const GOOGLE_PRIVACY = 'https://www.google.com/policies/privacy'
const GITHUB_PRIVACY = 'https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement'

const A = ({ href, children }: { href: string; children: string }) => (
  <a className="link" href={href} target="_blank" rel="noopener noreferrer">{children}</a>
)

export default function Legal({ onBack }: { onBack: () => void }) {
  return (
    <div className="narrow legal">
      <button className="btn small ghost" onClick={onBack}>← Zurück</button>
      <h2>Datenschutz & Nutzungsbedingungen</h2>

      <section className="card">
        <h3>Über diese App</h3>
        <p>Social Control ist ein unabhängiges Open-Source-Projekt. Es steht in keiner Verbindung zu YouTube oder Google und wird von diesen weder unterstützt noch geprüft.</p>
      </section>

      <section className="card">
        <h3>YouTube API Services</h3>
        <p>Diese App nutzt die YouTube API Services. <strong>Mit der Nutzung der App stimmst du den <A href={YT_TERMS}>YouTube-Nutzungsbedingungen</A> zu.</strong></p>
        <p>Für alle Daten, die dabei an YouTube bzw. Google übertragen werden, gilt die <A href={GOOGLE_PRIVACY}>Datenschutzerklärung von Google</A>.</p>
      </section>

      <section className="card">
        <h3>Welche Daten die App verarbeitet</h3>
        <p>Die App hat <strong>keinen eigenen Server</strong>, keine Benutzerkonten, keine Werbung und keine Analyse- oder Tracking-Dienste.</p>
        <p>Nur im Speicher dieses Browsers (localStorage) werden abgelegt:</p>
        <ul>
          <li>deine Einstellungen, Limits und das heutige Nutzungsbudget,</li>
          <li>dein YouTube-API-Schlüssel,</li>
          <li>Verlauf, Wiedergabefortschritt und Playlists,</li>
          <li>das lokale Empfehlungsprofil („Für dich“) und eine Zwischenspeicherung der Videoliste.</li>
        </ul>
        <p>Diese Daten verlassen das Gerät nicht und werden nicht mit anderen Geräten abgeglichen.</p>
      </section>

      <section className="card">
        <h3>Verbindungen zu Dritten</h3>
        <ul>
          <li><strong>YouTube Data API</strong> (googleapis.com): Abruf öffentlicher Kanal- und Videodaten mit deinem API-Schlüssel. Bei der Online-Suche wird dein Suchbegriff übertragen.</li>
          <li><strong>YouTube-Player</strong> (youtube-nocookie.com) und <strong>Vorschaubilder</strong> (i.ytimg.com, yt3.ggpht.com).</li>
          <li><strong>Hosting</strong>: Die Website wird über GitHub Pages ausgeliefert. Dabei kann GitHub technische Daten wie die IP-Adresse verarbeiten, siehe <A href={GITHUB_PRIVACY}>GitHub-Datenschutzerklärung</A>.</li>
        </ul>
        <p>Bei diesen Verbindungen erhalten die jeweiligen Anbieter technisch bedingt unter anderem deine IP-Adresse.</p>
      </section>

      <section className="card">
        <h3>Daten löschen</h3>
        <p>Alle lokal gespeicherten Daten lassen sich löschen, indem du die Website-Daten dieser Seite in deinem Browser entfernst (z. B. in Safari unter <em>Einstellungen → Datenschutz → Websitedaten verwalten</em>) oder die App vom Home-Bildschirm entfernst. Deinen API-Schlüssel kannst du zusätzlich jederzeit in der Google Cloud Console löschen.</p>
      </section>
    </div>
  )
}
