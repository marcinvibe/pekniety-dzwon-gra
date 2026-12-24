# Pęknięty Dzwon

Oryginalny hack'n'slash w przeglądarce (Three.js) w stylistyce gier z ery PS1. Roguelite na generowanych planszach: wybór bramy, boss co 5 plansz, dwie klasy, umiejętności składane z węzłów, przedmioty z unikatami i zestawami, trzy miejsca zapisu.

Zagraj online: https://marcinvibe.github.io/pekniety-dzwon-gra/ (klawiatura i mysz)

## Uruchomienie u siebie

    python -m http.server 8791 --directory .

Potem otwórz http://localhost:8791. Three.js i fonty ładują się z CDN, więc potrzebny jest internet.

## Plansze i bramy

Każda plansza to wylosowana mapa z celem: przebić się do bramy, obronić dzwon, zniszczyć trzy piece, przetrwać 60 sekund, dopaść skarbnika, rozpalić trzy znicze, odprowadzić wózek, upolować trzy cele albo zebrać odłamki. Po osiągnięciu celu otwierają się trzy bramy. Każda pokazuje następny cel, utrudnienia i nagrodę, a im trudniej, tym lepsza nagroda. Nieudana obrona dzwonu lub wózka albo nieudany pościg zabiera tylko nagrodę. Mapa i strzałka prowadzą do celu. Ziarno planszy jest w zapisie.

## Umiejętności

Graf postaci to węzły połączone kablami. Klawisz lub zdarzenie wysyła impuls, umiejętność go odbiera i sama wysyła impulsy przy trafieniu, krytyku, zabiciu i końcu. Wspomagacze wpina się w gniazdo "Wspomaganie", także jeden za drugim. Liczba węzłów i połączeń nie ma limitu. Łańcuch wygasa po 9 ogniwach, a pula impulsów w `skills.js` pilnuje płynności w pętlach.

Tagi (Pocisk, Skoki, Obszar itd.) mówią, które wspomagacze działają na umiejętność. Reguły są na końcu `graph.js` i muszą zgadzać się z tym, co forma umiejętności czyta w `skills.js`.

Unikalne węzły rzadko wypadają z potworów, bossów i skrzyń. W układzie można użyć tylu, ile się znalazło (`S.nodes`).

## Przedmioty, skrzynia i pył

Założone przedmioty zmieniają wygląd postaci. Skrzynia na początku każdej planszy (F) mieści 60 przedmiotów, osobno dla każdej postaci. Każdy przedmiot można rozłożyć na pył (prawy przycisk), a za pył wylosować nowy. Wyszukiwarka czyta nazwy i opisy.

Zakładka Kolekcja ma stałe miejsce na każdy unikat i część zestawu, z postępem zbierania (`S.vault`, `S.found`). Cały zestaw daje efekt wokół postaci (`fx` w `SETS`, rysuje go `aura.js`).

## Ustawienia

Esc, potem „Ustawienia”, albo przycisk w menu głównym: obraz, kamera i ruch, głośność.

## Pliki

- `js/main.js`: pętla gry, przejścia między planszami, sterowanie, obraz w niskiej rozdzielczości, parametry `TUNE`
- `js/data.js`: klasy, umiejętności, opisy cech, dary, cele, utrudnienia i nagrody
- `js/graph.js`: wspomagacze, węzły logiczne, zasady łączenia
- `js/skills.js`: kompilacja i wykonanie grafu
- `js/editor.js`: edytor węzłów, wybór węzłów, koszty
- `js/nodeart.js`: modele 3D węzłów
- `js/items.js`, `models.js`, `loot.js`: przedmioty, ich modele i ikony, łupy
- `js/outfit.js`: wygląd postaci z założonych przedmiotów i podgląd 3D w ekwipunku
- `js/aura.js`: efekty za cały zestaw
- `js/sound.js`: dźwięki liczone przy starcie i pogłos
- `retro.css`: wygląd interfejsu
- `js/state.js`: postacie, zapis, kod postaci
- `js/hero.js`, `monsters.js`, `fx.js`, `ui.js`, `arena.js`, `world.js`: bohaterowie, potwory, efekty, interfejs, arena
- `js/stage.js`: zawartość plansz, cele, bramy; `world.js` generuje mapę, `arena.js` to tło menu
