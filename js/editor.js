import { SKILLS, CLS, STAT } from './data.js';
import { SUP, LOGIC, SRC, KEYS, EVENTS, info, canWire, starter, TAGS, tagsOf, needs, check, UNODES } from './graph.js';
import { G, S, points, recalc, save } from './state.js';
import { nodeOf, rankVal, costWith, keyCost, onKey, beat } from './skills.js';
import { thumb, paint, SIZE } from './nodeart.js';
import { clamp } from './util.js';
const $ = id => document.getElementById(id), W = 148, PIC = 121, ROW = 26, NAMES = { cast: 'Impuls', mod: 'Wspomaganie', ...EVENTS };
const view = { x: 60, y: 60, z: .8 }; let sel = new Set(), drag = null, undo = [], menuAt = null, over = null, side = null, quick = null;
const g = () => S.graph, node = id => g().nodes.find(n => n.id === id), color = p => p === 'mod' ? '#6aa8ff' : { hit: '#ff9a4d', cast: '#ffd36a', crit: '#ff6a6a', kill: '#d88cff', end: '#7fe0b0' }[p];
const effects = (id, lv) => Object.entries(SUP[id][2]).map(([k, v]) => STAT[k](rankVal(k, v, lv)));
const pos = (n, p, out) => { const f = info(n.type), i = (out ? f.out : f.in).indexOf(p); return [n.x + (out ? W : 0), n.y + sy(out ? f.out : f.in, i)]; }, sy = (l, i) => PIC / 2 + ROW * (i - (l.length - 1) / 2);
const toWorld = e => { const r = $('board').getBoundingClientRect(); return [(e.clientX - r.left - view.x) / view.z, (e.clientY - r.top - view.y) / view.z]; };
const curve = (a, b) => { const d = Math.max(40, Math.abs(b[0] - a[0]) * .5); return `M${a[0]} ${a[1]}C${a[0] + d} ${a[1]} ${b[0] - d} ${b[1]} ${b[0]} ${b[1]}`; };
function change(f) { undo.push(JSON.stringify(g())); if (undo.length > 60) undo.shift(); f(); commit(); }
function commit() { recalc(); save(); draw(); }
function add(type, x, y) { const id = g().nodes.reduce((a, n) => Math.max(a, n.id), 0) + 1; g().nodes.push({ id, type, x: Math.round(x), y: Math.round(y), lv: 1 }); return id; }
// Unikalnych wezlow polozysz tylko tyle, ile znalazles
const rare = t => UNODES.includes(t), left = t => rare(t) ? (S.nodes[t] || 0) - g().nodes.filter(n => n.type === t).length : 1e9, can = t => { if (left(t) > 0) return true; G.ui.say('Ten unikalny węzeł jest już w układzie'); return false; };
const wire = w => { if (canWire(g(), w)) g().wires.push(w); };
function remove(ids) { g().nodes = g().nodes.filter(n => !ids.has(n.id)); g().wires = g().wires.filter(w => !ids.has(w[0]) && !ids.has(w[2])); sel = new Set(); }

// Koszty: zawsze ten sam zapis w calym edytorze
const num = v => String(Math.round(v * 10) / 10).replace('.', ','), res = () => CLS[S.cls].res, price = v => v < .05 ? 'bez kosztu' : `${num(v)} ${res()}`, wait = v => v > beat() + .001 ? `${num(v)} s` : `${String(Math.round(beat() * 100) / 100).replace('.', ',')} s`;
const fee = st => st.life_ ? `${num(st.life_)} życia` : price(st.cost_), pay = k => [k.cost > .05 || !k.life ? price(k.cost) : '', k.life ? `${num(k.life)} życia` : ''].filter(Boolean).join(' i ');
const about = t => { const f = info(t); return f.k === 'sup' ? effects(f.id, 1).join(', ') : f.d; };
const kindName = { skill: 'Umiejętność', sup: 'Wspomagacz', logic: 'Logika', src: 'Zdarzenie', key: 'Klawisz' };
const pct = v => `${v > 0 ? '+' : ''}${v}%`, supPct = id => Math.round(((1 + SUP[id][3] / 100) * (1 + (SUP[id][2].cost || 0) / 100) - 1) * 100);
// Umiejetnosc, do ktorej trafi wspomagacz podpiety do wezla id
const heir = (id, seen = new Set()) => { if (seen.has(id)) return null; seen.add(id); const n = node(id); if (!n) return null; if (info(n.type).k === 'skill') return id; for (const w of g().wires) if (w[0] === id && w[1] === 'mod') { const h = heir(w[2], seen); if (h) return h; } return null; };
// Wszystkie umiejetnosci, ktore wzmacnia wspomagacz, i ocena, czy na nie dziala
const heirs = (id, seen = new Set()) => { if (seen.has(id)) return []; seen.add(id); const n = node(id); if (!n) return []; if (info(n.type).k === 'skill') return [id]; return [...new Set(g().wires.filter(w => w[0] === id && w[1] === 'mod').flatMap(w => heirs(w[2], seen)))]; };
const judge = (sk, sup) => check(info(node(sk).type).id, sup, nodeOf(sk).st, fed(sk) && !onKey(sk)), WORD = { yes: 'działa', part: 'częściowo', no: 'nie działa' };
const total = l => l.every(s => s === 'yes') ? 'yes' : l.every(s => s === 'no') ? 'no' : 'part';
const reasons = c => [...new Set(c.bad.map(b => b[1]))].join('; ');
const chip = (t, b) => `<${b ? 'button' : 'span'} class="tg" ${b ? `data-find="#${TAGS[t][0].toLowerCase()}"` : ''} title="${TAGS[t][1]}">${TAGS[t][0]}</${b ? 'button' : 'span'}>`;
const chipsOf = (f, b) => `<div class="tgs">${f.k === 'skill' ? `<span class="tg el-${SKILLS[f.id].el}">${SKILLS[f.id].el}</span>` + tagsOf(f.id).map(t => chip(t, b)).join('') : needs(f.id).length ? needs(f.id).map(t => chip(t, b)).join('') : '<span class="tg">Bez wymaganego tagu</span>'}</div>`;
const tagWords = t => { const f = info(t); return f.k === 'skill' ? [SKILLS[f.id].el, ...tagsOf(f.id).map(x => TAGS[x][0])] : f.k === 'sup' ? needs(f.id).map(x => TAGS[x][0]) : []; };
// Ktore umiejetnosci tej klasy skorzystaja ze wspomagacza
const works = sup => { const l = { yes: [], part: [], no: [] }; for (const id of CLS[S.cls].skills) l[check(id, sup).s].push(SKILLS[id].n); return ['yes', 'part', 'no'].filter(k => l[k].length).map(k => `<p class="fit-${k}"><b>${{ yes: 'Działa', part: 'Częściowo', no: 'Nie działa' }[k]}:</b> ${l[k].length === CLS[S.cls].skills.length ? 'wszystkie Twoje umiejętności' : l[k].join(', ')}</p>`).join(''); };
// Jak nowy wezel polaczy sie z zaznaczonym
function linkTo(t, to) {
  const a = info(t), n = node(to), b = n && info(n.type); if (!b) return null; if (a.k === 'sup') return b.in.includes('mod') ? { mk: id => [id, 'mod', to, 'mod'], left: true } : null;
  if (b.k === 'sup') return a.in.includes('mod') ? { mk: id => [to, 'mod', id, 'mod'] } : null; if (a.k === 'key' || a.k === 'src') return b.in.includes('cast') ? { mk: id => [id, 'cast', to, 'cast'], left: true } : null;
  const p = b.out.find(q => q !== 'mod'); return p && a.in.includes('cast') ? { mk: id => [to, p, id, 'cast'], port: p } : null;
}
const TABS = [['skill', 'Umiejętności'], ['sup', 'Wspomagacze'], ['logic', 'Logika'], ['key', 'Start'], ['uniq', 'Unikalne']], GROUPS = ['Pociski', 'Powtórzenia', 'Obszar', 'Rany', 'Moc', 'Przetrwanie', 'Zasoby', 'Żywioł'];
const LIB = { skill: () => [['', CLS[S.cls].skills.map(s => 'skill:' + s)]], sup: () => GROUPS.map(k => [k, Object.keys(SUP).filter(i => SUP[i][1] === k).map(i => 'sup:' + i)]), logic: () => [['', Object.keys(LOGIC).filter(i => !rare('logic:' + i)).map(i => 'logic:' + i)]], uniq: () => [['', UNODES.filter(t => S.nodes[t])]], key: () => [['Klawisze', Object.keys(KEYS).map(i => 'key:' + i)], ['Zdarzenia', Object.keys(SRC).map(i => 'src:' + i)]] };
function tag(t, to) { // ile many doda ten wezel
  const f = info(t); if (f.k === 'skill') return price(SKILLS[f.id].mana); if (f.k !== 'sup') return ''; const h = to && heir(to); if (!h || nodeOf(h).s.mana < .05) return supPct(f.id) ? pct(supPct(f.id)) + ' kosztu' : 'bez dopłaty';
  const d = costWith(h, f.id) - nodeOf(h).st.cost_; return Math.abs(d) < .05 ? 'bez dopłaty' : `${d > 0 ? '+' : ''}${num(d)} ${res()}`;
}
function tipOf(t, to) { const f = info(t); return `<div class="ihead"><img src="${thumb(t)}" width="88" height="72" alt=""><div><h4>${f.n}</h4><p class="dim">${kindName[f.k]}${f.g ? ', ' + f.g.toLowerCase() : ''}</p></div></div>${f.k === 'sup' ? `<ul>${effects(f.id, 1).map(x => `<li>${x}</li>`).join('')}</ul>` : `<p>${f.d}</p>`}${f.k === 'skill' ? `<p class="cost">${price(SKILLS[f.id].mana)}, odnowienie ${wait(SKILLS[f.id].cd)}</p>` : f.k === 'sup' ? `<p class="cost">Koszt umiejętności: ${supPct(f.id) ? pct(supPct(f.id)) : 'bez zmian'}</p>` : ''}${f.k === 'skill' ? chipsOf(f) : f.k === 'sup' ? chipsOf(f) + fitTip(f.id, to) : ''}`; }
const fitTip = (sup, to) => { const h = to && heir(to); if (!h) return works(sup); const c = judge(h, sup); return `<p class="fit-${c.s}"><b>${info(node(h).type).n}: ${WORD[c.s]}</b>${c.bad.length ? ', ' + reasons(c) : ''}</p>`; };
function picker(root) { // jeden wybor wezlow dla panelu bocznego i okienka przy kablu
  root.innerHTML = '<input type="search" placeholder="Szukaj po nazwie lub działaniu" aria-label="Szukaj węzła"><div class="tabs"></div><div class="chips"></div><button class="only" aria-pressed="false"></button><p class="link"></p><div class="plist"></div>';
  const [inp, tabs, chips, only, link, box] = root.children; let few = false, tab = 'skill', grp = '', o = { ok: () => true, cb() { }, to: () => null }, items = [], hi = 0;
  const mark = () => box.querySelectorAll('.tile').forEach((b, i) => b.classList.toggle('hi', i === hi && document.activeElement === inp));
  const draw = () => {
    const q = inp.value.trim().toLowerCase(), all = k => LIB[k]().map(([h, l]) => [h, l.filter(o.ok)]).filter(([, l]) => l.length), av = TABS.filter(([k]) => all(k).length); if (!av.some(([k]) => k === tab)) tab = av[0]?.[0] || 'skill';
    tabs.innerHTML = av.map(([k, n]) => `<button data-k="${k}" class="k-${k}" aria-pressed="${!q && tab === k}">${n}</button>`).join(''); tabs.hidden = av.length < 2; chips.hidden = !!q || tab !== 'sup'; chips.innerHTML = ['', ...GROUPS].map(k => `<button data-g="${k}" aria-pressed="${grp === k}">${k || 'Wszystkie'}</button>`).join('');
    const to = o.to(), hs = (o.fit || o.to)(), sk = hs && heir(hs), fit = t => { const f = info(t); return sk && f.k === 'sup' ? judge(sk, f.id).s : ''; }, used = {}; for (const n of g().nodes) used[n.type] = (used[n.type] || 0) + 1; items = [];
    const sec = (q ? av.flatMap(([k]) => all(k)) : all(tab).filter(([h]) => tab !== 'sup' || !grp || h === grp)).map(([h, l]) => [h, l.filter(t => !(few && fit(t) === 'no')).filter(t => !q || (q[0] === '#' ? tagWords(t).some(x => ('#' + x.toLowerCase()).startsWith(q)) : (info(t).n + ' ' + about(t) + ' ' + h).toLowerCase().includes(q))).sort((a, b) => (fit(a) === 'no') - (fit(b) === 'no'))]).filter(([, l]) => l.length); hi = 0;
    box.innerHTML = sec.map(([h, l]) => (h ? `<h4>${h}</h4>` : '') + `<div class="tiles">${l.map(t => { items.push(t); const c = tag(t, to), v = fit(t), nd = info(t).k === 'sup' && !sk ? needs(info(t).id).map(x => TAGS[x][0]).join(', ') : ''; return `<button class="tile k-${info(t).k} ${v ? 'f-' + v : ''}" data-i="${items.length - 1}"><img src="${thumb(t)}" width="88" height="72" alt="" draggable="false"><b>${info(t).n}</b>${c ? `<small class="${c[0] === '-' ? 'good' : ''}">${c}</small>` : ''}${v === 'part' || v === 'no' ? `<small class="fit-${v}">${WORD[v]}</small>` : nd ? `<small class="nd">${nd}</small>` : ''}${rare(t) ? `<em title="Użyte i posiadane">${used[t] || 0}/${S.nodes[t]}</em>` : used[t] ? `<em title="Tyle masz w układzie">×${used[t]}</em>` : ''}</button>`; }).join('')}</div>`).join('') || '<p class="dim">Nic nie pasuje.</p>';
    only.hidden = !sk || !items.some(t => info(t).k === 'sup') && !few; only.setAttribute('aria-pressed', few); if (sk) only.textContent = 'Tylko pasujące do: ' + info(node(sk).type).n; const n = to && node(to); link.hidden = !n || !items.some(t => linkTo(t, to)); if (!link.hidden) link.innerHTML = `Klik od razu połączy z: <b>${info(n.type).n}</b>`; mark();
  };
  tabs.onclick = e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.k; inp.value = ''; draw(); box.scrollTop = 0; } }; chips.onclick = e => { const b = e.target.closest('button'); if (b) { grp = b.dataset.g; draw(); box.scrollTop = 0; } };
  only.onclick = () => { few = !few; draw(); box.scrollTop = 0; };
  inp.oninput = draw; inp.onfocus = inp.onblur = mark; inp.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 2, ArrowUp: -2 }[e.key]; if (d && (Math.abs(d) > 1 || !inp.value)) { hi = clamp(hi + d, 0, items.length - 1); mark(); box.querySelector('.hi')?.scrollIntoView({ block: 'nearest' }); e.preventDefault(); } if (e.key === 'Enter' && items[hi]) o.cb(items[hi]); if (e.key === 'Escape') { if (o.esc) o.esc(); else inp.blur(); e.stopPropagation(); } };
  const at = e => { const b = e.target.closest?.('.tile'); return b && items[b.dataset.i]; };
  box.addEventListener('mouseover', e => { const b = e.target.closest('.tile'); if (b && !drag) { const r = root.getBoundingClientRect(); G.ui.tip({ getBoundingClientRect: () => ({ left: r.left, right: r.right, top: b.getBoundingClientRect().top }) }, tipOf(items[b.dataset.i], (o.fit || o.to)())); }; }); box.addEventListener('mouseleave', () => $('tip').hidden = true); let ate = false;
  box.onclick = e => { const t = at(e); if (t && !ate) { $('tip').hidden = true; o.cb(t); } ate = false; };
  box.onpointerdown = e => { const t = at(e); ate = false; if (!t || !o.dragTo || e.button) return; const x0 = e.clientX, y0 = e.clientY; let im = null; // przeciaganie na plansze
    const mv = q => { if (!im && Math.hypot(q.clientX - x0, q.clientY - y0) > 7) { im = new Image(132, 108); im.src = thumb(t); im.className = 'ghost'; document.body.append(im); $('tip').hidden = true; } if (im) { im.style.left = q.clientX - 66 + 'px'; im.style.top = q.clientY - 54 + 'px'; } }, end = q => { removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); if (!im) return; im.remove(); ate = true; setTimeout(() => ate = false, 60); if (q.type === 'pointerup') o.dragTo(t, q); };
    addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end); };
  return { draw, inp, find(v) { tab = 'sup'; inp.value = v; draw(); box.scrollTop = 0; }, open(v, k) { o = { to: () => null, ...v }; if (k) tab = k; inp.value = ''; draw(); box.scrollTop = 0; } };
}
function openMenu(e, from) { // szybkie dodawanie w miejscu upuszczenia kabla
  const m = $('quick'), r = $('board').getBoundingClientRect(); menuAt = { at: toWorld(e), from }; m.hidden = false; m.style.left = clamp(e.clientX - r.left, 4, Math.max(4, r.width - 320)) + 'px'; m.style.top = clamp(e.clientY - r.top, 4, Math.max(4, r.height - 400)) + 'px';
  const ok = t => { if (!from) return true; const f = info(t); return from.out ? f.in.includes(from.port === 'mod' ? 'mod' : 'cast') : from.port === 'mod' ? f.out.includes('mod') : f.out.some(p => p !== 'mod'); };
  quick.open({ ok, cb: choose, esc: () => m.hidden = true, to: () => null, fit: () => from?.port === 'mod' && !from.out ? from.id : null }, from && !from.out && from.port !== 'mod' ? 'key' : 'skill'); quick.inp.focus();
}
function choose(t) { if (!can(t)) return; const { at, from } = menuAt; $('quick').hidden = true; change(() => { const id = add(t, at[0] - (from && !from.out ? W : 0), at[1] - PIC / 2), f = info(t); if (from?.out) wire([from.id, from.port, id, from.port === 'mod' ? 'mod' : 'cast']); else if (from) wire([id, from.port === 'mod' ? 'mod' : f.out.find(p => p !== 'mod'), from.id, from.port]); sel = new Set([id]); }); }

function place() { $('nodes').style.transform = `translate(${view.x}px,${view.y}px) scale(${view.z})`; $('wg').setAttribute('transform', `translate(${view.x} ${view.y}) scale(${view.z})`); const p = `${view.x}px ${view.y}px`, z = `${40 * view.z}px ${40 * view.z}px`; $('board').style.backgroundPosition = `${p},${p},0 0`; $('board').style.backgroundSize = `${z},${z},auto`; }
function wires() {
  $('wg').innerHTML = g().wires.map((w, i) => { const a = node(w[0]), b = node(w[2]), d = curve(pos(a, w[1], true), pos(b, w[3], false)), c = color(w[1]); return `<g class="${sel.has(w[0]) || sel.has(w[2]) ? 'on' : ''}"><path d="${d}" class="w0"/><path d="${d}" class="w1" stroke="${c}"/><path d="${d}" class="w2"/><path d="${d}" class="w3" stroke="${c}"/><path d="${d}" class="grab" data-w="${i}"><title>Kliknij, żeby odłączyć</title></path></g>`; }).join('') + (drag?.k === 'wire' ? `<path d="${drag.out ? curve(drag.a, drag.b) : curve(drag.b, drag.a)}" class="w1" stroke="${color(drag.port)}" stroke-dasharray="9 7"/>` : '');
}
const fed = id => g().wires.some(w => w[2] === id && w[3] === 'cast'); // odpalana impulsem, wiec za darmo
function plate(n, f) { // tabliczka z cena pod bryla
  if (f.k === 'skill') { const st = nodeOf(n.id).st; return onKey(n.id) || !fed(n.id) ? `<p class="plate"><b>${fee(st)}</b><span>${wait(st.cd_)}</span></p>` : '<p class="plate free">z impulsu, za darmo</p>'; }
  if (f.k === 'key') { const k = keyCost(f.id); return k.heads.length ? `<p class="plate ${k.cost > G.vit.maxMana ? 'bad' : ''}"><b>${pay(k)}</b><span>${wait(k.cd)}</span></p>` : '<p class="plate free">nic nie podłączone</p>'; }
  if (f.k === 'sup') { const h = heirs(n.id), p = supPct(f.id), v = h.length && total(h.map(i => judge(i, f.id).s)); return v === 'no' ? '<p class="plate bad">nie działa</p>' : v === 'part' ? '<p class="plate part">częściowo</p>' : h.length ? `<p class="plate">${p ? pct(p) + ' kosztu' : 'bez dopłaty'}</p>` : '<p class="plate free">niepodpięty</p>'; } return '';
}
function draw() {
  const pt = points(), used = new Set(g().wires.flatMap(w => [w[0], w[2]])); $('epts').textContent = `Wolne punkty: ${pt}`; $('tip').hidden = true;
  $('nodes').innerHTML = g().nodes.map(n => { const f = info(n.type), s = (p, out) => { const l = out ? f.out : f.in; return `<i class="sock ${out ? 'o' : 'i'}" data-n="${n.id}" data-p="${p}" data-o="${out ? 1 : ''}" style="top:${sy(l, l.indexOf(p))}px;--c:${color(p)}"><u>${out && f.k !== 'skill' ? 'Wyjście' : NAMES[p]}</u></i>`; };
    return `<div class="gn k-${f.k} ${sel.has(n.id) ? 'sel' : ''} ${used.has(n.id) ? '' : 'idle'}" data-id="${n.id}" style="left:${n.x}px;top:${n.y}px;width:${W}px"><canvas width="${SIZE[0]}" height="${SIZE[1]}" data-t="${n.type}" data-el="${f.k === 'skill' ? nodeOf(n.id).st.el : ''}" data-on="${sel.has(n.id) ? 1 : ''}"></canvas>${n.lv > 1 ? `<em title="Poziom węzła">${n.lv}</em>` : ''}<h5>${f.n}</h5>${plate(n, f)}${f.in.map(p => s(p)).join('')}${f.out.map(p => s(p, true)).join('')}</div>`; }).join('');
  place(); wires(); inspect(); strip(); side?.draw(); paint($('nodes').querySelectorAll('canvas'), 0);
}
// Pasek pod plansza: pelny koszt kazdego klawisza
function strip() {
  const max = G.vit.maxMana, l = [...new Set(g().nodes.filter(n => n.type.startsWith('key:')).map(n => n.type.slice(4)))].sort((a, b) => Object.keys(KEYS).indexOf(a) - Object.keys(KEYS).indexOf(b));
  $('kstrip').innerHTML = l.map(c => { const k = keyCost(c), big = k.cost > max; return `<button data-c="${c}" class="${big ? 'bad' : ''}"><kbd>${c === 'ppm' ? 'PPM' : KEYS[c]}</kbd><span><b>${k.heads.length ? k.heads.map(i => info(node(+i).type).n).join(' + ') : 'nic nie podłączone'}</b>${k.heads.length ? `<small><i class="mana">${pay(k)}</i><i class="time">${wait(k.cd)}</i></small><s><i style="width:${Math.min(100, k.cost / max * 100)}%"></i></s>${big ? `<small>Za drogie: mieścisz ${num(max)}</small>` : ''}` : ''}</span></button>`; }).join('');
  for (const b of $('kstrip').children) b.onclick = () => { const ids = new Set(g().nodes.filter(n => n.type === 'key:' + b.dataset.c).map(n => n.id)); sel = ids.size === 1 ? ids : new Set([[...ids][0]]); draw(); };
}
// Bryly ruszaja sie skokowo, 12 klatek na sekunde, jak w starych grach
let shownT = -1; (function spin(t) { requestAnimationFrame(spin); if ($('tree').hidden) return; const f = Math.floor(t / 83); if (f === shownT) return; const all = [...$('nodes').querySelectorAll('canvas')], l = shownT < 0 ? all : all.filter(c => c.dataset.on || c.closest('.gn').matches(':hover') || c.dataset.was); shownT = f; for (const c of l) { const h = c.dataset.on || c.closest('.gn').matches(':hover'); c.dataset.on = h ? 1 : ''; if (h) c.dataset.was = 1; else delete c.dataset.was; if (c.closest('.sel')) c.dataset.on = 1; } if (l.length) paint(l, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : t / 1000); })(0);
// Rozpiska: z czego bierze sie koszt i odnowienie
function bill(c) {
  const { st, s } = c, sc = -st.costs.reduce((a, x) => a + x[2], 0) + st.cost, scd = st.cd - st.costs.reduce((a, x) => a + x[3], 0), cdr = (nodeOf(c.id).st.cd_ && s.cd ? Math.round((s.cd / st.cd_ - 1) * 100) - st.costs.reduce((a, x) => a + x[3], 0) : scd), row = (a, b, k = '') => `<dt class="${k}">${a}</dt><dd class="${k}">${b}</dd>`;
  let h = '<h4>Koszt</h4><dl class="bill">' + row('Podstawa', price(s.mana)); if (s.mana) { for (const [n, p, q] of st.costs) { const v = Math.round(((1 + p / 100) * (1 + q / 100) - 1) * 100); if (v) h += row(n, pct(v), v < 0 ? 'good' : ''); } if (Math.round(sc)) h += row('Przedmioty i dary', pct(Math.round(sc)), sc < 0 ? 'good' : ''); } h += row('Razem', fee(st), 'sum') + '</dl>';
  h += '<h4>Odnowienie</h4><dl class="bill">'; if (!s.cd) h += row('Tylko tempo ' + CLS[S.cls].act, wait(0), 'sum'); else { h += row('Podstawa', num(s.cd) + ' s'); for (const [n, , , q] of st.costs) if (q) h += row(n, pct(q) + ' szybciej', 'good'); if (cdr) h += row('Przedmioty i dary', `${pct(cdr)} szybciej`, cdr > 0 ? 'good' : ''); h += row('Razem', wait(st.cd_), 'sum'); } return h + '</dl>';
}
function inspect() {
  const n = sel.size === 1 && node([...sel][0]), box = $('insp'), dot = (p, t) => `<li><i class="dot" style="--c:${color(p)}"></i>${t}</li>`;
  if (!n) { box.innerHTML = `<h3>${sel.size > 1 ? 'Zaznaczone: ' + sel.size : 'Jak to działa'}</h3><p>Połącz klawisz z umiejętnością. Jej zdarzenia mogą odpalać kolejne.</p><ul class="legend">${dot('cast', 'Impuls: uruchamia')}${dot('mod', 'Wspomaganie: wzmacnia')}${dot('hit', 'Trafienie')}${dot('crit', 'Krytyk')}${dot('kill', 'Zabicie')}${dot('end', 'Koniec')}</ul><p>Klawisz płaci za wszystkie umiejętności, które do niego podepniesz. Odpalone zdarzeniem są za darmo, ale każde ogniwo ma 65% siły poprzedniego.</p><p>Tagi mówią, co działa: wspomagacz z tagiem Pocisk wzmocni tylko umiejętność z tym tagiem. Kliknij tag, żeby zobaczyć pasujące węzły.</p><p class="dim">Dwuklik: dodaj. Kółko: zoom. Shift: zaznacz kilka. Delete: usuń. Shift+D: powiel. Ctrl+Z: cofnij. Klik w kabel: odłącz.</p>`; return; }
  const f = info(n.type), c = nodeOf(n.id), can = f.k === 'skill' || f.k === 'sup'; let h = `<div class="ihead"><img src="${thumb(n.type)}" width="88" height="72" alt=""><div><h3>${f.n}</h3><p class="dim">${kindName[f.k]}</p></div></div>${f.d ? `<p>${f.d}</p>` : ''}`;
  if (can) h += chipsOf(f, true);
  if (can) h += `<div class="rank"><button id="r-minus" ${n.lv < 2 ? 'disabled' : ''} aria-label="Zabierz punkt">−</button><span>Poziom ${n.lv}</span><button id="r-plus" ${points() < 1 ? 'disabled' : ''} aria-label="Dodaj punkt">+</button></div>`;
  if (f.k === 'skill') { const st = c.st, w = g().nodes.filter(m => info(m.type).k === 'sup' && heirs(m.id).includes(n.id)).map(m => [info(m.type), judge(n.id, info(m.type).id)]).filter(x => x[1].s !== 'yes'); if (w.length) h += '<h4>Wspomagacze z ograniczeniem</h4>' + w.map(([a, b]) => `<p class="fit-${b.s}"><b>${a.n}: ${WORD[b.s]}</b>, ${reasons(b)}</p>`).join(''); if (!onKey(n.id) && fed(n.id)) h += '<p class="cost">Odpala ją impuls, więc nic nie kosztuje i nie czeka na odnowienie. Rozpiska obowiązuje po podpięciu do klawisza.</p>'; h += bill(c) + `<h4>Działanie</h4><dl class="bill"><dt>Obrażenia</dt><dd>${num(st.power)}</dd><dt>Żywioł</dt><dd>${st.el}</dd></dl><ul>${Object.keys(STAT).filter(k => !['more', 'el', 'dmg', 'cost', 'cd', 'lvl'].includes(k) && st[k]).map(k => `<li>${STAT[k](Math.round(st[k] * 10) / 10)}</li>`).join('')}</ul>`; }
  if (f.k === 'key') { const k = keyCost(f.id), max = G.vit.maxMana; if (k.heads.length) { h += `<h4>Koszt naciśnięcia</h4><dl class="bill">${k.heads.map(i => `<dt>${info(node(+i).type).n}</dt><dd>${fee(nodeOf(i).st)}</dd>`).join('')}<dt class="sum">Razem</dt><dd class="sum">${pay(k)}</dd></dl>`; h += k.cost > max ? `<p class="bad">Za drogie: mieścisz tylko ${num(max)} ${res()}. ${(l => l.length ? 'Zadziała samo: ' + l.map(i => info(node(+i).type).n).join(', ') + '.' : 'Klawisz nie zadziała.')(k.heads.filter(i => nodeOf(i).st.cost_ <= .01))}</p>` : k.cost > .05 ? `<p>Pełny pasek starcza na ${Math.floor(max / k.cost)}×.</p>` : ''; h += `<h4>Odnowienie</h4><dl class="bill">${k.heads.map(i => `<dt>${info(node(+i).type).n}</dt><dd>${wait(nodeOf(i).st.cd_)}</dd>`).join('')}</dl>${k.heads.length > 1 ? '<p class="dim">Każda odnawia się osobno. Płacisz tylko za te, które są gotowe.</p>' : ''}`; } }
  if (f.k === 'sup') { const t = heir(n.id), hs = heirs(n.id); h += hs.length ? hs.map(i => { const c = judge(i, f.id); return `<p class="fit-${c.s}"><b>${info(node(i).type).n}: ${WORD[c.s]}</b>${c.bad.length ? ', ' + reasons(c) : ''}</p>`; }).join('') : works(f.id); h += `<ul>${effects(f.id, n.lv).map(x => `<li>${x}</li>`).join('')}</ul><p class="cost">Koszt umiejętności: ${supPct(f.id) ? pct(supPct(f.id)) : 'bez zmian'}</p>${t ? `<p>${info(node(t).type).n}: razem ${fee(nodeOf(t).st)}, ${wait(nodeOf(t).st.cd_)}</p>` : ''}`; }
  box.innerHTML = h + '<div class="row"><button id="n-dup">Powiel</button><button id="n-del">Usuń</button></div>';
  box.querySelectorAll('[data-find]').forEach(b => b.onclick = () => side.find(b.dataset.find));
  if (can) { $('r-plus').onclick = () => { if (points() > 0) change(() => n.lv++); }; $('r-minus').onclick = () => { if (n.lv > 1) change(() => n.lv--); }; } $('n-dup').onclick = dup; $('n-del').onclick = () => change(() => remove(sel));
}
const dup = () => { if (sel.size) change(() => { const m = {}; for (const id of sel) { const n = node(id); if (left(n.type) < 1) continue; m[id] = add(n.type, n.x + 40, n.y + 40); } for (const w of [...g().wires]) if (m[w[2]]) wire([m[w[0]] || w[0], w[1], m[w[2]], w[3]]); sel = new Set(Object.values(m)); }); };
function fit() { const l = g().nodes, r = $('board').getBoundingClientRect(); if (!l.length) return place(); const x0 = Math.min(...l.map(n => n.x)) - 40, y0 = Math.min(...l.map(n => n.y)) - 40, x1 = Math.max(...l.map(n => n.x)) + W + 40, y1 = Math.max(...l.map(n => n.y)) + 220; view.z = clamp(Math.min(r.width / (x1 - x0), r.height / (y1 - y0)), .2, 1.1); view.x = (r.width - (x1 + x0) * view.z) / 2; view.y = (r.height - (y1 + y0) * view.z) / 2; place(); }

const B = $('board');
B.addEventListener('pointerdown', e => {
  $('tip').hidden = true;  if (e.target.closest('#quick')) return; $('quick').hidden = true; const s = e.target.closest('.sock'), n = e.target.closest('.gn'), w = e.target.closest('.grab'); if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  if (s) { let id = +s.dataset.n, port = s.dataset.p, out = !!s.dataset.o; const i = out ? -1 : g().wires.findLastIndex(q => q[2] === id && q[3] === port); if (i >= 0) { const q = g().wires[i]; change(() => g().wires.splice(i, 1)); id = q[0]; port = q[1]; out = true; } drag = { k: 'wire', id, port, out, a: pos(node(id), port, out), b: toWorld(e) }; B.classList.add('wiring'); }
  else if (n) { const id = +n.dataset.id; if (e.shiftKey) sel.has(id) ? sel.delete(id) : sel.add(id); else if (!sel.has(id)) sel = new Set([id]); drag = { k: 'node', at: toWorld(e), from: [...sel].map(i => [i, node(i).x, node(i).y]), was: JSON.stringify(g()) }; draw(); }
  else if (w && e.button === 0) { change(() => g().wires.splice(+w.dataset.w, 1)); return; }
  else { drag = { k: 'pan', x: e.clientX - view.x, y: e.clientY - view.y, moved: false }; }
  B.setPointerCapture(e.pointerId); e.preventDefault();
});
B.addEventListener('pointermove', e => {
  if (!drag) return; if (drag.k === 'pan') { view.x = e.clientX - drag.x; view.y = e.clientY - drag.y; drag.moved = true; place(); }
  if (drag.k === 'node') { const p = toWorld(e); for (const [id, x, y] of drag.from) { const n = node(id); n.x = Math.round(x + p[0] - drag.at[0]); n.y = Math.round(y + p[1] - drag.at[1]); const el = $('nodes').querySelector(`[data-id="${id}"]`); el.style.left = n.x + 'px'; el.style.top = n.y + 'px'; } drag.moved = true; wires(); }
  if (drag.k === 'wire') { drag.b = toWorld(e); drag.moved = true; wires(); }
});
const drop = e => {
  const d = drag; drag = null; B.classList.remove('wiring'); if (!d) return; if (d.k === 'pan' && !d.moved && sel.size) { sel = new Set(); draw(); } if (d.k === 'node' && d.moved) { undo.push(d.was); save(); }
  if (d.k !== 'wire') return; const t = document.elementFromPoint(e.clientX, e.clientY), s = t?.closest('.sock'), n = t?.closest('.gn'); let to = null;
  if (s && !!s.dataset.o !== d.out) to = [+s.dataset.n, s.dataset.p]; else if (n) { const f = info(node(+n.dataset.id).type), want = d.port === 'mod' ? p => p === 'mod' : p => p !== 'mod', p = (d.out ? f.in : f.out).find(want); if (p) to = [+n.dataset.id, p]; }
  if (to) { const w = d.out ? [d.id, d.port, to[0], to[1]] : [to[0], to[1], d.id, d.port]; if (canWire(g(), w)) return change(() => wire(w)); } else if (!n && d.moved && t?.closest('#board')) openMenu(e, d); wires();
};
B.addEventListener('pointerup', drop); B.addEventListener('pointercancel', () => { drag = null; B.classList.remove('wiring'); wires(); });
B.addEventListener('dblclick', e => { if (!e.target.closest('.gn,.grab,#quick')) openMenu(e, null); });
B.addEventListener('wheel', e => { if (e.target.closest('#quick')) return; e.preventDefault(); const r = B.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, z = clamp(view.z * (e.deltaY < 0 ? 1.12 : 1 / 1.12), .15, 1.8); view.x = x - (x - view.x) * z / view.z; view.y = y - (y - view.y) * z / view.z; view.z = z; place(); }, { passive: false });
const back = () => { const u = undo.pop(); if (u) { S.graph = JSON.parse(u); sel = new Set(); commit(); } };
export function editorKey(e) { // zwraca true, gdy edytor obsluzyl klawisz
  if (e.target.matches?.('input[type=search]')) return true; if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { back(); e.preventDefault(); return true; }
  if (/^(Delete|Backspace)$/.test(e.code) && sel.size) { change(() => remove(sel)); return true; } if (e.shiftKey && e.code === 'KeyD') { dup(); return true; } return false;
}
$('e-undo').onclick = back; $('e-fit').onclick = fit; $('e-reset').onclick = () => { change(() => { S.graph = starter(S.cls); sel = new Set(); }); fit(); };
// Dodanie z listy: obok zaznaczonego wezla, w wolnym miejscu i od razu z kablem
const target = () => sel.size === 1 ? [...sel][0] : null;
function spot(x, y) { let i = 0; while (i++ < 60 && g().nodes.some(n => Math.abs(n.x - x) < W + 24 && Math.abs(n.y - y) < 196)) y += 40; return [x, y]; }
function put(t, to, at) {
  if (!can(t)) return;
  const l = to && linkTo(t, to), n = l && node(to), r = B.getBoundingClientRect(); change(() => { const [x, y] = at || (n ? spot(n.x + (l.left ? -1 : 1) * (W + 90), n.y) : spot((r.width / 2 - view.x) / view.z - W / 2, (r.height / 2 - view.y) / view.z - 90)), id = add(t, x, y); if (l) wire(l.mk(id)); if (!l || info(t).k !== 'sup') sel = new Set([id]); });
  const q = g().nodes.at(-1), sx = q.x * view.z + view.x, sY = q.y * view.z + view.y; if (sx < 0 || sY < 0 || sx + W * view.z > r.width || sY + 190 * view.z > r.height) fit();
}
side = picker($('libp')); quick = picker($('quick'));
const library = () => side.open({ ok: () => true, to: target, cb: t => put(t, target()), dragTo: (t, e) => { const h = document.elementFromPoint(e.clientX, e.clientY), n = h?.closest('.gn'); if (!h?.closest('#board')) return; const p = toWorld(e); put(t, n ? +n.dataset.id : null, n ? null : [p[0] - W / 2, p[1] - PIC / 2]); } });
$('nodes').addEventListener('mouseover', e => { const n = e.target.closest('.gn'); if (n === over) return; over = n; if (!n || drag || sel.has(+n.dataset.id)) { $('tip').hidden = true; return; } const m = node(+n.dataset.id), f = info(m.type), c = nodeOf(m.id); G.ui.tip(n, `<h4>${f.n}</h4>${f.k === 'sup' ? `<ul>${effects(f.id, m.lv).map(x => `<li>${x}</li>`).join('')}</ul>` : `<p>${f.d}</p>`}${f.k === 'skill' ? `<p class="cost">${onKey(m.id) || !fed(m.id) ? `${fee(c.st)}, odnowienie ${wait(c.st.cd_)}` : 'Z impulsu, za darmo'}</p>` : ''}`); });
$('nodes').addEventListener('mouseleave', () => { over = null; $('tip').hidden = true; });
export function openEditor() { sel = new Set(); undo = []; $('quick').hidden = true; library(); draw(); fit(); }
