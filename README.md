# Social Control

Eigene Web-App für YouTube und Instagram: nur ausgewählte Creator, keine Shorts, kein Algorithmus-Feed,
begrenzte Nutzungen mit Abfrage vor jedem Öffnen. Läuft auf iPhone und Mac, ohne App Store und ohne Developer Mode.

**Adresse:** https://lupos07.github.io/social-control/

## Aufbau
```
.github/workflows/deploy.yml   baut und veröffentlicht die App bei jedem Hochladen
src/rules.ts                   Regeln, Nutzungen, Sperren (reine Logik)
src/youtube.ts                 offizielle YouTube Data API v3 (nur öffentliche Daten)
src/storage.ts                 lokaler Speicher auf dem Gerät
src/components/                Abfrage, Feed + Player, Instagram, Einstellungen
```

## Regeln
- Vor jeder Nutzung: „Ja, nutzen“ (verbraucht 1 Nutzung, dann Dauer wählen) oder „Nein, verlassen“.
- Limits: 1× pro Tag änderbar, solange sie aktiv sind.
- Inhalte (Shorts, Creator, Kategorien, Instagram-Accounts): nur in den ersten 5 Minuten einer Nutzung änderbar.
  Tipp: Inhalte zuerst einrichten, dann die Limits einschalten.

## Sicherheit
- Kein Server, keine Datensammlung. Einstellungen, Verbrauch und API-Schlüssel bleiben auf dem Gerät.
- Strenge Content-Security-Policy: nur eigene Skripte, Verbindungen nur zu googleapis.com,
  Videos nur über youtube-nocookie.com (abgeschirmter Rahmen).
- Alle gespeicherten und von YouTube gelieferten Daten werden geprüft, bevor sie angezeigt werden.
- Feste Versionen aller Abhängigkeiten (package-lock.json) und aller GitHub-Actions.
