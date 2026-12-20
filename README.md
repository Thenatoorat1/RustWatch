# Belt Survivors

Prototyp gry HTML5: wieżyczki jadące po pętli taśmociągu, scalanie jednostek, fale wrogów i karty ulepszeń.
Bez budowania: otwórz `index.html` (najlepiej przez serwer, np. `python3 -m http.server`).

## Struktura
- `js/game.js` – logika i rysowanie
- `js/assets.js` – opcjonalne obrazki z `assets/` (brak pliku = rysunek proceduralny)
- `js/audio.js` – dźwięki syntezowane, nadpisywane plikami `assets/sfx/<nazwa>.mp3`
- `js/scores.js` – lista wyników (lokalna; globalna po wpisaniu `API_URL`)

## Grafika i dźwięk
Pliki PNG w `assets/`: `bg`, `core`, `unit_0..5`, `enemy_0..9`. Sprite'y jednostek rysowane są obrócone w stronę celu (zwróć je w prawo).
Dźwięki MP3 w `assets/sfx/`: `shoot hit boom buy merge wave lose win`.

## Wersje
Numer wersji jest w `js/version.js` (jedno miejsce) i widać go na ekranie startowym. Podbijaj go przy każdej większej zmianie.
