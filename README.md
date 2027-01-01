<p align="center">
  <img src="public/icon-192.png" width="96" height="96" alt="Social Control Logo">
</p>

<h1 align="center">Social Control</h1>

<p align="center">
  <strong>YouTube bewusst nutzen: nur ausgewählte Kanäle, keine Shorts, ein festes Tagesbudget.</strong><br>
  Eine Web-App ohne eigenen Server, ohne Konto und ohne Tracking.
</p>

<p align="center">
  <a href="#eigene-version-einrichten">Eigene Version einrichten</a> ·
  <a href="#funktionen">Funktionen</a> ·
  <a href="#datenschutz-und-sicherheit">Datenschutz</a> ·
  <a href="#häufige-fragen-und-problemlösung">Hilfe</a>
</p>

<p align="center">
  <img src="docs/preview.jpg" alt="Social Control auf Laptop und Smartphone" width="100%">
</p>

---

## Worum geht es?

Die YouTube-Startseite ist darauf ausgelegt, möglichst viel Zeit zu binden: endlose Empfehlungen, Shorts und Autoplay. **Social Control** ist eine schlanke Alternative für alle, die YouTube gezielt nutzen möchten.

- Du legst fest, **welche Kanäle** du sehen willst. Alles andere erscheint nicht.
- Du legst ein **Tagesbudget** fest, zum Beispiel 60 Minuten. Vor jeder Sitzung wählst du, wie lange du schauen möchtest.
- Es werden **nur Videos angezeigt, die in deine verbleibende Zeit passen.**

Die App läuft im Browser und lässt sich auf iPhone, Android, Mac und PC wie eine normale App auf dem Home-Bildschirm installieren. Du brauchst weder App Store noch Entwickler-Konto noch Server.

> [!NOTE]
> Social Control ist ein unabhängiges Open-Source-Projekt und steht in keiner Verbindung zu YouTube oder Google.

## Funktionen

| | |
|---|---|
| **Eigene Kanalliste** | Nur Videos von Kanälen, die du hinzufügst. Ganze Listen lassen sich auf einmal einfügen. |
| **Keine Shorts** | Kurzvideos werden zuverlässig ausgeblendet. |
| **Tagesbudget & Sitzungen** | Vor jeder Sitzung wählst du die Dauer. Nicht genutzte Minuten gehen zurück ins Budget. Optional mit Pause zwischen Sitzungen. |
| **Passt in die Restzeit** | Videos, die länger sind als deine verbleibende Zeit, werden nicht angezeigt. Bei angefangenen Videos zählt nur die Restlänge. |
| **„Für dich“ & „Neueste“** | Eine Sortierung, die lokal aus deinem Verhalten lernt, ohne Daten weiterzugeben. Alternativ rein chronologisch. |
| **Suche** | Sofortige Suche in Titeln, Kanälen und Kategorien. Optional eine Online-Suche, die nur deine Kanäle durchsucht. |
| **Kanäle, Playlists, Verlauf** | Kanalübersicht mit allen Videos, eigene Playlists, „Weiterschauen“ mit Fortschrittsbalken. |
| **Kategorien-Filter** | Bestimmte YouTube-Kategorien ausblenden oder nur bestimmte erlauben. |
| **Selbstbindung** | Limits sind nur einmal pro Tag änderbar, Inhalte nur in den ersten 5 Minuten einer Sitzung. Das verhindert spontanes Aufweichen. |
| **9 Farbschemata** | Sechs dunkle und drei helle Designs, jederzeit umschaltbar. |
| **Deine Daten** | Export und Import für den Umzug auf ein anderes Gerät (ohne API-Schlüssel), vollständiges Löschen mit einem Knopf. |

<p align="center">
  <img src="docs/themes.jpg" alt="Die neun Farbschemata" width="100%">
</p>

### So funktioniert das Zeitbudget

1. Du öffnest die App und wählst eine Sitzungsdauer, zum Beispiel 30 Minuten.
2. Diese Zeit wird von deinem Tagesbudget abgezogen. Angezeigt werden nur Videos, die in die Sitzung passen.
3. Beendest du die Sitzung früher, werden die ungenutzten Minuten deinem Budget gutgeschrieben.
4. Ist das Tagesbudget aufgebraucht, ist die App bis zum nächsten Tag gesperrt.

### Grenzen der Selbstbindung

Social Control hilft dir, eigene Vorsätze einzuhalten. Es ist **keine technische Sperre und keine Kindersicherung.** Die Limits lassen sich umgehen, zum Beispiel so:

- Website-Daten oder in der App „Alle Daten löschen“: Danach beginnt alles von vorn, auch das Tagesbudget.
- Ein anderer Browser, ein anderes Gerät oder ein privates Fenster hat eigene Limits.
- Die Uhrzeit des Geräts verstellen.
- YouTube direkt öffnen. Die App kann andere Apps und Websites nicht sperren.

Wer eine verlässliche Sperre braucht, sollte zusätzlich Funktionen des Betriebssystems nutzen, etwa **Bildschirmzeit** (iPhone, Mac) oder **Digital Wellbeing** (Android).

---

## Eigene Version einrichten

Jede Person betreibt ihre **eigene Kopie** der App, mit eigenem YouTube-Zugang. Das dauert etwa 15 Minuten, ist kostenlos und braucht keine Programmierkenntnisse.

**Du brauchst:**
- ein kostenloses [GitHub-Konto](https://github.com/signup),
- ein Google-Konto für den kostenlosen YouTube-API-Schlüssel.

In den folgenden Schritten steht `DEIN-NAME` für deinen GitHub-Benutzernamen.

### Schritt 1: Repository forken

Ein „Fork“ ist deine eigene Kopie dieses Projekts auf GitHub.

1. Melde dich bei GitHub an und öffne diese Seite.
2. Klicke oben rechts auf **Fork**.
3. Wähle dein Konto als **Owner**. Den Namen kannst du beibehalten oder frei ändern, zum Beispiel `social-control`.
4. Klicke auf **Create fork**.

### Schritt 2: GitHub Pages einschalten

GitHub Pages stellt deine Kopie kostenlos als Website bereit.

1. Öffne in deinem Fork **Settings** (Zahnrad oben) → links **Pages**.
2. Wähle unter **Build and deployment** bei **Source** den Eintrag **GitHub Actions**.

### Schritt 3: Website veröffentlichen

1. Öffne in deinem Fork den Reiter **Actions**.
2. GitHub deaktiviert automatische Abläufe in Forks zunächst. Klicke auf **I understand my workflows, go ahead and enable them**.
3. Wähle links **Web-App veröffentlichen** → rechts **Run workflow** → **Run workflow**.
4. Nach ein bis zwei Minuten erscheint ein grüner Haken ✅.

Deine App ist jetzt erreichbar unter:

```
https://DEIN-NAME.github.io/REPOSITORY-NAME/
```

Die genaue Adresse steht auch unter **Settings → Pages**. Ab jetzt wird die Website bei jeder Änderung am Code automatisch neu veröffentlicht.

### Schritt 4: Eigenen YouTube-API-Schlüssel erstellen

Die App ruft Kanal- und Videodaten über die offizielle **YouTube Data API v3** ab. Dafür brauchst du einen eigenen, kostenlosen Schlüssel.

**4.1 Projekt anlegen**
1. Öffne die [Google Cloud Console](https://console.cloud.google.com/) und melde dich an.
2. Klicke oben auf die Projektauswahl → **New project** (Neues Projekt), gib einen Namen ein (z. B. `Social Control`) → **Create**.

**4.2 YouTube Data API aktivieren**
1. Stelle sicher, dass oben dein neues Projekt ausgewählt ist.
2. Öffne das Menü ☰ → **APIs & Services** (APIs und Dienste) → **Library** (Bibliothek).
3. Suche nach **YouTube Data API v3**, öffne sie und klicke auf **Enable** (Aktivieren).

**4.3 Schlüssel erstellen**
1. Öffne **APIs & Services** → **Credentials** (Anmeldedaten).
2. Klicke auf **Create credentials** (Anmeldedaten erstellen) → **API key** (API-Schlüssel).
3. Der Schlüssel wird angezeigt. Lass das Fenster offen oder öffne den Schlüssel danach über die Liste.

**4.4 Schlüssel absichern (wichtig)**

Schränke den Schlüssel so ein, dass er nur auf deiner Website und nur für YouTube funktioniert. Das verhindert den einfachen Missbrauch, falls ihn jemand sieht. Ein vollständiger Schutz ist es nicht: Außerhalb eines Browsers lässt sich die Website-Angabe fälschen. Gib den Schlüssel deshalb nicht weiter und ersetze ihn, wenn er bekannt geworden ist.

1. Klicke in der Liste auf den Namen des Schlüssels.
2. Unter **Application restrictions** (Anwendungseinschränkungen) wähle **Websites** (in manchen Ansichten **HTTP referrers**).
3. Füge diese Adresse hinzu:
   ```
   https://DEIN-NAME.github.io/*
   ```
4. Unter **API restrictions** (API-Einschränkungen) wähle **Restrict key** (Schlüssel einschränken) und hake nur **YouTube Data API v3** an.
5. Klicke auf **Save** (Speichern). Es kann bis zu 5 Minuten dauern, bis die Einschränkungen gelten.

> [!TIP]
> Du musst **kein Zahlungskonto** hinterlegen. Die YouTube Data API ist bis zu einem Kontingent von 10.000 Einheiten pro Tag kostenlos. Für die normale Nutzung reicht das deutlich (siehe [Kosten und Kontingent](#kosten-und-kontingent)).

### Schritt 5: App einrichten

1. Öffne deine Adresse `https://DEIN-NAME.github.io/REPOSITORY-NAME/`, lies die Datenschutzerklärung und stimme zu.
2. Gehe zu **Einstellungen** → **YouTube-Schlüssel**, füge den Schlüssel ein und tippe auf **Speichern**.
3. Unter **Inhalte** fügst du deine Kanäle hinzu. Möglich sind zum Beispiel:
   ```
   @kurzgesagt
   https://www.youtube.com/@3blue1brown
   UCsXVk37bltHxD1rDPwtNM8Q
   ```
   Mehrere Einträge kannst du auf einmal einfügen, getrennt durch Zeilenumbrüche, Leerzeichen oder Kommas.
4. Unter **Limits** legst du dein Tagesbudget fest und speicherst.

### Schritt 6: Auf dem Home-Bildschirm installieren

| Gerät | So geht's |
|---|---|
| **iPhone / iPad** (Safari) | Teilen-Symbol → **Zum Home-Bildschirm** (Add to Home Screen) |
| **Android** (Chrome) | Menü ⋮ → **App installieren** bzw. **Zum Startbildschirm hinzufügen** |
| **Mac** (Safari) | Menü **Ablage** → **Zum Dock hinzufügen** (File → Add to Dock) |
| **Windows / Mac** (Chrome, Edge) | Installations-Symbol rechts in der Adressleiste |

> [!IMPORTANT]
> Jedes Gerät hat einen eigenen Speicher. Kanäle, Playlists und Einstellungen überträgst du mit **Einstellungen → Deine Daten → Exportieren / Importieren**. Nur den API-Schlüssel trägst du auf jedem Gerät neu ein. Auch die iPhone-Home-Bildschirm-App hat einen eigenen Speicher, getrennt von Safari.

> [!TIP]
> Die App wirkt am besten, wenn du die normale YouTube-App nicht mehr nutzt. Auf dem iPhone kannst du sie zum Beispiel über **Bildschirmzeit** einschränken. Wenn du zusätzlich youtube.com im Browser sperrst, prüfe danach, ob Videos in Social Control noch abspielen.

### Schritt 7: Betreiberangaben (nur wenn andere deine Kopie nutzen)

Nutzt du die App nur selbst, kannst du diesen Schritt überspringen.

Bietest du deine Kopie anderen an, trage in der Datei [`src/betreiber.ts`](src/betreiber.ts) Name, Anschrift und E-Mail-Adresse ein. Öffne sie dazu auf GitHub, klicke auf den Stift ✏️, fülle die Felder zwischen den Anführungszeichen aus und klicke auf **Commit changes**. Die Angaben erscheinen in der App unter **Datenschutz**.

> [!WARNING]
> Die Datei ist öffentlich und bleibt auch nach einer Änderung im Verlauf des Repositorys sichtbar. Trage nur ein, was öffentlich sein darf.

Die mitgelieferte Datenschutzerklärung (`src/components/Legal.tsx`) ist eine Vorlage. Prüfe, ob sie auf deinen Einsatz zutrifft.

---

## Aktualisieren

Wenn dieses Projekt neue Funktionen bekommt, kannst du deinen Fork mit einem Klick aktualisieren:

1. Öffne deinen Fork auf GitHub.
2. Klicke über der Dateiliste auf **Sync fork** → **Update branch**.

Die Website wird danach automatisch neu veröffentlicht. Deine Daten auf den Geräten bleiben erhalten.

### Abhängigkeiten aktuell halten

Die mitgelieferte Datei `.github/dependabot.yml` lässt GitHub die verwendeten Bausteine regelmäßig prüfen und Aktualisierungen als Pull Request vorschlagen. Warnungen bei bekannten Schwachstellen schaltest du unter **Settings → Advanced Security** (je nach Ansicht **Code security**) ein: **Dependabot alerts** und **Dependabot security updates**.

In einem Fork kannst du das auch dem Originalprojekt überlassen und einfach regelmäßig **Sync fork** nutzen.

## Kosten und Kontingent

GitHub Pages und die YouTube Data API sind für diesen Zweck kostenlos. Die API zählt Abfragen in „Einheiten“; pro Tag stehen **10.000 Einheiten** zur Verfügung. Das Kontingent wird täglich um Mitternacht pazifischer Zeit zurückgesetzt, in Deutschland also um 9:00 Uhr.

| Aktion | Verbrauch |
|---|---|
| Feed laden (pro Kanal) | ca. 1–2 Einheiten, danach 30 Minuten zwischengespeichert |
| Kanal hinzufügen | 1 Einheit |
| Gespeicherte Titel auffrischen (alle 25 Tage) | 1 Einheit je 50 Videos oder Kanäle |
| Kanalseite öffnen / „Mehr laden“ | ca. 2 Einheiten |
| Lokale Suche | 0 Einheiten (läuft auf dem Gerät) |
| Online-Suche „in deinen Kanälen“ | 100 Einheiten |

Mit 50 Kanälen kannst du den Feed also Dutzende Male am Tag aktualisieren.

## Datenschutz und Sicherheit

- **Kein eigener Server, kein Konto, kein Tracking.** Die App besteht nur aus Dateien, die GitHub Pages ausliefert.
- **Zustimmung zuerst.** Beim ersten Start erklärt die App, was mit den Daten passiert. Vorher wird nichts von YouTube geladen.
- **Gespeichert wird nur im Browser** (localStorage, unverschlüsselt): Einstellungen, API-Schlüssel, Verlauf, Fortschritt, Playlists und Empfehlungsprofil. Im Repository liegt ausschließlich Programmcode, nie ein Schlüssel.
- **An Google gehen** bei Abrufen der API-Schlüssel, die Kennungen der abgefragten Kanäle und Videos, bei der Online-Suche der Suchbegriff und wie bei jeder Verbindung die IP-Adresse. Verlauf, Playlist-Namen und Empfehlungsprofil werden nicht übertragen.
- **Feste Speicherfristen:** Titel, Kanalnamen und Bildadressen von YouTube werden nach 25 Tagen neu geladen und spätestens nach 30 Tagen gelöscht. Übrig bleiben dann nur die Kennungen, damit Playlists erhalten bleiben. Der Verlauf reicht 12 Monate zurück. Die Fristen greifen, sobald die App geöffnet wird.
- **Direkte Verbindungen nur zu Google/YouTube:** zur YouTube Data API (googleapis.com), zum datenschutzfreundlichen Player (youtube-nocookie.com) und zu den Vorschaubildern.
- **Strenge Content-Security-Policy:** Es laufen nur eigene Skripte. Verbindungen, Bilder und eingebettete Inhalte sind auf die genannten Adressen beschränkt.
- **Geprüfte Daten:** Alles, was gespeichert ist oder von YouTube kommt, wird geprüft, bevor es angezeigt wird.
- **Automatische Tests** laufen vor jeder Veröffentlichung. Schlägt einer fehl, bleibt die bisherige Version online.
- **Feste Versionen** aller Abhängigkeiten (`package-lock.json`) und aller GitHub Actions (auf Commit-Hashes fixiert).

In der App findest du unter **Datenschutz** (Fußzeile) eine vollständige Übersicht mit Zweck, Empfängern und Speicherdauer.

> [!WARNING]
> Alle GitHub-Pages-Projekte unter `DEIN-NAME.github.io` teilen sich denselben Browser-Speicher. Veröffentliche unter demselben Konto nur Projekte, denen du vertraust, oder nutze für Social Control ein eigenes GitHub-Konto.

Sicherheitslücken meldest du bitte vertraulich, siehe [SECURITY.md](SECURITY.md).

## Häufige Fragen und Problemlösung

<details>
<summary><strong>Die Website zeigt „404“ oder eine leere Seite.</strong></summary>

- Prüfe unter **Settings → Pages**, ob als Source **GitHub Actions** ausgewählt ist.
- Prüfe unter **Actions**, ob der Ablauf **Web-App veröffentlichen** mit grünem Haken durchgelaufen ist. Starte ihn sonst mit **Run workflow** erneut.
- Nach der ersten Veröffentlichung kann es einige Minuten dauern, bis die Seite erreichbar ist.
</details>

<details>
<summary><strong>„Der API-Schlüssel wurde abgelehnt“ oder Fehler 403.</strong></summary>

- Ist die **YouTube Data API v3** im richtigen Projekt aktiviert (Schritt 4.2)?
- Stimmt die Website-Einschränkung exakt: `https://DEIN-NAME.github.io/*`, mit `https`, Sternchen und deinem Benutzernamen in Kleinbuchstaben?
- Nach dem Speichern der Einschränkungen bis zu 5 Minuten warten.
</details>

<details>
<summary><strong>„Tageskontingent aufgebraucht“.</strong></summary>

Das Kontingent wird täglich um 9:00 Uhr (deutsche Zeit) zurückgesetzt. Die Online-Suche verbraucht mit 100 Einheiten pro Suche am meisten; die lokale Suche ist kostenlos.
</details>

<details>
<summary><strong>Kann ich meine Version mit anderen teilen?</strong></summary>

Technisch ja: Jede Person gibt ihren eigenen Schlüssel ein, und gespeichert wird nur auf ihrem Gerät. Beachte aber, dass jede Änderung an deinem Code sofort für alle gilt und du als Betreiber verantwortlich bist (siehe Schritt 7). Empfehlenswerter ist, dass jede Person mit dieser Anleitung ihren eigenen Fork erstellt. Siehe auch [Rechtliche Hinweise](#rechtliche-hinweise).
</details>

<details>
<summary><strong>Kann die App Werbung ausblenden?</strong></summary>

Nein. Die Richtlinien der YouTube API verbieten es, Werbung im Player zu blockieren oder zu verändern.
</details>

<details>
<summary><strong>Wie lösche ich alle Daten?</strong></summary>

**Einstellungen → Deine Daten → Alle Daten löschen**. Das entfernt alles, was Social Control in diesem Browser gespeichert hat. Den API-Schlüssel kannst du zusätzlich in der Google Cloud Console löschen.
</details>

---

## Für Entwicklerinnen und Entwickler

Gebaut mit [React](https://react.dev), [TypeScript](https://www.typescriptlang.org) und [Vite](https://vite.dev). Voraussetzung ist [Node.js](https://nodejs.org) ab Version 22.18.

```bash
npm ci          # Abhängigkeiten exakt nach package-lock.json installieren
npm run dev     # lokaler Entwicklungsserver
npm test        # automatische Tests (ohne zusätzliche Pakete)
npm run build   # Tests ausführen und fertige App nach dist/ bauen
```

Für die lokale Entwicklung brauchst du einen API-Schlüssel, der zusätzlich `http://localhost:5173/*` erlaubt. Verwende dafür am besten einen separaten Schlüssel.

Die App verwendet relative Pfade und funktioniert deshalb unter jedem Repository-Namen und auch mit einer eigenen Domain.

### Projektstruktur

```
.github/workflows/deploy.yml   Testet, baut und veröffentlicht die App auf GitHub Pages
.github/dependabot.yml         Regelmäßige Prüfung der Abhängigkeiten
public/                        Icons und Web-App-Manifest
docs/                          Bilder für diese README
tests/                         Automatische Tests
src/
├── betreiber.ts               Betreiberangaben (Vorlage zum Ausfüllen)
├── rules.ts                   Regeln: Budget, Sitzungen, Sperren (reine Logik)
├── filter.ts                  Welche Videos angezeigt werden
├── youtube.ts                 Zugriff auf die YouTube Data API v3 (nur öffentliche Daten)
├── recommend.ts               Lokale „Für dich“-Sortierung
├── search.ts                  Lokale Suche
├── library.ts                 Fortschritt, Verlauf, Playlists
├── storage.ts                 Speicherung im Browser, Zustimmung, vollständiges Löschen
├── retention.ts               Speicherfristen: neu laden oder löschen
├── backup.ts                  Export und Import
├── theme.ts, themes.css       Farbschemata
├── styles.css                 Layout und Komponenten
└── components/                Oberfläche (Start, Kanäle, Bibliothek, Player, Einstellungen, Datenschutz)
```

## Rechtliche Hinweise

- Diese App nutzt die **YouTube API Services**. Mit der Nutzung stimmst du den [YouTube-Nutzungsbedingungen](https://www.youtube.com/t/terms) zu. Es gilt die [Datenschutzerklärung von Google](https://www.google.com/policies/privacy).
- Wer eine eigene Version betreibt, ist für deren Betrieb selbst verantwortlich, insbesondere für die Einhaltung der [YouTube API Services Terms of Service](https://developers.google.com/youtube/terms/api-services-terms-of-service) und der [Developer Policies](https://developers.google.com/youtube/terms/developer-policies).
- Machst du deine Version öffentlich für andere zugänglich, können je nach Land weitere Pflichten gelten, in Deutschland zum Beispiel eine Impressumspflicht. Dies ist keine Rechtsberatung.
- YouTube ist eine Marke von Google LLC. Dieses Projekt steht in keiner Verbindung zu Google oder YouTube.

## Entstehung

Dieses Projekt wurde mit [Claude](https://claude.ai) von Anthropic programmiert.

## Lizenz

Veröffentlicht unter der [MIT-Lizenz](LICENSE). Du darfst den Code frei nutzen, verändern und weitergeben, solange der Lizenzhinweis erhalten bleibt.
