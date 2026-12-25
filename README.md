# Rustwatch

Prototyp gry HTML5 (dawniej Belt Survivors): obrona bazy przed falami zombie i szabrowników. Strażnicy patrolują tor wokół bazy, scalasz ich w mocniejszych, a po każdej fali wybierasz kartę ulepszenia.
Bez budowania: otwórz `index.html` (najlepiej przez serwer, np. `python3 -m http.server`).

## Struktura
- `js/game.js` – logika i rysowanie
- `js/assets.js` – opcjonalne obrazki z `assets/` (brak pliku = rysunek proceduralny)
- `js/audio.js` – dźwięki syntezowane, nadpisywane plikami `assets/sfx/<nazwa>.mp3`
- `js/scores.js` – lista wyników (lokalna; globalna po wpisaniu `API_URL`)

## Grafika i dźwięk
Pliki w `assets/`: `bg.jpg`, `base_0..2.png` (bazy), `unit_0..5.png` (strażnicy), `enemy_0..9.png` (zombie 0-4, szabrownicy 5-8, boss 9). Sprite'y 256x256 z alfą, zwrócone w prawo (gra odbija je w lewo).
Dźwięki MP3 w `assets/sfx/`: `shoot hit boom buy merge wave lose win`.

## Wersje
Numer wersji jest w `js/version.js` (jedno miejsce) i widać go na ekranie startowym. Podbijaj go przy każdej większej zmianie.

## v0.7.0
Barykady (klawisz 7, poza torem, wrogowie je omijają i niszczą, naprawa za złoto), 4 wieżyczki w rogach (dodatkowi strażnicy, +25% zasięgu), płatne ulepszanie strażnika (★1-3) obok kart po fali, większy widok mapy.

## v0.8.0
Nowy ekran startowy i logo w stylu ASHLINE, obiekty z arkuszy konceptu (pojazdy, budynki, skrzynie, ogrodzenia) jako przeszkody omijane przez wrogów, wydeptana ścieżka pod torem patrolu. Obiekty: `assets/obj/`.

## v0.9.0
Muzyka (menu + 2 utwory w grze, `assets/music/`), efekty dźwiękowe (`assets/sfx/`), przycisk głośnika (zapamiętuje wyciszenie). Dźwięki wygenerowane w Magnific.

## v0.9.1
Ścieżka pod torem używa tekstur z Adobe Firefly (assets/path_a.jpg, path_b.jpg).

## v0.10.0
Pathfinding wrogów (siatka + Dijkstra, omijanie przeszkód i barykad), zabijanie zablokowanych wrogów po ok. 5 s, zoom kółkiem myszy / pinch / klawisze +, -, 0, prawy przycisk przesuwa widok, krzewy i drzewa, cienie rzucane, pogoda (deszcz, burza pyłowa, mgła).

## v0.11.0 / v0.12.0
Animacje (nogi wg kierunku trasy, tułów obraca się do celu, odrzut zależny od broni, kołysanie, atak i upadek wrogów). Barykady ze sprite'ów (worki z piaskiem, bariera betonowa) zależnie od kąta, wieżyczki strażnicze z konceptu.

## v0.13.0
Nowa mapa Osada: nierówny tor (wielokąt wygładzony), duża baza z kilku budynków, 18 strażników, kamera bardziej oddalona.

## v0.14.0
Renderer WebGL2 (PixiJS 8, js/vendor/pixi.min.js, js/gl.js): cienie rzucane (miękkie/ostre), pogoda z cząsteczkami (deszcz z błyskawicami, burza pyłowa, mgła), poświata ognisk, winieta. Menu ustawień grafiki (⚙): jakość auto/niska/średnia/wysoka/własna, cienie, pogoda, światła, winieta, cząsteczki, rozdzielczość, limit FPS; zapamiętywane w localStorage, auto obniża jakość przy spadku FPS. Fallback: Canvas 2D, gdy WebGL2 niedostępny.

## v0.14.1
Barykady w 8 kierunkach (klawisz R / przycisk ⟳ nad slotem barykady), nowy sprite pionowy.

## 0.15.0
Barykady: 4 orientacje (poziom, pion, 2 skosy izometryczne) x 3 style (worki, płot, zapora); klawisz R obraca, T zmienia styl. Brakujące widoki poziom/pion czekają na grafiki z Firefly (sprite w assets/wall/{sand,fence,jersey}_{h,v}.png, wczytywane automatycznie).

## 0.16.0
Esc = pauza + menu (suwaki muzyka/efekty, grafika, powrót do menu głównego z potwierdzeniem); ⚙ w grze otwiera to samo menu. Mgła: 2 duże sprity zamiast 8 (1 na niższych jakościach), 2D tańsze.

## 0.16.1
Cache-busting ?v=VERSION dla js/css/grafik (podbijaj w index.html przy każdej wersji).

## 0.16.2
Wydajność: na ekranach Retina ustawienie rozdzielczości mnożyło się przez DPR (średnia = pełny 2x), teraz średnia 0.6, niska 0.5; miękkie cienie rozmywane w pół rozdzielczości. Licznik FPS w ustawieniach grafiki. Brak wycieków obiektów (sprawdzone w teście 5 fal).

## 0.16.3
Dźwięk efektów przez WebAudio (bufory zamiast nowego elementu Audio na każdy strzał), rzadsze dźwięki strzału/trafienia, błysk trafienia przez tint zamiast zmiany blendMode, podpowiedź przy niskim FPS.

## 0.17.0
- Globalna lista wyników (Firebase Firestore, top 10), fallback na listę lokalną.

## 0.16.4
Diagnostyka w ustawieniach grafiki (wrogowie, pociski, fx, obiekty sceny, czas logiki i renderu, preset, res, dpr, pamięć). Tryb Canvas 2D: usunięto ctx.filter (brightness/sepia) przy błysku wroga i uszkodzonej barykadzie, bo wymusza wolne renderowanie programowe.

## 0.25.0
- Nowa wieża: otwarta wieża obserwacyjna (assets/obj/watch.png), strażnik stoi na platformie, na wieży zawsze Snajper. Cena wieży = cena Snajpera + 5 ZŁ.
- Animacje chodzenia i chodzenia ze strzelaniem (8 kierunków) dla Strzelca i Moździerza. Mróz i Piła nadal proceduralni.

## v0.30.0
Mapa „Garnizon”: duży tor z trzema bazami w środku. Bunkier = główna baza (jej zniszczenie kończy grę), Wieża ciśnień i Przyczepa = placówki z własnym życiem (80). Wrogowie idą do najbliższej żywej bazy (wspólne pole przepływu z wielu celów). Po każdej fali żywe placówki dają +12 ZŁ i naprawiają się o 30%; padnięta placówka przestaje dawać bonus (wrogowie przekierowują na pozostałe) i jest tracona do końca gry. Wygrana z żywymi placówkami daje +150 pkt za każdą.

## v0.38.0
Telefon w poziomie: większy interfejs i bliższy widok planszy, ekran wyboru mapy mieści się bez przewijania, opisy przy najechaniu ukryte na urządzeniach dotykowych. Samouczek przy pierwszej grze (kup, scal, barykada, start fali; przycisk Pomiń, zapamiętany w localStorage `rw-tut`). Fala 1 to scenariusz: pięć Pełzaków z lewej, czterech Biegaczy z prawej, trzy Roje z góry i Grubas z dołu.

## v0.38.1
Rzadszy i ciemniejszy las (wrogowie lepiej widoczni), wrogowie pojawiają się w polu widzenia, w pionie bliższy widok planszy, zębatka nie zasłania tytułu, tabliczki strażników na torze tylko przy większym przybliżeniu lub po zaznaczeniu.

## v0.39.0
Pancerny (wróg typu 3) ma animacje z arkuszy: chód i cios pięścią w 8 kierunkach (zombie w policyjnym pancerzu antyzamieszkowym), jak pozostali wrogowie.

## v0.40.0
Pancerny: pełny zestaw animacji. Atak na zmianę cios pięścią i chwyt, zachwianie po trafieniu (nie częściej niż co sekundę) i animowana śmierć w 8 kierunkach zamiast przewracania sprite’a.
