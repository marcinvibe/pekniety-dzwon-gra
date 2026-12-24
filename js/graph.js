import { SKILLS, CLS } from './data.js';
// Wspomagacze: nazwa, grupa, cechy, dodatkowy koszt w %
export const SUP = {
  multi: ['Rój', 'Pociski', { proj: 2, more: -25 }, 25], ring: ['Wieniec', 'Pociski', { ring: 1, proj: 5, more: -40 }, 35], back: ['Tylna straż', 'Pociski', { back: 1, more: -10 }, 20], pierce: ['Szydło', 'Pociski', { pierce: 3 }, 12], jump: ['Skoczek', 'Pociski', { chain: 2, more: -15 }, 18], fork: ['Widelec', 'Pociski', { fork: 1 }, 15], split: ['Szrapnel', 'Pociski', { split: 5 }, 20], ret: ['Bumerang', 'Pociski', { ret: 1 }, 15], homing: ['Nos tropiciela', 'Pociski', { homing: 1 }, 10], fast: ['Proca', 'Pociski', { speed: 45, dmg: 10 }, 8], slow: ['Melasa', 'Pociski', { speed: -45, more: 28 }, 12], wave: ['Lecące ostrza', 'Pociski', { wave: 2 }, 18],
  echo: ['Echo', 'Powtórzenia', { echo: 1, more: -15 }, 30], echo3: ['Karylion', 'Powtórzenia', { echo: 3, more: -45 }, 50], delay: ['Lont', 'Powtórzenia', { delay: .8, more: 45 }, 10], cursor: ['Daleka ręka', 'Powtórzenia', { cursor: 1 }, 15], long: ['Długi knot', 'Powtórzenia', { dur: 2 }, 12], quick: ['Sprężyna', 'Powtórzenia', { cd: 35, more: -8 }, 12],
  area: ['Szeroki gest', 'Obszar', { area: 40, more: -8 }, 15], focus: ['Soczewka', 'Obszar', { area: -40, more: 38 }, 12], reach: ['Długie ramię', 'Obszar', { range: 45 }, 8], ground: ['Rozlany żar', 'Obszar', { ground: 35 }, 18], blast: ['Ładunek', 'Obszar', { blast: 90 }, 22], pull: ['Magnes', 'Obszar', { pull: 1 }, 10],
  burn: ['Podpałka', 'Rany', { burn: 45 }, 12], bleed: ['Zadzior', 'Rany', { bleed: 50 }, 12], freeze: ['Mroźny dotyk', 'Rany', { freeze: .7 }, 18], chill: ['Przeciąg', 'Rany', { chill: 2 }, 6], stun: ['Obuch', 'Rany', { stun: .5 }, 14], knock: ['Kopniak', 'Rany', { knock: 9 }, 5], corpse: ['Zła krew', 'Rany', { corpse: 20 }, 20],
  power: ['Docisk', 'Moc', { more: 30 }, 22], raw: ['Ostrzałka', 'Moc', { dmg: 45 }, 14], crit: ['Igła', 'Moc', { crit: 14 }, 14], critd: ['Rozłupnik', 'Moc', { critd: 60 }, 12], exec: ['Kat', 'Moc', { exec: 60 }, 14], first: ['Pierwszy cios', 'Moc', { first: 70 }, 12], big: ['Łowca olbrzymów', 'Moc', { big: 40 }, 14], shatter: ['Kruszarka', 'Moc', { shatter: 60 }, 12], wild: ['Kości do gry', 'Moc', { wild: 1 }, 8], greedy: ['Chciwy piec', 'Moc', { more: 70 }, 90],
  leech: ['Pijawka', 'Przetrwanie', { heal: 1 }, 14], refund: ['Odzysk', 'Zasoby', { manaHit: 1 }, 0], shield: ['Płaszcz iskier', 'Przetrwanie', { shield: 2 }, 14], thrift: ['Oszczędność', 'Zasoby', { cost: -35, more: -10 }, 0], reap: ['Żniwo', 'Zasoby', { manaKill: 4 }, 6], glint: ['Iskra zwrotna', 'Zasoby', { manaCrit: 3 }, 6], luck: ['Łut szczęścia', 'Zasoby', { free: 20 }, 0], spring: ['Źródełko', 'Zasoby', { surge: 4 }, 0], blood: ['Krwawy podatek', 'Zasoby', { blood: 1, more: 12 }, 0], bank: ['Skarbonka', 'Zasoby', { manaHit: 2, manaKill: 3, more: -22 }, 0],
  toFire: ['Przekuj w ogień', 'Żywioł', { el: 'ogień', burn: 15 }, 8], toCold: ['Przekuj w zimno', 'Żywioł', { el: 'zimno', chill: 1 }, 8], toStorm: ['Przekuj w burzę', 'Żywioł', { el: 'burza', crit: 5 }, 8], toPhys: ['Przekuj w stal', 'Żywioł', { el: 'fizyczne', bleed: 15 }, 8],
  // Unikalne: tylko z lupow, uzyjesz tylu, ile masz
  uTwin: ['Dusza Dzwonu', 'Unikalne', { echo: 2 }, 20], uSun: ['Drugie Słońce', 'Unikalne', { area: 60, more: 25, blast: 120 }, 25], uHydra: ['Hydra', 'Unikalne', { proj: 4, homing: 1 }, 25], uWell: ['Studnia bez Dna', 'Unikalne', { free: 50, surge: 6 }, 0], uFang: ['Srebrny Kieł', 'Unikalne', { heal: 3, manaHit: 2, shield: 3 }, 10], uTrio: ['Serce Trzech Pieców', 'Unikalne', { burn: 60, freeze: .8, stun: .5, more: 15 }, 20],
};
// Wezly logiczne przepuszczaja i zmieniaja impuls
export const LOGIC = { chance: ['Rzut monetą', 'Przepuszcza co drugi impuls, losowo.'], third: ['Co trzeci', 'Przepuszcza każdy trzeci impuls.'], wait: ['Zwłoka', 'Przekazuje impuls po 0,5 s.'], twice: ['Podwajacz', 'Wysyła impuls dwa razy.'], random: ['Rozdzielnia', 'Wysyła impuls jednym losowym kablem.'], once: ['Bezpiecznik', 'Przepuszcza najwyżej jeden impuls na sekundę.'], amp: ['Wzmacniacz', 'Impuls działa o 25% mocniej.'], near: ['Celownik', 'Kieruje impuls na najbliższego wroga.'], home: ['Powrót', 'Przenosi impuls do Twojej postaci.'], turn: ['Zwrotnica', 'Odwraca kierunek impulsu.'], spot: ['Wskaźnik', 'Przenosi impuls w miejsce kursora.'], well: ['Studnia', 'Oddaje 3 many lub gniewu, najwyżej dwa razy na sekundę. Impuls idzie dalej.'], spend: ['Przelew', 'Zabiera 5 many lub gniewu, a impuls działa o 40% mocniej.'],
  uTen: ['Dziesiąty Takt', 'Co dziesiąty impuls odpala za darmo wszystkie Twoje klawisze.'], uSplit: ['Rozszczepiacz', 'Wysyła impuls trzy razy, wachlarzem.'], uLoop: ['Perpetuum', 'Odnawia pełną siłę impulsu i licznik ogniw, najwyżej raz na 1,5 s.'], uStar: ['Gwiazda Przewodnia', 'Wysyła impuls osobno na cztery najbliższe cele.'] };
export const UNODES = [...Object.keys(SUP).filter(k => SUP[k][1] === 'Unikalne').map(k => 'sup:' + k), 'logic:uTen', 'logic:uSplit', 'logic:uLoop', 'logic:uStar'];
export const SRC = { dash: ['Po zrywie', 'Impuls po każdym zrywie.'], hurt: ['Po otrzymaniu ciosu', 'Impuls, gdy coś Cię zrani.'], tick: ['Co 3 sekundy', 'Stały impuls w trakcie walki.'], kill: ['Po zabiciu', 'Impuls w miejscu zabitego wroga.'], low: ['Mało życia', 'Impuls co 2 s, gdy masz poniżej 35% życia.'], flask: ['Po miksturze', 'Impuls po wypiciu mikstury.'], full: ['Pełny pasek', 'Impuls co 2 s, gdy masz pełną manę lub gniew.'], empty: ['Pusty pasek', 'Impuls co 2 s, gdy masz poniżej 25% many lub gniewu.'] };
export const KEYS = { ppm: 'Prawy przycisk', KeyQ: 'Q', KeyE: 'E', KeyR: 'R', KeyZ: 'Z', KeyX: 'X', KeyC: 'C', KeyV: 'V', Digit2: '2', Digit3: '3', Digit4: '4' };
export const EVENTS = { hit: 'Trafienie', crit: 'Krytyk', kill: 'Zabicie', end: 'Koniec' };
// Typ wezla to "rodzaj:id"; gniazda: cast = impuls, mod = wspomaganie
export function info(type) {
  const [k, id] = type.split(':');
  if (k === 'key' && KEYS[id]) return { k, id, n: KEYS[id], in: [], out: ['cast'], d: 'Naciśnij, żeby uruchomić podłączone węzły.' };
  if (k === 'src' && SRC[id]) return { k, id, n: SRC[id][0], in: [], out: ['cast'], d: SRC[id][1] };
  if (k === 'logic' && LOGIC[id]) return { k, id, n: LOGIC[id][0], in: ['cast'], out: ['cast'], d: LOGIC[id][1] };
  if (k === 'sup' && Object.hasOwn(SUP, id)) return { k, id, n: SUP[id][0], in: ['mod'], out: ['mod'], g: SUP[id][1] };
  if (k === 'skill' && Object.hasOwn(SKILLS, id)) return { k, id, n: SKILLS[id].n, in: ['cast', 'mod'], out: Object.keys(EVENTS), d: SKILLS[id].d };
  return null;
}
const kindOf = p => p === 'mod' ? 'mod' : 'cast';
export function canWire(g, [a, p, b, q]) {
  const A = g.nodes.find(n => n.id === a), B = g.nodes.find(n => n.id === b); if (!A || !B || a === b && kindOf(p) === 'mod') return false;
  return info(A.type).out.includes(p) && info(B.type).in.includes(q) && kindOf(p) === q && !g.wires.some(w => w[0] === a && w[1] === p && w[2] === b && w[3] === q);
}
export function starter(cls) {
  const N = [], W = []; const add = (type, x, y) => { N.push({ id: N.length + 1, type, x, y, lv: 1 }); return N.length; }, list = cls === 'war' ? ['slash', 'quake', 'spin', 'anchor'] : ['fire', 'nova', 'chain', 'rain'];
  ['ppm', 'KeyQ', 'KeyE', 'KeyR'].forEach((k, i) => { const a = add('key:' + k, 0, i * 210), b = add('skill:' + list[i], 520, i * 210); W.push([a, 'cast', b, 'cast']); });
  W.push([add(cls === 'war' ? 'sup:bleed' : 'sup:burn', 250, 110), 'mod', 2, 'mod']); return { nodes: N, wires: W };
}
export function cleanGraph(o, cls, own = {}) {
  if (!o || !Array.isArray(o.nodes) || !Array.isArray(o.wires)) return starter(cls); const g = { nodes: [], wires: [] }, ids = new Set(), cnt = {}, num = v => Number.isFinite(v) ? Math.round(v) : 0;
  for (const n of o.nodes) { const f = typeof n?.type === 'string' && info(n.type); if (!f || !Number.isInteger(n.id) || ids.has(n.id) || f.k === 'skill' && !CLS[cls].skills.includes(f.id) || UNODES.includes(n.type) && (cnt[n.type] = (cnt[n.type] || 0) + 1) > (own[n.type] || 0)) continue; ids.add(n.id); g.nodes.push({ id: n.id, type: n.type, x: num(n.x), y: num(n.y), lv: Math.max(1, num(n.lv)) }); }
  for (const w of o.wires) if (Array.isArray(w) && canWire(g, w)) g.wires.push(w.slice(0, 4)); return g;
}

// --- Tagi: kazda cecha wspomagacza wymaga tagu, a tagi umiejetnosci wynikaja z tego, co jej forma naprawde czyta w skills.js
export const TAGS = { pocisk: ['Pocisk', 'Leci i trafia, więc może się rozdwajać, wracać i sam szukać celu.'], skok: ['Skoki', 'Może przeskoczyć na kolejny cel.'], przeb: ['Przebicie', 'Może przejść przez więcej wrogów.'], kier: ['Kierunek', 'Ma kierunek, więc może uderzyć dookoła.'], obszar: ['Obszar', 'Ma rozmiar, który można zmienić.'], zasieg: ['Zasięg', 'Można ją wydłużyć.'], lot: ['Lot', 'Porusza się, więc ma prędkość.'], czas: ['Trwanie', 'Działa przez pewien czas.'], odn: ['Odnowienie', 'Musi się odnowić przed kolejnym użyciem.'] };
const FORMS = { proj: 'pocisk skok przeb kier zasieg lot', nova: 'obszar', chain: 'skok przeb obszar zasieg', rain: 'obszar', slash: 'kier obszar zasieg', cone: 'kier obszar zasieg', spin: 'obszar zasieg czas', hook: 'kier obszar zasieg lot', beam: 'skok kier obszar zasieg', orb: 'skok kier obszar lot czas', zone: 'obszar czas', orbit: 'obszar lot czas', line: 'kier obszar zasieg' };
const NEED = { fork: 'pocisk', split: 'pocisk', ret: 'pocisk', homing: 'pocisk', chain: 'skok', pierce: 'przeb', ring: 'kier', area: 'obszar', range: 'zasieg', speed: 'lot', dur: 'czas', cd: 'odn' };
export const tagsOf = id => { const s = SKILLS[id], l = FORMS[s.form].split(' '); if (s.form === 'proj' && s.r) l.push('obszar'); if (s.cd) l.push('odn'); return l; };
const gain = (k, v) => k === 'delay' ? false : typeof v !== 'number' ? true : k === 'cost' ? v < 0 : v > 0;
export const needs = sup => [...new Set(Object.entries(SUP[sup][2]).filter(([k, v]) => gain(k, v) && NEED[k]).map(([k]) => NEED[k]))];
// Czy cecha k dziala: '' = tak, tekst = nie, [tekst] = tylko troche. free = odpala ja impuls, nie klawisz
function why(k, v, id, st, free) {
  const s = SKILLS[id], f = s.form, own = f === 'spin' || f === 'orbit', t = NEED[k];
  if (k === 'cd' && free) return 'odpala ją impuls, więc nie czeka na odnowienie'; if (k === 'cost' || k === 'free' || k === 'blood') return !s.mana ? 'ta umiejętność nic nie kosztuje' : free ? 'z impulsu i tak jest za darmo' : '';
  if (k === 'ret' && s.base?.ret) return 'wraca sama z siebie'; if (s.base?.pierce > 5 && (k === 'pierce' || k === 'chain')) return [`przebija już ${s.base.pierce} celów, więc rzadko to zobaczysz`];
  if (k === 'el') return v === s.el ? `to już ${v}` : ''; if (k === 'ground') return f === 'zone' ? 'sama jest plamą na ziemi' : '';
  if ((k === 'echo' || k === 'back') && own && !free) return ['z klawisza nowa zastępuje poprzednią, pełne działanie daje dopiero impuls'];
  if (k === 'pull') return f === 'hook' ? 'przyciąga sama z siebie' : (['chain', 'beam', 'orb', 'orbit'].includes(f) || f === 'proj' && !s.r) && !st.ground ? 'trafia pojedyncze cele, nie ma środka' : '';
  if (k === 'knock') return (f === 'hook' || f === 'orb') && !st.ground ? 'jej trafienia nie popychają' : ''; if (k === 'shatter') return st.freeze ? '' : ['działa, gdy coś innego zamrozi wroga'];
  if (k === 'cursor') return free ? 'miejsce wyznacza impuls' : f === 'rain' || f === 'zone' ? 'już zaczyna się przy kursorze' : own || f === 'hook' ? 'trzyma się postaci' : f === 'chain' ? ['cel zostaje ten sam, rośnie tylko zasięg'] : '';
  if (!t || tagsOf(id).includes(t)) return ''; if (st.wave && ['homing', 'speed', 'range'].includes(k)) return ['działa tylko na dodatkowe ostrza']; if (k === 'area' && (st.ground || st.blast)) return ['działa tylko na ziemię i wybuch na końcu'];
  return `brak tagu ${TAGS[t][0]}`;
}
export function check(id, sup, st = SKILLS[id].base || {}, free = false) { // s: yes, part albo no
  const bad = []; let all = 0, dead = 0; for (const [k, v] of Object.entries(SUP[sup][2])) { if (!gain(k, v)) continue; all++; const w = why(k, v, id, st, free); if (!w) continue; if (typeof w === 'string') dead++; bad.push([k, [].concat(w)[0]]); }
  return { s: dead === all ? 'no' : bad.length ? 'part' : 'yes', bad };
}
