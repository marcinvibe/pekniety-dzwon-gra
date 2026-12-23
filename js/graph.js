import { SKILLS, CLS } from './data.js';
// Wspomagacze: nazwa, grupa, cechy, dodatkowy koszt w %
export const SUP = {
  multi: ['Rój', 'Pociski', { proj: 2, more: -25 }, 25], ring: ['Wieniec', 'Pociski', { ring: 1, proj: 5, more: -40 }, 35], back: ['Tylna straż', 'Pociski', { back: 1, more: -10 }, 20], pierce: ['Szydło', 'Pociski', { pierce: 3 }, 12], jump: ['Skoczek', 'Pociski', { chain: 2, more: -15 }, 18], fork: ['Widelec', 'Pociski', { fork: 1 }, 15], split: ['Szrapnel', 'Pociski', { split: 5 }, 20], ret: ['Bumerang', 'Pociski', { ret: 1 }, 15], homing: ['Nos tropiciela', 'Pociski', { homing: 1 }, 10], fast: ['Proca', 'Pociski', { speed: 45, dmg: 10 }, 8], slow: ['Melasa', 'Pociski', { speed: -45, more: 28 }, 12], wave: ['Lecące ostrza', 'Pociski', { wave: 2 }, 18],
  echo: ['Echo', 'Powtórzenia', { echo: 1, more: -15 }, 30], echo3: ['Karylion', 'Powtórzenia', { echo: 3, more: -45 }, 50], delay: ['Lont', 'Powtórzenia', { delay: .8, more: 45 }, 10], cursor: ['Daleka ręka', 'Powtórzenia', { cursor: 1 }, 15], long: ['Długi knot', 'Powtórzenia', { dur: 2 }, 12], quick: ['Sprężyna', 'Powtórzenia', { cd: 35, more: -8 }, 12],
  area: ['Szeroki gest', 'Obszar', { area: 40, more: -8 }, 15], focus: ['Soczewka', 'Obszar', { area: -40, more: 38 }, 12], reach: ['Długie ramię', 'Obszar', { range: 45 }, 8], ground: ['Rozlany żar', 'Obszar', { ground: 35 }, 18], blast: ['Ładunek', 'Obszar', { blast: 90 }, 22], pull: ['Magnes', 'Obszar', { pull: 1 }, 10],
  burn: ['Podpałka', 'Rany', { burn: 45 }, 12], bleed: ['Zadzior', 'Rany', { bleed: 50 }, 12], freeze: ['Mroźny dotyk', 'Rany', { freeze: .7 }, 18], chill: ['Przeciąg', 'Rany', { chill: 2 }, 6], stun: ['Obuch', 'Rany', { stun: .5 }, 14], knock: ['Kopniak', 'Rany', { knock: 9 }, 5], corpse: ['Zła krew', 'Rany', { corpse: 20 }, 20],
  power: ['Docisk', 'Moc', { more: 30 }, 22], raw: ['Ostrzałka', 'Moc', { dmg: 45 }, 14], crit: ['Igła', 'Moc', { crit: 14 }, 14], critd: ['Rozłupnik', 'Moc', { critd: 60 }, 12], exec: ['Kat', 'Moc', { exec: 60 }, 14], first: ['Pierwszy cios', 'Moc', { first: 70 }, 12], big: ['Łowca olbrzymów', 'Moc', { big: 40 }, 14], shatter: ['Kruszarka', 'Moc', { shatter: 60 }, 12], wild: ['Kości do gry', 'Moc', { wild: 1 }, 8], greedy: ['Chciwy piec', 'Moc', { more: 70 }, 90],
  leech: ['Pijawka', 'Przetrwanie', { heal: 1 }, 14], refund: ['Odzysk', 'Przetrwanie', { manaHit: 1 }, 0], shield: ['Płaszcz iskier', 'Przetrwanie', { shield: 2 }, 14], thrift: ['Oszczędność', 'Przetrwanie', { cost: -35, more: -10 }, 0],
  toFire: ['Przekuj w ogień', 'Żywioł', { el: 'ogień', burn: 15 }, 8], toCold: ['Przekuj w zimno', 'Żywioł', { el: 'zimno', chill: 1 }, 8], toStorm: ['Przekuj w burzę', 'Żywioł', { el: 'burza', crit: 5 }, 8], toPhys: ['Przekuj w stal', 'Żywioł', { el: 'fizyczne', bleed: 15 }, 8],
};
// Wezly logiczne przepuszczaja i zmieniaja impuls
export const LOGIC = { chance: ['Rzut monetą', 'Przepuszcza co drugi impuls, losowo.'], third: ['Co trzeci', 'Przepuszcza każdy trzeci impuls.'], wait: ['Zwłoka', 'Przekazuje impuls po 0,5 s.'], twice: ['Podwajacz', 'Wysyła impuls dwa razy.'], random: ['Rozdzielnia', 'Wysyła impuls jednym losowym kablem.'], once: ['Bezpiecznik', 'Przepuszcza najwyżej jeden impuls na sekundę.'], amp: ['Wzmacniacz', 'Impuls działa o 25% mocniej.'], near: ['Celownik', 'Kieruje impuls na najbliższego wroga.'], home: ['Powrót', 'Przenosi impuls do Twojej postaci.'], turn: ['Zwrotnica', 'Odwraca kierunek impulsu.'], spot: ['Wskaźnik', 'Przenosi impuls w miejsce kursora.'] };
export const SRC = { dash: ['Po zrywie', 'Impuls po każdym zrywie.'], hurt: ['Po otrzymaniu ciosu', 'Impuls, gdy coś Cię zrani.'], tick: ['Co 3 sekundy', 'Stały impuls w trakcie walki.'], kill: ['Po zabiciu', 'Impuls w miejscu zabitego wroga.'], low: ['Mało życia', 'Impuls co 2 s, gdy masz poniżej 35% życia.'], flask: ['Po miksturze', 'Impuls po wypiciu mikstury.'] };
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
export function cleanGraph(o, cls) {
  if (!o || !Array.isArray(o.nodes) || !Array.isArray(o.wires)) return starter(cls); const g = { nodes: [], wires: [] }, ids = new Set(), num = v => Number.isFinite(v) ? Math.round(v) : 0;
  for (const n of o.nodes) { const f = typeof n?.type === 'string' && info(n.type); if (!f || !Number.isInteger(n.id) || ids.has(n.id) || f.k === 'skill' && !CLS[cls].skills.includes(f.id)) continue; ids.add(n.id); g.nodes.push({ id: n.id, type: n.type, x: num(n.x), y: num(n.y), lv: Math.max(1, num(n.lv)) }); }
  for (const w of o.wires) if (Array.isArray(w) && canWire(g, w)) g.wires.push(w.slice(0, 4)); return g;
}
