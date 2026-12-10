# Freiraum Trust Sheet

**Version 1.3** · Datei `freiraum.html`
**SHA-256** `17d4786e9fbfc63b2bb7d6e271c85f254bb9268d4dbc347ad51d2d0b635f79d4`

Freiraum zeigt, wo der Speicher deines Mac steckt und was davon weg kann. Dieses Blatt listet jede Zusage von Freiraum und wie du sie selbst prüfst. Jede Aussage kommt mit einem Weg, sie nachzuweisen.

[English version](TRUST.md)

## Die fünf Zusagen

| | Zusage | Wie es gebaut ist | So prüfst du es |
|---|---|---|---|
| 1 | **Liest nur.** | Der Scan führt feste, lesende Befehle aus: `du`, `find`, `stat`, `head`, `md5`, `df`. Übergeben werden nur Ordnerpfade. Ein eingebauter Wächter prüft jeden Befehl vor dem Start gegen eine feste Erlaubnisliste und blockiert alles andere (siehe unten). | Das Protokoll in der App listet jeden Befehl mit Uhrzeit. Im Code: `grep -nE "spawn\(\|exec\(" freiraum.html` zeigt ein `spawn` (in `run`) und die unten gelisteten `exec`-Aufrufe. |
| 2 | **Verschiebt nur, was du bestätigst.** | `trashItem` wird nur aus dem Bestätigungsdialog aufgerufen und nur für Pfade, die `canTrash()` erlaubt. | `grep -n "F.trash(" freiraum.html` zeigt genau einen Aufruf, im Bestätigungs-Handler. Im Protokoll erscheint „Papierkorb“ erst nach deiner Bestätigung. |
| 3 | **Löscht nie endgültig.** | Alles geht in den macOS-Papierkorb und lässt sich zurücklegen. Freiraum leert den Papierkorb nie selbst. | `grep -cE "\.rm\(\|rmdir\(\|unlink\(\|rm -" freiraum.html` ergibt `0`. |
| 4 | **Nichts verlässt deinen Mac.** | Keine Netzwerk-Schnittstellen, keine externen Adressen, die Schrift ist eingebettet. | `grep -cE "fetch\(\|XMLHttpRequest\(\|new WebSocket\|sendBeacon\|EventSource" freiraum.html` ergibt `0`. `grep -oE "https?://[^\"' )]+" freiraum.html` ergibt nichts. |
| 5 | **Offen und nachvollziehbar.** | Eine einzige Datei mit lesbarem Code. | `shasum -a 256 freiraum.html` muss mit der Prüfsumme oben übereinstimmen. |

## Eingebauter Wächter

Jeder Befehl läuft vor dem Start durch die Funktion `guard()`. Sie erlaubt genau:

- `du` mit festen Optionen (`-k -x -d N` oder `-sk`), `md5 -q` und die fünf festen Shell-Skripte in `SCRIPTS`
- `df -k /`, `open` und `open -R` für einen einzelnen Pfad in Anführungszeichen, den Finder-Ausweichweg für den Papierkorb und den Link zu den Systemeinstellungen
- Pfade nur im Benutzerordner, im temporären Ordner oder in `/Applications`, nie mit `..`

Alles andere wird nicht ausgeführt. Es erscheint am Bildschirm und im Protokoll als „Blockiert“. Prüfen: `grep -n "function guardCheck" freiraum.html`.

Der Wächter steckt in derselben Datei wie der übrige Code. Er stoppt Versehen, nicht jemanden, der den Code absichtlich ändert. Dafür gibt es die Prüfsumme: Jede Änderung an der Datei ändert sie.

## Automatischer Test

`tests/` enthält einen Ende-zu-Ende-Test mit 71 Prüfungen. Er simuliert die Desktop-Umgebung von Claude samt der macOS-Datenschutzsperre für den Papierkorb und klickt jede Schaltfläche durch: Scan, Diagramm, Im Finder zeigen, Bestätigungsdialog, In den Papierkorb, Papierkorb öffnen, Protokoll, Sprache, Darstellung, Abbrechen, Neustart und den Wächter (keine Fehlalarme, fremde Befehle blockiert). Ausführen mit `cd tests && npm install && npm test` (braucht Google Chrome).

## Was Freiraum schreibt

Zwei Dateien, sonst nichts:

- `~/Library/Application Support/Freiraum/scan.json`: das letzte Scan-Ergebnis
- `~/Library/Application Support/Freiraum/protokoll.json`: das Protokoll (letzte 2.000 Einträge)

In den Papierkorb verschoben wird nur nach deiner Bestätigung (Zusage 2).

## Alle Befehle, die Freiraum ausführt

| Befehl | Zweck |
|---|---|
| `du -k -x -d N <Ordner>` | Ordnergrößen |
| `du -sk <Pfade>` | Größe einzelner Objekte |
| `find <Ordner> ... -exec stat -f '%z %N'` | Installer in Downloads (`.dmg`, `.pkg`, `.mpkg`, `.xip`) |
| `find <Home> -xdev -type f -size +50M ... \| xargs stat -f ...` | Große Dateien (Größe, letzter Zugriff, letzte Änderung) |
| `find <Home> -maxdepth 4 ... -name '*.photoslibrary' ...` | Fotos- und Lightroom-Mediatheken |
| `find <Tmp> -mindepth 1 -maxdepth 1 -mtime +7 -exec du -sk` | Temporäre Dateien älter als 7 Tage |
| `head -c 4194304 <Datei> \| md5 -q` und `md5 -q <Datei>` | Duplikatprüfung (vergleicht den Dateiinhalt) |
| `df -k /` | Größe und freier Platz der Platte |
| `open "x-apple.systempreferences:..."` | Öffnet die Systemeinstellungen, nur wenn du auf den Button dafür klickst |
| `open <Ordner>` / `open -R <Datei>` | Zeigt einen Ordner oder ein Objekt im Finder, nur wenn du auf „Im Finder zeigen“ oder „Papierkorb öffnen“ klickst |
| `osascript -e 'tell application "Finder" to open trash'` | Ausweichweg für „Papierkorb öffnen“, nur wenn `open` scheitert |

## Gesperrte Orte

Diese Orte kommen nie in den Papierkorb: der Benutzerordner selbst, `Library`, `Library/Caches`, `Library/Application Support`, `Library/Containers`, `Documents`, `Desktop`, `Downloads`, `Pictures`, `Movies`, `Music`, `.Trash`, `Library/CloudStorage`, `Library/Mobile Documents` und alles außerhalb von Benutzerordner und temporärem Ordner.

Cloud-Ordner, Foto-Mediatheken und der Downloads-Ordner als Ganzes lassen sich nur im Finder zeigen. Aus synchronisierten Ordnern kommt nichts in den Papierkorb: Dropbox, Google Drive, OneDrive, Box, `Library/CloudStorage`, `Library/Mobile Documents` sowie `Schreibtisch` und `Dokumente`, wenn sie mit iCloud synchronisieren. Löschen dort würde auch in der Cloud löschen.

## Trust Protocol 1.0, Selbsterklärung

Freiraum 1.1 wurde am 29. November 2026 von seinem Autor Gregor Adam Myszor gegen das Trust Protocol 1.0 geprüft. Das ist eine Selbsterklärung. Eine unabhängige Stelle hat noch nicht geprüft.

**Nachweise: 3 von 5.** Versprechen, Mechanismus und Belege stehen auf diesem Blatt. Nutzer (Vertrauen gemessen mit fünf echten Nutzern) und Fremdprüfung sind offen.

| | Prüfung | Ergebnis | Beleg |
|---|---|---|---|
| 1 | Right and current | besteht | Größen stammen aus `du`, jedes Ergebnis trägt Datum und Uhrzeit des Scans. Ordner, die macOS schützt, sind als fehlend benannt. |
| 2 | Usable and consistent | besteht | 71 Ende-zu-Ende-Prüfungen klicken jede Schaltfläche durch. Ein Fehler erscheint am Ort der Aktion. |
| 3 | Accessible | besteht | axe-core, Regeln WCAG 2 A und AA: 0 Verstöße auf Start- und Ergebnisbild, hell und dunkel. Jedes Bedienelement ist per Tastatur erreichbar. In 1.1 gefunden und behoben: zwei Kontrastwerte, ein Diagramm ohne Namen. |
| 4 | Fast | besteht | Die Datei lädt in etwa 0,1 s. Der Scan dauert eine bis fünf Minuten, sagt das vorher, zeigt den Fortschritt und lässt sich abbrechen. |
| 5 | Says what it does not know | besteht | "Mögliche Duplikate", "meist", Beispieldaten als Beispieldaten gekennzeichnet, geschützte Ordner gezählt und benannt. |
| 6 | Open about itself | besteht | Autor und Kontakt in der Fußzeile, kostenlos, Grenzen in der App und unten, Version und Änderungen auf diesem Blatt. Freiraum enthält kein KI-Modell. |
| 7 | The right technology for the job | besteht | Feste Befehle und feste Regeln, dieselbe Platte ergibt dasselbe Ergebnis. Was geht, entscheidest du. |
| 8 | Secure, and the data stays yours | besteht | Zusagen 1 und 4. Zwei lokale Dateien, sonst nichts. |
| 9 | Control and a way back | besteht | Alles geht in den Papierkorb und lässt sich zurücklegen, der Scan lässt sich abbrechen, jede Aktion fragt vorher. Kontakt: mail@gregoradammyszor.com. |
| 10 | Fair by design | besteht | Kein Konto, kein Upgrade, nichts vorausgewählt, kein Zeitdruck. "Abbrechen" steht im Bestätigungsdialog an erster Stelle. |
| 11 | Harm scan | besteht | Siehe Liste unten, Stand 29. November 2026. |

### Harm Scan

Baut auf dem Do No Harm framework for design von Designit auf. Verantwortlich für jede Maßnahme: Gregor Adam Myszor.

| Wen | Schlimmster Fall | Schwere, Wahrscheinlichkeit | Maßnahme |
|---|---|---|---|
| Dich | Eine Datei, die du noch brauchst, landet im Papierkorb und der Papierkorb wird geleert. | kritisch, unwahrscheinlich | Nur Papierkorb, Freiraum leert ihn nie, Größe und Pfad vor jeder Aktion, eigene Ordner gesperrt. |
| Dich | Du verlässt dich auf "sicher löschbar" und eine App verliert Daten. | mittel, unwahrscheinlich | Die sichere Gruppe enthält nur Caches und Installer. Jeder Eintrag sagt warum, und dass die App vorher zu beenden ist. |
| Andere | Ein geteilter Cloud-Ordner wird gelöscht und verschwindet für alle. | kritisch, unwahrscheinlich | Cloud-Ordner sind gesperrt. Sie lassen sich nur im Finder zeigen. |
| Andere | Jemand gibt eine veränderte Kopie weiter, die mehr tut als dieses Blatt sagt. | kritisch, unwahrscheinlich | Prüfsumme auf diesem Blatt, eine lesbare Datei, das Protokoll jedes Befehls. |
| Umfeld | Menschen gewöhnen sich daran, kleinen Werkzeugen "vollen Zugriff" zu geben. | mittel, wahrscheinlich | Die Grenze steht in der App. Wächter und Protokoll zeigen, was wirklich genutzt wurde. |
| Umwelt | Nichts gefunden. Freiraum läuft lokal und nutzt keinen Server. | gering | Mit jeder Version erneut angesehen. |

Kein Risiko ist zugleich kritisch und wahrscheinlich.

## Grenzen, offen gesagt

- Die Abfrage „Vollzugriff“ kommt von Claude und erlaubt technisch mehr, als Freiraum nutzt. Was Freiraum tatsächlich tut, steht oben und im Protokoll der App.
- Freiraum läuft innerhalb der Claude Desktop-App. Freiraum selbst sendet nichts. Den eigenen Netzwerkverkehr der Claude-App steuert Freiraum nicht.
- Die Barrierefreiheit ist mit einem Prüfwerkzeug und per Tastatur getestet, noch nicht von einem Menschen mit Screenreader.
- Die elf Prüfungen hat der Autor gemacht, keine unabhängige Stelle.
- Eine unabhängige Prüfung des Codes steht noch aus. Sobald sie erfolgt ist, stehen Prüfer, Datum und Befund hier.
- Die Prüfsumme gilt nur für Version 1.3. Jede neue Version bekommt eine neue.

## Voraussetzungen

Ein Mac mit der Claude Desktop-App und ein Claude-Konto. Freiraum wird aus Claude als App installiert („Als App installieren“). Im Browser zeigt es nur Beispieldaten.

## Änderungen

- **1.3, 10. Dezember 2026.** Korrekturen aus der ersten Prüfung von außen: Aus synchronisierten Ordnern kommt nichts in den Papierkorb, auch nicht aus iCloud-Schreibtisch und -Dokumenten. Das Original eines Duplikats erscheint nicht mehr zusätzlich als Video oder als alte Datei. Der Testordner liegt jetzt im Repository, 71 Prüfungen. Die App sagt, dass die elf Prüfungen mit 1.1 liefen.
- **1.2, 10. Dezember 2026.** Die Vertrauensleiter in der App zeigt nur noch die drei erreichten Nachweise. Die zwei offenen stehen weiter auf diesem Blatt. Die Prüfungen oben liefen auf 1.1, 1.2 ändert nur die Anzeige. Keine Änderung am Scan oder am Papierkorb.
- **1.1, 29. November 2026.** Neues Zeichen (Trust Protocol 1.0, Selbsterklärung, fünf Nachweise). Elf Prüfungen und Harm Scan auf diesem Blatt. Mehr Kontrast für graue Schrift, das Diagramm hat einen Namen für Screenreader, Autor und Kontakt in der Fußzeile. Keine Änderung am Scan oder am Papierkorb.
- **1.0, 28. November 2026.** Erste Fassung.

## Problem melden

Etwas widerspricht diesem Blatt? Schreib an mail@gregoradammyszor.com. Eine gebrochene Zusage ist ein Fehler mit höchster Priorität.

Gregor Adam Myszor · gregoradammyszor.com