<p align="center">
  <img src="public/icon-192.png" width="96" height="96" alt="Social Control Logo">
</p>

<h1 align="center">Social Control</h1>

<p align="center">
  <strong>YouTube bewusst nutzen: nur ausgewählte Kanäle, keine Shorts, ein festes Tagesbudget.</strong><br>
  Eine Web-App ohne Server, ohne Konto und ohne Tracking. Alle Daten bleiben auf deinem Gerät.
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

<p align="center">
  <img src="docs/themes.jpg" alt="Die neun Farbschemata" width="100%">
</p>

### So funktioniert das Zeitbudget

1. Du öffnest die App und wählst eine Sitzungsdauer, zum Beispiel 30 Minuten.
2. Diese Zeit wird von deinem Tagesbudget abgezogen. Angezeigt werden nur Videos, die in die Sitzung passen.
3. Beendest du die Sitzung früher, werden die ungenutzten Minuten deinem Budget gutgeschrieben.
4. Ist das Tagesbudget aufgebraucht, ist die App bis zum nächsten Tag gesperrt.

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

Schränke den Schlüssel so ein, dass er nur auf deiner Website und nur für YouTube funktioniert. Selbst wenn ihn jemand sieht, ist er dann für andere wertlos.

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

1. Öffne deine Adresse `https://DEIN-NAME.github.io/REPOSITORY-NAME/`.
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
> Jedes Gerät hat einen eigenen Speicher. Schlüssel, Kanäle und Einstellungen musst du auf jedem Gerät einmal eintragen. Auch die iPhone-Home-Bildschirm-App hat einen eigenen Speicher, getrennt von Safari.

> [!TIP]
> Die App wirkt am besten, wenn du die normale YouTube-App nicht mehr nutzt. Auf dem iPhone kannst du sie zum Beispiel über **Bildschirmzeit** einschränken. Wenn du zusätzlich youtube.com im Browser sperrst, prüfe danach, ob Videos in Social Control noch abspielen.

---

## Aktualisieren

Wenn dieses Projekt neue Funktionen bekommt, kannst du deinen Fork mit einem Klick aktualisieren:

1. Öffne deinen Fork auf GitHub.
2. Klicke über der Dateiliste auf **Sync fork** → **Update branch**.

Die Website wird danach automatisch neu veröffentlicht. Deine Daten auf den Geräten bleiben erhalten.

## Kosten und Kontingent

GitHub Pages und die YouTube Data API sind für diesen Zweck kostenlos. Die API zählt Abfragen in „Einheiten“; pro Tag stehen **10.000 Einheiten** zur Verfügung. Das Kontingent wird täglich um Mitternacht pazifischer Zeit zurückgesetzt, in Deutschland also um 9:00 Uhr.

| Aktion | Verbrauch |
|---|---|
| Feed laden (pro Kanal) | ca. 1–2 Einheiten, danach 30 Minuten zwischengespeichert |
| Kanal hinzufügen | 1 Einheit |
| Kanalseite öffnen / „Mehr laden“ | ca. 2 Einheiten |
| Lokale Suche | 0 Einheiten (läuft auf dem Gerät) |
| Online-Suche „in deinen Kanälen“ | 100 Einheiten |

Mit 50 Kanälen kannst du den Feed also Dutzende Male am Tag aktualisieren.

## Datenschutz und Sicherheit

- **Kein Server, kein Konto, kein Tracking.** Die App besteht nur aus Dateien, die GitHub Pages ausliefert.
- **Alle persönlichen Daten bleiben im Browser** (localStorage): Einstellungen, API-Schlüssel, Verlauf, Fortschritt, Playlists und Empfehlungsprofil. Im Repository liegt ausschließlich Programmcode, nie ein Schlüssel.
- **Direkte Verbindungen nur zu Google/YouTube:** zur YouTube Data API (googleapis.com), zum datenschutzfreundlichen Player (youtube-nocookie.com) und zu den Vorschaubildern.
- **Strenge Content-Security-Policy:** Es laufen nur eigene Skripte. Verbindungen, Bilder und eingebettete Inhalte sind auf die genannten Adressen beschränkt.
- **Geprüfte Daten:** Alles, was gespeichert ist oder von YouTube kommt, wird geprüft, bevor es angezeigt wird.
- **Feste Versionen** aller Abhängigkeiten (`package-lock.json`) und aller GitHub Actions (auf Commit-Hashes fixiert).

In der App findest du unter **Datenschutz** (Fußzeile) eine vollständige Übersicht.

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

Technisch ja: Jede Person gibt ihren eigenen Schlüssel ein, und alle Daten bleiben auf ihrem Gerät. Beachte aber, dass jede Änderung an deinem Code sofort für alle gilt. Empfehlenswerter ist, dass jede Person mit dieser Anleitung ihren eigenen Fork erstellt. Siehe auch [Rechtliche Hinweise](#rechtliche-hinweise).
</details>

<details>
<summary><strong>Kann die App Werbung ausblenden?</strong></summary>

Nein. Die Richtlinien der YouTube API verbieten es, Werbung im Player zu blockieren oder zu verändern.
</details>

<details>
<summary><strong>Wie lösche ich alle Daten?</strong></summary>

Entferne die Website-Daten der Seite in den Browser-Einstellungen oder lösche die App vom Home-Bildschirm. Den API-Schlüssel kannst du zusätzlich in der Google Cloud Console löschen.
</details>

---

## Für Entwicklerinnen und Entwickler

Gebaut mit [React](https://react.dev), [TypeScript](https://www.typescriptlang.org) und [Vite](https://vite.dev). Voraussetzung ist [Node.js](https://nodejs.org) ab Version 22.

```bash
npm ci          # Abhängigkeiten exakt nach package-lock.json installieren
npm run dev     # lokaler Entwicklungsserver
npm run build   # fertige App nach dist/ bauen
```

Für die lokale Entwicklung brauchst du einen API-Schlüssel, der zusätzlich `http://localhost:5173/*` erlaubt. Verwende dafür am besten einen separaten Schlüssel.

Die App verwendet relative Pfade und funktioniert deshalb unter jedem Repository-Namen und auch mit einer eigenen Domain.

### Projektstruktur

```
.github/workflows/deploy.yml   Baut und veröffentlicht die App auf GitHub Pages
public/                        Icons und Web-App-Manifest
docs/                          Bilder für diese README
src/
├── rules.ts                   Regeln: Budget, Sitzungen, Sperren (reine Logik)
├── filter.ts                  Welche Videos angezeigt werden
├── youtube.ts                 Zugriff auf die YouTube Data API v3 (nur öffentliche Daten)
├── recommend.ts               Lokale „Für dich“-Sortierung
├── search.ts                  Lokale Suche
├── library.ts                 Fortschritt, Verlauf, Playlists
├── storage.ts                 Speicherung im Browser, mit Prüfung beim Laden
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
