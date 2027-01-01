# Social Control

Eigene Web-App für YouTube: nur ausgewählte Creator, keine Shorts, eigene „Für dich“-Sortierung,
Suche, 9 Farbschemata (6 dunkel, 3 hell), Kanal-Übersicht, Playlists, Weiterschauen und ein Tagesbudget mit frei wählbaren Sitzungen. Läuft auf iPhone und Mac, ohne App Store und ohne Developer Mode.

**Adresse:** https://lupos07.github.io/social-control/

## Aufbau
```
.github/workflows/deploy.yml   baut und veröffentlicht die App bei jedem Hochladen
src/rules.ts                   Regeln, Nutzungen, Sperren (reine Logik)
src/youtube.ts                 offizielle YouTube Data API v3 (nur öffentliche Daten)
src/storage.ts                 lokaler Speicher auf dem Gerät
src/recommend.ts               „Für dich“-Empfehlungen (lernt nur lokal)
src/library.ts                 Fortschritt, Verlauf, Playlists (nur lokal)
src/filter.ts                  alle Regeln an einer Stelle
src/themes.css                 Farbschemata (nur Farben, unter Einstellungen → Darstellung)
src/search.ts                  Suche (lokal auf dem Gerät; optional online nur in deinen Kanälen)
src/components/                Abfrage, Feed + Player, Einstellungen
```

## Regeln
- Tagesbudget (z. B. 180 min). Vor jeder Sitzung wählst du die Dauer, sie geht vom Budget ab.
  Beendest du früher, bleibt der Rest im Budget.
- Limits: 1× pro Tag änderbar, solange sie aktiv sind.
- Inhalte (Shorts, Creator, Kategorien): nur in den ersten 5 Minuten einer Sitzung änderbar.
- Überall gilt: nur Videos, die (bzw. deren Rest) noch in die Sitzung passen.

## Deine Daten
Playlists, Verlauf, Fortschritt, Einstellungen und der API-Schlüssel liegen nur im Speicher des Geräts
(localStorage). Im Repository auf GitHub steht ausschließlich Programmcode.

## Sicherheit
- Kein Server, keine Datensammlung. Einstellungen, Verbrauch und API-Schlüssel bleiben auf dem Gerät.
- Strenge Content-Security-Policy: nur eigene Skripte, Verbindungen nur zu googleapis.com,
  Videos nur über youtube-nocookie.com (abgeschirmter Rahmen). Die Abspielposition kommt per
  postMessage vom Player; angenommen werden nur Zahlen aus genau diesem Player-Fenster.
- Alle gespeicherten und von YouTube gelieferten Daten werden geprüft, bevor sie angezeigt werden.
- Feste Versionen aller Abhängigkeiten (package-lock.json) und aller GitHub-Actions.
