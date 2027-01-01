# Sicherheitsrichtlinie

## Sicherheitslücken melden

Bitte melde Sicherheitslücken **nicht** als öffentliches Issue, sondern vertraulich:

1. Öffne in diesem Repository den Reiter **Security**.
2. Klicke auf **Report a vulnerability**.
3. Beschreibe das Problem und, wenn möglich, wie es sich nachvollziehen lässt.

Meldungen werden so schnell wie möglich geprüft. Nach der Behebung wird die Lücke, falls gewünscht mit Nennung der meldenden Person, veröffentlicht.

## Umfang

Relevant sind insbesondere:

- Wege, gespeicherte Daten (z. B. den API-Schlüssel) aus der App auszulesen oder an Dritte zu senden,
- Umgehungen der Content-Security-Policy,
- das Einschleusen von Code über Daten der YouTube-API oder über den Browser-Speicher,
- Schwachstellen im Build- oder Veröffentlichungsablauf.

Nicht als Sicherheitslücke gilt, dass eine Person mit Zugriff auf das eigene, entsperrte Gerät die Limits umgehen kann, etwa durch Löschen der Website-Daten. Die App ist ein Werkzeug zur Selbstbindung, keine Kindersicherung (siehe „Grenzen der Selbstbindung“ in der README).

## Hinweise für Betreiber eigener Versionen

- Schränke deinen API-Schlüssel in der Google Cloud Console immer auf deine Website (`https://DEIN-NAME.github.io/*`) und auf die **YouTube Data API v3** ein.
- Lege niemals einen API-Schlüssel im Repository ab. Die App speichert ihn nur im Browser und sendet ihn nur an Google. Ist er bekannt geworden, lösche ihn in der Google Cloud Console und erstelle einen neuen.
- Aktualisiere deinen Fork regelmäßig über **Sync fork**.
- Veröffentliche unter derselben Adresse (`DEIN-NAME.github.io`) nur Projekte, denen du vertraust. Sie teilen sich den Browser-Speicher.
