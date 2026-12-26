# Macke

Punktezähler für das Würfelspiel Macke (Zehntausend). Ein Gerät, einer trägt für alle ein.
Zielgeräte: iPhone und iPad, als Web-App auf dem Home-Bildschirm.

## Zusammenarbeit
- Der Besitzer programmiert nicht: auf Deutsch, direkt und ohne Fachjargon erklären.
- Das Repo ist öffentlich: keine privaten Daten, keine Passwörter.

## Spielregeln
- Ziel wählbar, Standard 10.000. Punkte immer in 50er-Schritten. „Macke“ = 0 Punkte im Zug.
- 8.000 bis 8.950 (vorletzte 1.000 vor dem Ziel): Punktestand orange als Warnung.
- Ab genau 9.000 (letzte 1.000): Punktestand rot. Ein Zug zählt nur, wenn er das Ziel erreicht oder überschreitet,
  sonst verfällt er und der Spieler versucht es in der nächsten Runde wieder.
- Spielende wählbar (`mode`): `first` sofort, `round` Runde zu Ende (Standard, meiste Punkte gewinnen),
  `all` alle spielen bis ins Ziel, Fertige setzen aus, Rangliste nach Reihenfolge der Ankunft.
- Wer Letzter wurde, beginnt das nächste Spiel. Die Reihenfolge am Tisch bleibt gleich.
- Spielende: Rangliste und Macke-König (meiste „Macke“-Züge, Gleichstand möglich, verfallene Punkte zählen nicht).

## Technik
- Reines HTML, CSS und JavaScript. Kein Framework, kein Build-Schritt, keine Abhängigkeiten.
- `logic.js`: Spiellogik, ohne Oberfläche. `app.js`: Oberfläche und Speichern (localStorage, Schlüssel `macke`).
- `confetti.js`: Konfetti am Spielende.
- `theme.js`: Hell/Dunkel/Automatisch, lädt vor allem anderen.
- `sw.js`: Offline-Betrieb. Neue Dateien dort in `FILES` eintragen.
- Nur relative Pfade verwenden, die Seite liegt unter `/macke/`.
- Gespeicherte Spielstände müssen nach Änderungen weiter lesbar sein.

## Design
- Apple-Stil: ruhige Flächen ohne Rahmen, Glas-Effekt nur im Menü, Orange nur für die Warnung ab 8.000, Rot nur für ab 9.000, Fehler und Macke.
- Aktueller Spieler groß oben, danach die anderen in Zugreihenfolge. Jeder hat eine eigene Farbe (`data-c` in `style.css`).
- Animationen respektieren „Bewegung reduzieren“. Muss auch auf 320 px Breite passen.

## Befehle
- Tests: `npm test`
- Lokal starten: `python3 -m http.server`

## Veröffentlichung
GitHub Pages, Branch `main`, Ordner `/`. Jeder Push auf `main` geht live, also vorher testen.
