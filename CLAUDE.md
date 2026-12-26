# Macke

Punktezähler für das Würfelspiel Macke (Zehntausend). Ein Gerät, einer trägt für alle ein.
Zielgeräte: iPhone und iPad, als Web-App auf dem Home-Bildschirm.

## Zusammenarbeit
- Der Besitzer programmiert nicht: auf Deutsch, direkt und ohne Fachjargon erklären.
- Das Repo ist öffentlich: keine privaten Daten, keine Passwörter.

## Technik
- Reines HTML, CSS und JavaScript. Kein Framework, kein Build-Schritt, keine Abhängigkeiten.
- `logic.js`: Spiellogik, ohne Oberfläche. `app.js`: Oberfläche und Speichern (localStorage, Schlüssel `macke`).
- `sw.js`: Offline-Betrieb. Neue Dateien dort in `FILES` eintragen.
- Nur relative Pfade verwenden, die Seite liegt unter `/macke/`.
- Gespeicherte Spielstände müssen nach Änderungen weiter lesbar sein.

## Befehle
- Tests: `npm test`
- Lokal starten: `python3 -m http.server`

## Veröffentlichung
GitHub Pages, Branch `main`, Ordner `/`. Jeder Push auf `main` geht live, also vorher testen.
