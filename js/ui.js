import * as THREE from 'three';
import { SKILLS, CLS, BOONS, GOALS, TRIALS, REWARDS, dustFor, fits, text, STAT } from './data.js';
import { marks, nearGate, furnaces, guards, target } from './stage.js';
import { SLOTS, RAR, SETS, UNIQ, NAMED, named, makeItem, setCount } from './items.js';
import { KEYS, SUP, UNODES, info } from './graph.js';
import { thumb } from './nodeart.js';
import { G, S, mod, points, recalc, need, power, save, cls, allSlots, dropSlot, putSlot, encode, decode } from './state.js';
import { cds, dash, maxDash, dashCd, bar, keyCost } from './skills.js';
import { icon } from './models.js';
import { portrait } from './outfit.js';
import { openEditor } from './editor.js';
import { BAG, STASH } from './loot.js';
import { clamp, pick, rnd } from './util.js';
const $ = id => document.getElementById(id), svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="currentColor" fill-rule="evenodd"/></svg>`;
const ctx = $('over').getContext('2d'), nums = [], v = new THREE.Vector3(), PANELS = ['tree', 'inv', 'chest', 'boon', 'end', 'menu', 'pause', 'opts'];
// Losowanie za pyl: [napis, koszt, miejsce, najnizsza rzadkosc]
const LUCK = [['Cokolwiek', 25, null, 1], ['Broń', 40, 'wand', 1], ['Druga ręka', 40, 'off', 1], ['Głowa', 40, 'helm', 1], ['Tułów', 40, 'robe', 1], ['Dłonie', 40, 'gloves', 1], ['Pas', 40, 'belt', 1], ['Stopy', 40, 'boots', 1], ['Amulet', 40, 'amulet', 1], ['Pierścień', 40, 'ring', 1], ['Co najmniej rzadki', 150, null, 2]];
let turn = .35, near = 0, dragX = null, scrapping = false, sure = 0, won = null, open = null, sayT = 0, sel = null, manaT = -9, sig = '', ask = -1, from = null, goalS = '', trialS = '', gateL = null, mapT = 0;
const proj = (x, y, z) => { v.set(x, y, z).project(G.camera); return [(v.x * .5 + .5) * innerWidth, (.5 - v.y * .5) * innerHeight]; };
const mods = m => Object.entries(m).map(([k, n]) => `<li>${text(k, n)}</li>`).join(''), war = () => S.cls === 'war';
const DASH = 'M2 6h9M1 12h8M3 18h8M12 4l9 8-9 8 3-8z', FLASK = 'M9 2h6v2l-1 1v4l5 9a3 3 0 0 1-3 4H8a3 3 0 0 1-3-4l5-9V5L9 4z';

// Wyszukiwarka czyta to samo co gracz: nazwe, rodzaj, premie i opis zestawu. Bez polskich znakow tez znajdzie
let ctab = 'items', part = 'sets', other = false, find = '';
const flat = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l'), hits = s => { const t = flat(s); return flat(find).split(/\s+/).every(w => t.includes(w)); };
const says = m => Object.entries(m).map(([k, n]) => { const [a, b] = k.split('.'); return text(k, n) + ' ' + (a === 'el' ? b : SKILLS[a]?.el || ''); }).join(' '), setSays = k => `zestaw ${SETS[k].n} ${SETS[k].fx.d} ${Object.values(SETS[k].b).map(says).join(' ')}`;
const itemSays = it => `${it.name} ${it.base} ${RAR[it.rar][0]} ${SLOTS[it.slot]} ${says(it.mods)} ${it.set ? setSays(it.set) : ''}`;
const known = {}, model = n => known[n] = known[n] || named(n);
const where = n => { const q = l => l.some(i => i?.name === n); return S.vault.some(i => i.name === n) ? 'v' : q(Object.values(S.eq)) ? 'e' : q(S.bag) ? 'b' : q(S.stash) ? 's' : S.found.includes(n) ? 'f' : 'u'; };
const PLACE = { v: 'W kolekcji. Klik: weź do plecaka.', e: 'Nosisz to na sobie.', b: 'Masz to w plecaku. Klik: odłóż do kolekcji.', s: 'Masz to w skrzyni. Klik: odłóż do kolekcji.', f: 'Znalezione wcześniej, teraz nie masz.', u: 'Jeszcze nieznalezione.' };

export const ui = {
  number(x, y, z, n, crit, color, dot) { if (nums.length > 90) nums.shift(); nums.push({ x: x + rnd(-.4, .4), y, z, n, crit, color, dot, t: 0 }); },
  say(t, big) { $('say').textContent = t; $('say').className = big ? 'big on' : 'on'; sayT = big ? 2.4 : 1.6; },
  noMana() { if (G.time - manaT > 4 && sayT <= 0) { manaT = G.time; this.say(cls().noRes); } },
  get open() { return open; }, get main() { return open === 'menu' || open === 'opts' && from === 'menu'; },
  toggle(p) { if (['boon', 'end', 'menu'].includes(open)) return; this.show(open === p ? null : p); },
  back() { this.show(from); }, // z ustawien wracamy tam, skad przyszlismy
  show(p) { if (p === 'opts') from = open; open = p; for (const k of PANELS) $(k).hidden = k !== p; document.body.classList.toggle('inmenu', this.main); G.paused = !!p && p !== 'menu'; $('tip').hidden = true; if (p === 'tree') openEditor(); sure = 0; won = null; if (p === 'inv') this.inv(); if (p === 'chest') { find = $('cfind').value = ''; $('cmsg2').textContent = ''; this.chest(); } if (p === 'menu') this.menu(); if (p === 'pause') { $('code').value = ''; $('pmsg').textContent = 'Gra zapisuje się sama po każdej zmianie i na początku każdej planszy.'; } },
  menu() {
    $('slots').innerHTML = allSlots().map((c, i) => c ? `<div class="slot"><div><h3>${CLS[c.cls].who}, ${CLS[c.cls].n.toLowerCase()}</h3><p>Poziom ${c.lvl}. ${c.run ? `Run trwa: plansza ${c.run.wave}` : `Najdalsza plansza: ${c.best}`}</p></div><button id="go-${i}" class="hot">${c.run ? 'Wróć do walki' : 'Graj'}</button><button id="rm-${i}">${ask === i ? 'Na pewno usunąć?' : 'Usuń'}</button></div>` : `<div class="slot empty"><p>Wolne miejsce ${i + 1}</p>${Object.keys(CLS).map(k => `<button id="new-${i}-${k}"><b>${CLS[k].n}</b><small>${CLS[k].d}</small></button>`).join('')}</div>`).join('');
    allSlots().forEach((c, i) => { if (c) { $('go-' + i).onclick = () => { ask = -1; G.start(i); }; $('rm-' + i).onclick = () => { if (ask === i) { dropSlot(i); ask = -1; } else ask = i; this.menu(); }; } else for (const k in CLS) $(`new-${i}-${k}`).onclick = () => G.start(i, k); });
  },
  img: it => `<img src="${icon(it, war())}" alt="" width="52" height="52" draggable="false">`,
  card(it, head = '') { let s = ''; if (it.set) { const d = SETS[it.set], n = setCount(S.eq, it.set); s = `<p class="c4">${d.n} (${n}/${d.p.length})</p><ul class="dim">${d.p.map(p => `<li class="${Object.values(S.eq).some(q => q?.name === p[1]) ? 'c4' : ''}">${p[1]}</li>`).join('')}</ul>${Object.entries(d.b).map(([k, m]) => `<ul class="${n >= k ? 'c4' : 'dim'}"><li>Za ${k} części:</li>${mods(m)}</ul>`).join('')}<p class="${n === d.p.length ? 'c4' : 'dim'}">Cały zestaw: ${d.fx.d}</p>`; } return `${head}<div class="ihead">${this.img(it)}<div><h4 class="c${it.rar}">${it.name}</h4><p class="dim">${it.base}, ${RAR[it.rar][0].toLowerCase()}, poziom ${it.ilvl}</p></div></div><ul>${mods(it.mods)}</ul>${s}`; },
  cell(it, id, label) { return `<button id="${id}" class="cell ${it ? 'r' + it.rar : 'none'}" aria-label="${it ? it.name : label || 'Puste'}">${it ? this.img(it) : ''}</button>`; },
  hook(b, f, scrap, tip) { b.onclick = () => scrapping && scrap ? scrap() : f(); b.oncontextmenu = () => scrap?.(); b.onmouseenter = b.onfocus = tip; b.onmouseleave = b.onblur = () => { $('tip').hidden = true; sure = 0; }; },
  scrap(b, it, gone) { // unikaty i zestawy wymagaja drugiego klikniecia
    if (it.rar > 2 && sure !== it.id) { sure = it.id; this.tip(b, `<h4 class="c${it.rar}">${it.name}</h4><p><b>Kliknij jeszcze raz, żeby rozłożyć na ${this.worth(it)} pyłu.</b></p><p class="dim">Tego nie da się cofnąć.</p>`); return; }
    sure = 0; S.dust += this.worth(it); gone(); G.snd.crush(); this.redo();
  },
  redo() { recalc(); save(); open === 'chest' ? this.chest() : this.inv(); $('tip').hidden = true; },
  modes() { for (const b of document.querySelectorAll('.scrapb')) { b.textContent = scrapping ? 'Rozkładanie: klikaj przedmioty' : 'Rozkładaj na pył'; b.classList.toggle('hot', scrapping); b.setAttribute('aria-pressed', scrapping); } },
  luck(slot, cost, floor) {
    if (S.dust < cost || S.bag.length >= BAG && S.stash.length >= STASH) return null; let it, n = 0; do it = makeItem(S.cls, Math.max(1, S.best) + Math.floor(S.lvl / 3), mod('mf') + 60, floor); while (slot && it.slot !== slot && ++n < 3000);
    S.dust -= cost; (S.bag.length < BAG ? S.bag : S.stash).push(it); G.snd.loot(it.rar); return it;
  },
  // Kolekcja: stale miejsce na kazdy unikat, czesc zestawu i unikalny wezel
  collect(n) { // przeklada przedmiot miedzy kolekcja a plecakiem
    const w = where(n), msg = t => { $('cmsg2').textContent = t; }; msg(''); if (w === 'v') { if (S.bag.length >= BAG) return msg('Plecak jest pełny.'); S.bag.push(S.vault.splice(S.vault.findIndex(i => i.name === n), 1)[0]); } else if (w === 'b' || w === 's') { const l = w === 'b' ? S.bag : S.stash; S.vault.push(l.splice(l.findIndex(i => i.name === n), 1)[0]); } else return;
    G.snd.loot(0); this.redo();
  },
  coll() {
    const mine = c => !c || c === S.cls, alt = c => c && c !== S.cls, show = other ? alt : mine, got = n => S.found.includes(n), sets = Object.keys(SETS).filter(k => show(SETS[k].cls)), un = UNIQ.filter(u => show(u[0])).map(u => u[2]), foe = war() ? 'mage' : 'war';
    for (const b of $('cparts').children) b.setAttribute('aria-pressed', b.dataset.p === part); $('cother').hidden = part === 'nodes'; $('cother').setAttribute('aria-pressed', other); $('cother').textContent = `Pokaż: ${CLS[foe].n}`;
    const loose = [...S.bag, ...S.stash].filter((it, i, l) => it.rar > 2 && NAMED[it.name] && !S.vault.some(q => q.name === it.name) && l.findIndex(q => q.name === it.name) === i); $('cput').hidden = !loose.length; $('cput').textContent = `Odłóż wszystko do kolekcji (${loose.length})`; $('cput').onclick = () => { for (const it of loose) { for (const l of [S.bag, S.stash]) { const i = l.indexOf(it); if (i >= 0) l.splice(i, 1); } S.vault.push(it); } G.snd.loot(2); this.redo(); };
    const names = [], tile = n => { const w = where(n), it = model(n); names.push(n); return `<button class="ct w-${w} r${it.rar}" data-n="${names.length - 1}" aria-label="${n}. ${PLACE[w]}"><img src="${icon(it, NAMED[n].cls ? NAMED[n].cls === 'war' : war())}" alt="" width="58" height="58" draggable="false"><span>${n}</span>${{ e: '<em>nosisz</em>', b: '<em>plecak</em>', s: '<em>skrzynia</em>' }[w] || ''}</button>`; };
    const bar = (a, b, t) => `<div class="cbar"><span>${t}: ${a} z ${b}</span><s><i style="width:${b ? a / b * 100 : 0}%"></i></s></div>`; let h = '', shown = 0;
    if (part === 'sets') {
      h = bar(sets.filter(k => SETS[k].p.every(p => got(p[1]))).length, sets.length, 'Skompletowane zestawy') + sets.filter(k => !find || hits(setSays(k) + ' ' + SETS[k].p.map(p => itemSays(model(p[1]))).join(' '))).map(k => { shown++; const d = SETS[k], a = d.p.filter(p => got(p[1])).length, on = other ? 0 : setCount(S.eq, k); return `<article class="cset ${a === d.p.length ? 'all' : ''}"><header><h3>${d.n}</h3>${bar(a, d.p.length, 'Znalezione części')}</header><div class="cts">${d.p.map(p => tile(p[1])).join('')}</div><div class="cb">${Object.entries(d.b).map(([c, m]) => `<ul class="${on >= c ? 'c4' : 'dim'}"><li>Za ${c} części:</li>${mods(m)}</ul>`).join('')}</div><p class="${on === d.p.length ? 'c4' : 'dim'}">Cały zestaw: ${d.fx.d}</p></article>`; }).join('');
    }
    if (part === 'uniq') { const l = un.filter(n => !find || hits(itemSays(model(n)))); shown = l.length; h = bar(un.filter(got).length, un.length, 'Znalezione unikaty') + Object.keys(SLOTS).filter(k => k !== 'ring2').map(k => { const q = l.filter(n => model(n).slot === k); return q.length ? `<h4>${k === 'ring' ? 'Pierścienie' : SLOTS[k]}</h4><div class="cts">${q.map(tile).join('')}</div>` : ''; }).join(''); }
    if (part === 'nodes') { const say = t => { const f = info(t); return f.k === 'sup' ? Object.entries(SUP[f.id][2]).map(([k, n]) => STAT[k](n)).join(', ') : f.d; }, l = UNODES.filter(t => !find || hits(info(t).n + ' ' + say(t))); shown = l.length; h = bar(UNODES.filter(t => S.nodes[t]).length, UNODES.length, 'Znalezione węzły') + '<p class="dim">Rzadko wypadają z potworów, bossów i skrzyń. Wstawisz je w edytorze umiejętności (K), w zakładce Unikalne.</p><div class="cns">' + l.map(t => `<div class="cn ${S.nodes[t] ? '' : 'w-u'}"><img src="${thumb(t)}" alt="" width="88" height="72"><div><b>${info(t).n}${S.nodes[t] ? ` ×${S.nodes[t]}` : ''}</b><small>${say(t)}</small></div></div>`).join('') + '</div>'; }
    $('cbox').innerHTML = shown ? h : '<p class="dim">Nic nie pasuje do wyszukiwania.</p>'; $('cfound').textContent = find ? `Pasuje: ${shown}` : '';
    for (const b of $('cbox').querySelectorAll('.ct')) { const n = names[b.dataset.n]; b.onclick = () => this.collect(n); b.onmouseenter = b.onfocus = () => { const w = where(n), it = [...S.vault, ...Object.values(S.eq), ...S.bag, ...S.stash].find(i => i?.name === n) || model(n); this.tip(b, this.card(it) + `<p class="dim">${PLACE[w]}</p>`); }; b.onmouseleave = b.onblur = () => $('tip').hidden = true; }
  },
  chest() {
    for (const b of $('ctabs').children) b.setAttribute('aria-pressed', b.dataset.c === ctab); $('coll').hidden = ctab !== 'coll'; $('citems').hidden = ctab !== 'items'; if (ctab === 'coll') return this.coll();
    const move = (from, to, max, i) => { if (to.length >= max) { $('cmsg').textContent = to === S.bag ? 'Plecak jest pełny.' : 'Skrzynia jest pełna.'; return; } to.push(from.splice(i, 1)[0]); G.snd.loot(0); $('cmsg').textContent = ''; this.redo(); };
    const grid = (box, list, max, id, to, tmax, verb) => { $(box).innerHTML = Array.from({ length: max }, (_, i) => this.cell(list[i], id + i)).join(''); list.forEach((it, i) => { const b = $(id + i); this.hook(b, () => move(list, to, tmax, i), () => this.scrap(b, it, () => list.splice(i, 1)), () => this.tip(b, this.card(it) + `<p class="dim">Klik: ${verb}. Prawy przycisk: rozłóż na ${this.worth(it)} pyłu.</p>`)); if (find) b.classList.add(hits(itemSays(it)) ? 'hit' : 'miss'); }); };
    grid('stash', S.stash, STASH, 'k-', S.bag, BAG, 'weź do plecaka'); grid('cbag', S.bag, BAG, 'p-', S.stash, STASH, 'schowaj w skrzyni'); $('cs').textContent = `W skrzyni (${S.stash.length}/${STASH})`; $('cb').textContent = `W plecaku (${S.bag.length}/${BAG})`; { const c = l => l.filter(it => hits(itemSays(it))).length; $('cfound').textContent = find ? `Pasuje: ${c(S.stash)} w skrzyni, ${c(S.bag)} w plecaku` : ''; } $('cdust').textContent = `Masz ${S.dust} pyłu`; this.modes();
    $('lucks').innerHTML = LUCK.map(([n, c], i) => `<button id="l-${i}" ${S.dust < c ? 'disabled' : ''}>${n}<small>${c} pyłu</small></button>`).join(''); LUCK.forEach(([, c, s, f], i) => $('l-' + i).onclick = () => { const it = this.luck(s, c, f); if (it) { won = it; this.redo(); $('l-' + i).focus(); } }); $('won').innerHTML = won ? this.card(won) : '<p class="dim">Tu zobaczysz wylosowany przedmiot. Trafi do plecaka.</p>';
  },
  inv() {
    const cell = (it, id, label) => `<button id="${id}" class="cell ${it ? 'r' + it.rar : 'none'}" aria-label="${it ? it.name : label || 'Puste'}">${it ? this.img(it) : label || ''}</button>`;
    for (const [box, l] of [['wornl', ['helm', 'robe', 'gloves', 'belt', 'boots']], ['wornr', ['amulet', 'ring', 'ring2', 'wand', 'off']]]) $(box).innerHTML = l.map(k => cell(S.eq[k], 'e-' + k, SLOTS[k])).join(''); $('who').textContent = `${cls().who}, poziom ${S.lvl}`; $('bag').innerHTML = Array.from({ length: BAG }, (_, i) => cell(S.bag[i], 'b-' + i)).join('');
    const h = G.vit; $('stats').innerHTML = [['Poziom', S.lvl], ['Życie', Math.round(h.maxLife)], [cls().bar, Math.round(h.maxMana)], ['Moc', Math.round(power())], ['Pancerz', mod('armor')], ['Krytyk', 5 + mod('crit') + '%'], ['Szybkość ' + cls().act, (mod('cast') < 0 ? '' : '+') + mod('cast') + '%'], ['Szczęście do łupów', '+' + mod('mf') + '%'], ['Pył', S.dust]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); $('gamble').disabled = S.dust < 25 || S.bag.length >= BAG; $('gamble').textContent = 'Losuj przedmiot (25 pyłu)'; this.modes();
    const where = it => it.slot === 'ring' ? (!S.eq.ring ? 'ring' : !S.eq.ring2 ? 'ring2' : 'ring') : it.slot, hook = (...a) => this.hook(...a), re = () => this.redo();
    S.bag.forEach((it, i) => hook($('b-' + i), () => { const w = where(it), old = S.eq[w]; S.eq[w] = it; S.bag.splice(i, 1); if (old) S.bag.splice(i, 0, old); G.snd.loot(0); re(); }, () => this.scrap($('b-' + i), it, () => S.bag.splice(i, 1)),
      () => { const o = S.eq[where(it)]; this.tip($('b-' + i), this.card(it) + (o ? `<hr>${this.card(o, '<p class="dim">Teraz nosisz:</p>')}` : '') + `<p class="dim">Klik: załóż. Prawy przycisk: rozłóż na ${this.worth(it)} pyłu.</p>`); }));
    for (const k in SLOTS) if (S.eq[k]) hook($('e-' + k), () => { if (S.bag.length >= BAG) return; S.bag.push(S.eq[k]); delete S.eq[k]; re(); }, () => this.scrap($('e-' + k), S.eq[k], () => delete S.eq[k]), () => this.tip($('e-' + k), this.card(S.eq[k]) + `<p class="dim">Klik: zdejmij. Prawy przycisk: rozłóż na ${this.worth(S.eq[k])} pyłu.</p>`));
  },
  worth: it => [1, 4, 12, 30, 30][it.rar] + Math.floor(it.ilvl / 4),
  tip(b, html) { const t = $('tip'), r = b.getBoundingClientRect(); t.innerHTML = html; t.hidden = false; const w = t.offsetWidth, h = t.offsetHeight; t.style.left = clamp(r.right + 10 + w > innerWidth ? r.left - w - 10 : r.right + 10, 8, Math.max(8, innerWidth - w - 8)) + 'px'; t.style.top = clamp(r.top - 20, 8, Math.max(8, innerHeight - h - 8)) + 'px'; },
  boons(done, great) {
    const mine = BOONS.filter(b => fits(b[2], S.cls) && !(war() ? /^el\.(ogień|zimno|burza)/ : /^el\.fiz/).test(Object.keys(b[2])[0])), pool = mine.filter(b => great ? b[1] === 2 : Math.random() < [1, .7, .35][b[1]]), c = []; $('bhead').textContent = great ? 'Nagroda: wybierz wielki dar' : 'Wybierz dar na ten run'; while (c.length < 3) { const b = pick(pool.length ? pool : mine); if (!c.includes(b)) c.push(b); const i = pool.indexOf(b); if (i >= 0) pool.splice(i, 1); }
    $('cards').innerHTML = c.map((b, i) => `<button id="d-${i}" class="card q${b[1]}"><strong>${b[0]}</strong><ul>${mods(b[2])}</ul><small>${['Zwykły dar', 'Rzadki dar', 'Wielki dar'][b[1]]}, klawisz ${i + 1}</small></button>`).join(''); this.show('boon'); sel = i => { sel = null; this.show(null); done(c[i]); }; c.forEach((_, i) => $('d-' + i).onclick = () => sel?.(i));
  },
  pickBoon(i) { sel?.(i); },
  end(r) { $('ehead').textContent = `${cls().who} pada`; $('etext').innerHTML = `<dl><dt>Plansza</dt><dd>${r.wave}</dd><dt>Najdalsza plansza</dt><dd>${S.best}</dd><dt>Pokonane potwory</dt><dd>${r.kills}</dd><dt>Czas</dt><dd>${Math.floor(r.time / 60)}:${String(Math.floor(r.time % 60)).padStart(2, '0')}</dd></dl><p>Dary przepadają. Poziom, węzły i przedmioty zostają.</p>`; this.show('end'); $('again').focus(); },
  // Cel planszy, licznik i utrudnienia
  goal(r) {
    const L = G.level, t = Math.max(0, Math.ceil(L.t)); let s = ''; if (r.state === 'clear') s = 'Wybierz bramę'; else if (r.state === 'play') s = { znicze: () => `Zapalone znicze: ${L.fires.filter(f => f.lit).length} z ${L.fires.length}`, wozek: () => L.away ? 'Wróć do wózka!' : 'Osłaniaj wózek', lowy: () => `Cele polowania: ${L.prey.filter(e => !e.dead).length}`, odlamki: () => `Odłamki: ${L.got} z ${L.need}`, przebij: () => `Straż przy bramie: ${guards(L)}`, boss: () => 'Znajdź i pokonaj bossa', piece: () => `Piece do zniszczenia: ${furnaces().length}`, skarb: () => L.thief.asleep ? 'Znajdź skarbnika' : `Skarbnik ucieka: ${t} s`, czas: () => !L.on ? 'Dojdź do sali na końcu' : L.away ? 'Wróć do sali!' : `Przetrwaj: ${t} s`, dzwon: () => !L.on ? 'Dojdź do dzwonu' : `Broń dzwonu: ${t} s` }[r.goal]();
    if (s !== goalS) $('left').textContent = goalS = s; const q = r.state === 'play' ? r.trials.map(k => TRIALS[k][0]).join(', ') : ''; if (q !== trialS) $('trials').textContent = trialS = q;
  },
  sweepLabels() { $('gates').innerHTML = ''; gateL = null; mapT = 0; },
  gates(r, W, H) { // tabliczki nad otwartymi bramami
    const L = G.level, on = r.state === 'clear' && !open; $('gates').hidden = !on; if (!on) return;
    if (gateL !== L) { gateL = L; $('gates').innerHTML = L.gates.map((g, i) => `<button id="g-${i}" class="gate g${g.trials.length}"><b>${GOALS[g.goal].n}</b><span>${GOALS[g.goal].d}</span>${g.trials.map(k => `<em>${TRIALS[k][0]}: ${TRIALS[k][1].toLowerCase()}</em>`).join('')}<strong>Nagroda: ${REWARDS[g.reward].toLowerCase()}${g.reward === 'pyl' ? ' +' + dustFor(L.w + 1, g.trials.length) : ''}</strong></button>`).join(''); L.gates.forEach((g, i) => $('g-' + i).onclick = () => G.goal({ x: g.x, z: g.z, t: 0, d: 1e9, gate: g })); }
    const pos = L.gates.map(g => proj(g.x, 4.5, g.z)).map((p, i) => ({ x: p[0], y: p[1], el: $('g-' + i) })), seen = pos.filter(p => { const v = p.x > -W * .4 && p.x < W * 1.4 && p.y > -320 && p.y < H; p.el.hidden = !v; return v; }).sort((a, b) => a.x - b.x);
    const M = W > 1150 ? W - 226 : W; let last = -1e9; for (const p of seen) { const w = p.el.offsetWidth; p.x = Math.max(clamp(p.x, w / 2 + 8, M - w / 2 - 8), last + w + 8); last = p.x; } const over = last - (M - (seen[0]?.el.offsetWidth || 0) / 2 - 8); for (const p of seen) { if (over > 0) p.x -= over; p.el.style.transform = `translate(${p.x | 0}px,${Math.max(p.y, p.el.offsetHeight + 96) | 0}px) translate(-50%,-100%)`; }
  },
  map(dt) { // minimapa obrocona tak jak obraz
    const c = $('map'), L = G.level; c.hidden = !!open || L.idle; if (c.hidden || (mapT -= dt) > 0) return; mapT = .1; const m = c.getContext('2d'), h = G.hero, K = 2.6, A = 100, w = L.world; m.clearRect(0, 0, 200, 200); m.fillStyle = '#0a1112cc'; m.fillRect(0, 0, 200, 200);
    m.save(); m.translate(A, A); m.rotate(Math.PI / 4); m.translate(-h.x * K, -h.z * K); const R = 27, gx = Math.round(h.x / 2), gz = Math.round(h.z / 2), wall = '#7c9a92', floor = '#35504c';
    for (let z = gz - R; z <= gz + R; z++) for (let x = gx - R; x <= gx + R; x++) { const i = (z + 120) * 240 + x + 120; if (!w.grid[i] || !w.seen[i]) continue; const e = !w.grid[i - 1] || !w.grid[i + 1] || !w.grid[i - 240] || !w.grid[i + 240]; m.fillStyle = e ? wall : floor; m.fillRect((x * 2 - 1) * K, (z * 2 - 1) * K, 2 * K + .5, 2 * K + .5); }
    const dot = (x, z, s, col) => { m.fillStyle = '#000'; m.fillRect(x * K - s - 1, z * K - s - 1, s * 2 + 2, s * 2 + 2); m.fillStyle = col; m.fillRect(x * K - s, z * K - s, s * 2, s * 2); };
    dot(L.stash.x, L.stash.z, 3, '#f4dc6a'); for (const e of G.enemies) if (!e.asleep && e.type !== 'thief') dot(e.x, e.z, e.T.boss || e.T.still ? 4 : 1.5, '#ff5a3a'); const t = marks(L); for (const q of t) if (q) dot(q.x, q.z, 4, L.open ? '#58f0c0' : '#ff9a4a'); m.restore();
    m.fillStyle = '#fff'; m.fillRect(A - 3, A - 3, 6, 6);
  },
  arrow(r, W, H) { // strzalka wzdluz drogi do celu, gdy nikt nie atakuje i cel jest poza zasiegiem wzroku
    const L = G.level, h = G.hero, t = !open && r.state !== 'dead' && G.vit.life > 0 && target(L); if (!t || Math.hypot(t.x - h.x, t.z - h.z) < 9 || G.enemies.some(e => !e.asleep && e !== t && Math.hypot(e.x - h.x, e.z - h.z) < 12)) return;
    let x = h.x, z = h.z; for (let i = 0; i < 4; i++) { const s = L.world.steer(x, z, L.path); if (!s) return; x += s[0] * 2; z += s[1] * 2; } const [ax, ay] = proj(h.x, 1, h.z), [bx, by] = proj(x, 1, z), a = Math.atan2(by - ay, bx - ax), d = 124 + Math.sin(G.time * 5) * 6;
    ctx.save(); ctx.translate(ax + Math.cos(a) * d, ay + Math.sin(a) * d); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-10, -13); ctx.lineTo(-4, 0); ctx.lineTo(-10, 13); ctx.closePath(); ctx.lineWidth = 6; ctx.strokeStyle = '#050808'; ctx.stroke(); ctx.fillStyle = L.open ? '#58f0c0' : '#ffb060'; ctx.fill(); ctx.restore();
  },
  look(dt, extra) { if (open === 'inv') portrait($('look'), G.hero, G.scene, dt, turn, near, extra); },
  hud(dt) {
    if (sayT > 0) { sayT -= dt; if (sayT <= 0) $('say').className = ''; } const W = innerWidth, H = innerHeight, c = $('over'); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } ctx.clearRect(0, 0, W, H); if (this.main) return;
    const h = G.vit, r = G.run, B = bar(), s = B.map(b => b.code + b.heads.map(i => S.graph.nodes.find(n => n.id === i)?.type)).join();
    if (s !== sig) { sig = s; $('skills').innerHTML = B.map((b, i) => { const sk = SKILLS[S.graph.nodes.find(n => n.id === b.heads[0]).type.split(':')[1]]; return `<button id="s-${i}" title="${sk.n}">${svg(sk.icon)}<i></i><b>${b.code === 'ppm' ? 'PPM' : KEYS[b.code]}</b><u></u></button>`; }).join('') + `<button id="s-dash" title="Zryw">${svg('M2 5h8v2H2zM1 11h7v2H1zM2 17h8v2H2zM11 3l11 9-11 9 3-9z')}<i></i><b>Spacja</b><u></u></button><button id="s-flask" title="Mikstura">${svg(FLASK)}<i></i><b>1</b><u></u></button>`; B.forEach((b, i) => $('s-' + i).onpointerdown = e => { e.preventDefault(); G.press(b.code); }); $('s-dash').onpointerdown = e => { e.preventDefault(); G.press('dash'); }; $('s-flask').onpointerdown = () => G.flask(); }
    B.forEach((b, i) => { const e = $('s-' + i), id = b.heads[0], st = b.st(id); e.className = G.jam[b.code] > 0 ? 'jam' : h.mana < keyCost(b.code).ready ? 'dry' : ''; e.children[1].style.height = clamp((cds[id] || 0) / Math.max(.1, st.cd_)) * (st.cd_ > .1 ? 100 : 0) + '%'; e.lastElementChild.textContent = b.heads.length > 1 ? '+' + (b.heads.length - 1) : ''; });
    $('s-dash').children[1].style.height = (dash.n ? 0 : 1 - dash.t / dashCd()) * 100 + '%'; $('s-dash').lastElementChild.textContent = maxDash() > 1 ? dash.n : ''; $('s-flask').lastElementChild.textContent = h.flask; $('s-flask').children[1].style.height = (h.flask ? 0 : 100 - h.charge * 100) + '%';
    $('life').style.width = h.life / h.maxLife * 100 + '%'; $('shield').style.width = clamp(h.shield / h.maxLife) * 100 + '%'; $('ltxt').textContent = `${Math.ceil(h.life)} / ${Math.round(h.maxLife)}`; $('mana').style.width = h.mana / h.maxMana * 100 + '%'; $('mana').style.background = war() ? '#b5651f' : ''; $('mtxt').textContent = `${Math.floor(h.mana)} / ${Math.round(h.maxMana)}`; $('xp').style.width = S.xp / need() * 100 + '%'; $('lvl').textContent = S.lvl;
    const p = points(); $('btree').textContent = p > 0 ? `Umiejętności (K), punkty: ${p}` : 'Umiejętności (K)'; $('btree').classList.toggle('hot', p > 0); $('wave').textContent = r.wave ? `Plansza ${r.wave}` : ''; this.goal(r); { const g = !open && nearGate(G.level); $('next').hidden = !g; if (g) $('next').textContent = `Wejdź: ${GOALS[g.goal].n} (G)`; } this.gates(r, W, H); this.map(dt); this.arrow(r, W, H);
    const wd = G.level.ward, b = wd && G.level.on && r.state === 'play' ? { name: wd.name || 'Dzwon', hp: wd.hp, max: wd.max } : G.enemies.find(e => e.T.boss && !e.asleep); $('boss').hidden = !b; if (b) { $('bname').textContent = b.name; $('bbar').style.width = b.hp / b.max * 100 + '%'; }
    { const c = G.stash, l = $('stashb'), [x, y] = proj(c.x, 1.9, c.z), on = !open && r.wave > 0 && G.vit.life > 0 && x > 0 && x < W && y > 0 && y < H; l.hidden = !on; if (on) { l.textContent = Math.hypot(c.x - G.hero.x, c.z - G.hero.z) < 3 ? 'Skrzynia (F)' : 'Skrzynia'; l.style.transform = `translate(${x | 0}px,${y | 0}px) translate(-50%,-50%)`; } }
    ctx.textAlign = 'center';
    for (const e of G.enemies) if (!e.T.boss && e.born > .5 && (e.hp < e.max || e.elite) && e.root.visible) { const [x, y] = proj(e.x, e.T.h * e.scale + .35, e.z), w = e.elite ? 64 : 38; ctx.fillStyle = '#0009'; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 6); ctx.fillStyle = e.elite ? '#ffd060' : '#e8573a'; ctx.fillRect(x - w / 2, y, w * clamp(e.hp / e.max), 4); if (e.elite) { ctx.font = '400 19px "Jersey 10",monospace'; ctx.fillStyle = '#ffe2a0'; ctx.fillText(e.name, x, y - 6); } }
    ctx.lineJoin = 'round'; ctx.strokeStyle = '#000b'; for (let i = nums.length; i--;) { const n = nums[i]; n.t += dt; if (n.t > .8) { nums.splice(i, 1); continue; } const [x, y] = proj(n.x, n.y + n.t * 1.6, n.z), z = (n.crit ? 30 : n.dot ? 14 : 19) * (1 + Math.max(0, .12 - n.t) * 4); ctx.globalAlpha = Math.min(1, (.8 - n.t) * 3); ctx.font = `400 ${z * 1.2 | 0}px "Jersey 10",monospace`; ctx.lineWidth = 4; ctx.strokeText(n.n, x, y); ctx.fillStyle = n.crit ? '#fff2b0' : n.color; ctx.fillText(n.n, x, y); } ctx.globalAlpha = 1;
  },
};
$('look').onpointerdown = e => { dragX = e.clientX; $('look').setPointerCapture(e.pointerId); };
$('look').onpointermove = e => { if (dragX === null) return; turn -= (e.clientX - dragX) * .012; dragX = e.clientX; };
$('look').onpointerup = $('look').onpointercancel = () => dragX = null;
$('look').addEventListener('wheel', e => { near = clamp(near - Math.sign(e.deltaY) * .2); e.preventDefault(); }, { passive: false });
addEventListener('pointerdown', e => { if (e.target.closest?.('button') && !e.target.closest('.cell')) G.snd.tick(); });
$('btree').onclick = () => ui.toggle('tree'); $('binv').onclick = () => ui.toggle('inv'); $('bpause').onclick = () => ui.toggle('pause'); $('next').onclick = () => G.next(); $('again').onclick = () => G.restart(); $('tomenu').onclick = $('quit').onclick = () => G.toMenu();
for (const b of document.querySelectorAll('.close')) b.onclick = () => ui.show(null);
$('opts').querySelector('.close').onclick = () => ui.back(); $('o-menu').onclick = $('o-pause').onclick = () => ui.show('opts');
$('melt').onclick = () => { G.snd.crush(); S.bag = S.bag.filter(it => it.rar > 1 || (S.dust += ui.worth(it), false)); save(); ui.inv(); };
$('gamble').onclick = () => { if (ui.luck(null, 25, 1)) { ui.redo(); $('b-' + (S.bag.length - 1))?.focus(); } };
for (const b of document.querySelectorAll('.scrapb')) b.onclick = () => { scrapping = !scrapping; ui.modes(); };
$('cfind').oninput = e => { find = e.target.value.trim(); ui.chest(); }; $('ctabs').onclick = e => { const c = e.target.dataset.c; if (c) { ctab = c; ui.chest(); } }; $('cparts').onclick = e => { const p = e.target.dataset.p; if (p) { part = p; ui.chest(); $('cbox').scrollTop = 0; } }; $('cother').onclick = () => { other = !other; ui.chest(); };
$('stashb').onclick = () => G.goal({ x: G.stash.x, z: G.stash.z, t: 0, d: 1e9, stash: true });
$('dosave').onclick = () => { $('pmsg').textContent = save() ? 'Zapisano.' : 'Przeglądarka nie pozwala zapisać. Skopiuj kod postaci.'; };
$('export').onclick = async () => { save(); $('code').value = encode(S); $('code').select(); try { await navigator.clipboard.writeText($('code').value); $('pmsg').textContent = 'Kod postaci skopiowany. Zachowaj go w bezpiecznym miejscu.'; } catch { $('pmsg').textContent = 'Skopiuj kod z pola poniżej.'; } };
$('import').onclick = () => { const c = decode($('mcode').value), i = allSlots().indexOf(null); $('mmsg').textContent = !c ? 'Ten kod jest niepełny lub uszkodzony.' : i < 0 ? 'Brak wolnego miejsca. Najpierw usuń jedną postać.' : (putSlot(i, c), 'Postać wczytana.'); if (c && i >= 0) { $('mcode').value = ''; ui.menu(); } };
