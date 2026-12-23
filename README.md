# Pęknięty Dzwon

Oryginalny hack'n'slash w przeglądarce (Three.js) w stylistyce gier z ery PS1. Roguelite na jednej arenie: fale potworów, boss co 5 fal, dwie klasy, umiejętności składane z węzłów, przedmioty z unikatami i zestawami, trzy miejsca zapisu.

Zagraj online: https://marcinvibe.github.io/pekniety-dzwon-gra/ (klawiatura i mysz)

## Uruchomienie u siebie

    python -m http.server 8791 --directory .

Potem otwórz http://localhost:8791. Three.js i fonty ładują się z CDN, więc potrzebny jest internet.

## Umiejętności

Graf postaci to węzły połączone kablami. Klawisz lub zdarzenie wysyła impuls, umiejętność go odbiera i sama wysyła impulsy przy trafieniu, krytyku, zabiciu i końcu. Wspomagacze wpina się w gniazdo "Wspomaganie", także jeden za drugim. Liczba węzłów i połączeń nie ma limitu. Łańcuch wygasa po 9 ogniwach, a pula impulsów w `skills.js` pilnuje płynności w pętlach.

## Przedmioty, skrzynia i pył

Założone przedmioty zmieniają wygląd postaci. Skrzynia na arenie (F) mieści 60 przedmiotów, osobno dla każdej postaci. Każdy przedmiot można rozłożyć na pył (prawy przycisk), a za pył wylosować nowy.

## Ustawienia

Esc, potem „Ustawienia”, albo przycisk w menu głównym: obraz, kamera i ruch, głośność.

## Pliki

- `js/main.js`: pętla gry, fale, sterowanie, obraz w niskiej rozdzielczości, parametry `TUNE`
- `js/data.js`: klasy, umiejętności, opisy cech, dary
- `js/graph.js`: wspomagacze, węzły logiczne, zasady łączenia
- `js/skills.js`: kompilacja i wykonanie grafu
- `js/editor.js`: edytor węzłów, wybór węzłów, koszty
- `js/nodeart.js`: modele 3D węzłów
- `js/items.js`, `models.js`, `loot.js`: przedmioty, ich modele i ikony, łupy
- `js/outfit.js`: wygląd postaci z założonych przedmiotów i podgląd 3D w ekwipunku
- `js/sound.js`: dźwięki liczone przy starcie i pogłos
- `retro.css`: wygląd interfejsu
- `js/state.js`: postacie, zapis, kod postaci
- `js/hero.js`, `monsters.js`, `fx.js`, `ui.js`, `arena.js`, `world.js`: bohaterowie, potwory, efekty, interfejs, arena
- `js/level.js`: generowane plansze, jeszcze niepodłączone
