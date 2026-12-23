import { SKILLS, CLS, STAT } from './data.js';
import { SUP, LOGIC, SRC, KEYS, EVENTS, info, canWire, starter } from './graph.js';
import { G, S, points, recalc, save } from './state.js';
import { nodeOf, rankVal } from './skills.js';
import { clamp } from './util.js';
const $ = id => document.getElementById(id), W = 196, HEAD = 36, ROW = 26, NAMES = { cast: 'Impuls', mod: 'Wspomaganie', ...EVENTS };
const view = { x: 60, y: 60, z: .8 }; let sel = new Set(), drag = null, undo = [], menuAt = null;
const g = () => S.graph, node = id => g().nodes.find(n => n.id === id), color = p => p === 'mod' ? '#6aa8ff' : { hit: '#ff9a4d', cast: '#ffd36a', crit: '#ff6a6a', kill: '#d88cff', end: '#7fe0b0' }[p];
const effects = (id, lv) => Object.entries(SUP[id][2]).map(([k, v]) => STAT[k](rankVal(k, v, lv)));
const pos = (n, p, out) => { const f = info(n.type), i = (out ? f.out : f.in).indexOf(p); return [n.x + (out ? W : 0), n.y + HEAD + ROW * (i + .5)]; };
const toWorld = e => { const r = $('board').getBoundingClientRect(); return [(e.clientX - r.left - view.x) / view.z, (e.clientY - r.top - view.y) / view.z]; };
const curve = (a, b) => { const d = Math.max(40, Math.abs(b[0] - a[0]) * .5); return `M${a[0]} ${a[1]}C${a[0] + d} ${a[1]} ${b[0] - d} ${b[1]} ${b[0]} ${b[1]}`; };
function change(f) { undo.push(JSON.stringify(g())); if (undo.length > 60) undo.shift(); f(); commit(); }
function commit() { recalc(); save(); draw(); }
function add(type, x, y) { const id = g().nodes.reduce((a, n) => Math.max(a, n.id), 0) + 1; g().nodes.push({ id, type, x: Math.round(x), y: Math.round(y), lv: 1 }); return id; }
const wire = w => { if (canWire(g(), w)) g().wires.push(w); };
function remove(ids) { g().nodes = g().nodes.filter(n => !ids.has(n.id)); g().wires = g().wires.filter(w => !ids.has(w[0]) && !ids.has(w[2])); sel = new Set(); }

const LIB = () => [['Umiejętności', CLS[S.cls].skills.map(s => 'skill:' + s)], ...['Pociski', 'Powtórzenia', 'Obszar', 'Rany', 'Moc', 'Przetrwanie', 'Żywioł'].map(k => ['Wspomagacze: ' + k.toLowerCase(), Object.keys(SUP).filter(i => SUP[i][1] === k).map(i => 'sup:' + i)]), ['Logika', Object.keys(LOGIC).map(i => 'logic:' + i)], ['Zdarzenia', Object.keys(SRC).map(i => 'src:' + i)], ['Klawisze', Object.keys(KEYS).map(i => 'key:' + i)]];
const about = t => { const f = info(t); return f.k === 'sup' ? effects(f.id, 1).join(', ') : f.d; };
function list(box, q, ok, cb) {
  q = q.trim().toLowerCase(); const items = []; box.innerHTML = LIB().map(([h, l]) => { l = l.filter(t => ok(t) && (!q || (info(t).n + ' ' + about(t) + ' ' + h).toLowerCase().includes(q))); return l.length ? `<h4>${h}</h4>` + l.map(t => { items.push(t); return `<button class="li k-${t.split(':')[0]}"><b>${info(t).n}</b><small>${about(t)}</small></button>`; }).join('') : ''; }).join('') || '<p class="dim">Nic nie pasuje.</p>';
  box.querySelectorAll('.li').forEach((b, i) => b.onclick = () => cb(items[i])); return items;
}
function openMenu(e, from) { // szybkie dodawanie w miejscu upuszczenia kabla
  const m = $('quick'), r = $('board').getBoundingClientRect(); menuAt = { at: toWorld(e), from }; m.hidden = false; m.style.left = clamp(e.clientX - r.left, 4, r.width - 290) + 'px'; m.style.top = clamp(e.clientY - r.top, 4, Math.max(4, r.height - 340)) + 'px';
  const ok = t => { if (!from) return true; const f = info(t); return from.out ? f.in.includes(from.port === 'mod' ? 'mod' : 'cast') : from.port === 'mod' ? f.out.includes('mod') : f.out.some(p => p !== 'mod'); };
  const fill = () => list($('qlist'), $('qfind').value, ok, choose); $('qfind').value = ''; let items = fill(); $('qfind').oninput = () => items = fill(); $('qfind').onkeydown = ev => { if (ev.key === 'Enter' && items[0]) choose(items[0]); if (ev.key === 'Escape') { m.hidden = true; ev.stopPropagation(); } }; $('qfind').focus();
}
function choose(t) { const { at, from } = menuAt; $('quick').hidden = true; change(() => { const id = add(t, at[0] - (from && !from.out ? W : 0), at[1] - HEAD - 12), f = info(t); if (from?.out) wire([from.id, from.port, id, from.port === 'mod' ? 'mod' : 'cast']); else if (from) wire([id, from.port === 'mod' ? 'mod' : f.out.find(p => p !== 'mod'), from.id, from.port]); sel = new Set([id]); }); }

function place() { $('nodes').style.transform = `translate(${view.x}px,${view.y}px) scale(${view.z})`; $('wg').setAttribute('transform', `translate(${view.x} ${view.y}) scale(${view.z})`); $('board').style.backgroundPosition = `${view.x}px ${view.y}px`; $('board').style.backgroundSize = `${40 * view.z}px ${40 * view.z}px`; }
function wires() {
  $('wg').innerHTML = g().wires.map((w, i) => { const a = node(w[0]), b = node(w[2]), d = curve(pos(a, w[1], true), pos(b, w[3], false)); return `<path d="${d}" stroke="${color(w[1])}" class="${sel.has(w[0]) || sel.has(w[2]) ? 'on' : ''}"/><path d="${d}" class="grab" data-w="${i}"><title>Kliknij, żeby odłączyć</title></path>`; }).join('') + (drag?.k === 'wire' ? `<path d="${drag.out ? curve(drag.a, drag.b) : curve(drag.b, drag.a)}" stroke="${color(drag.port)}" stroke-dasharray="7 6"/>` : '');
}
function draw() {
  const pt = points(), used = new Set(g().wires.flatMap(w => [w[0], w[2]])); $('epts').textContent = `Wolne punkty: ${pt}`;
  $('nodes').innerHTML = g().nodes.map(n => { const f = info(n.type), s = (p, out) => `<i class="sock ${out ? 'o' : 'i'}" data-n="${n.id}" data-p="${p}" data-o="${out ? 1 : ''}" style="top:${HEAD + ROW * ((out ? f.out : f.in).indexOf(p) + .5)}px;background:${color(p)}"></i>`, rows = Math.max(f.in.length, f.out.length);
    return `<div class="gn k-${f.k} ${sel.has(n.id) ? 'sel' : ''} ${used.has(n.id) ? '' : 'idle'}" data-id="${n.id}" style="left:${n.x}px;top:${n.y}px;width:${W}px"><header>${f.k === 'skill' ? `<svg viewBox="0 0 24 24"><path d="${SKILLS[f.id].icon}" fill="currentColor" fill-rule="evenodd"/></svg>` : ''}<b>${f.n}</b>${n.lv > 1 ? `<em>${n.lv}</em>` : ''}</header>${Array.from({ length: rows }, (_, i) => `<div class="gr"><span>${f.in[i] ? NAMES[f.in[i]] : ''}</span><span>${f.out[i] ? f.k === 'sup' || f.k === 'logic' || f.k === 'src' || f.k === 'key' ? 'Wyjście' : NAMES[f.out[i]] : ''}</span></div>`).join('')}${f.k === 'sup' ? `<p>${effects(f.id, n.lv).join('<br>')}</p>` : ''}${f.in.map(p => s(p)).join('')}${f.out.map(p => s(p, true)).join('')}</div>`; }).join('');
  place(); wires(); inspect();
}
function inspect() {
  const n = sel.size === 1 && node([...sel][0]), box = $('insp'); if (!n) { box.innerHTML = `<h3>${sel.size > 1 ? 'Zaznaczone: ' + sel.size : 'Jak to działa'}</h3><p>Połącz <b style="color:${color('cast')}">klawisz</b> z umiejętnością, a potem jej zdarzenia z kolejnymi umiejętnościami. Wspomagacze wpinaj w <b style="color:${color('mod')}">niebieskie</b> gniazdo. Mogą iść jeden za drugim.</p><p>Przeciągnij kabel w puste miejsce, żeby od razu dodać pasujący węzeł. Kliknięcie w kabel go odłącza.</p><p class="dim">Dwuklik: dodaj. Kółko: zoom. Shift: zaznacz kilka. Delete: usuń. Shift+D: powiel. Ctrl+Z: cofnij.</p><p class="dim">Umiejętność odpalona zdarzeniem nic nie kosztuje. Każde kolejne ogniwo ma 65% siły poprzedniego.</p>`; return; }
  const f = info(n.type), c = nodeOf(n.id), can = f.k === 'skill' || f.k === 'sup'; let h = `<h3>${f.n}</h3>${f.d ? `<p>${f.d}</p>` : ''}`;
  if (f.k === 'skill') { const st = c.st, r = v => String(Math.round(v * 10) / 10).replace('.', ','); h += `<dl><dt>Obrażenia</dt><dd>${r(st.power)}</dd><dt>Żywioł</dt><dd>${st.el}</dd><dt>Koszt</dt><dd>${r(st.cost_)}</dd><dt>Odnowienie</dt><dd>${c.s.cd ? r(st.cd_) + ' s' : 'brak'}</dd></dl><p class="dim">${st.sups.length ? 'Wspomagacze: ' + st.sups.join(', ') : 'Bez wspomagaczy'}</p><ul>${Object.keys(STAT).filter(k => !['more', 'el', 'dmg', 'cost', 'cd', 'lvl'].includes(k) && st[k]).map(k => `<li>${STAT[k](Math.round(st[k] * 10) / 10)}</li>`).join('')}</ul>`; }
  if (f.k === 'sup') h += `<ul>${effects(f.id, n.lv).map(t => `<li>${t}</li>`).join('')}</ul>${SUP[f.id][3] ? `<p class="dim">Koszt umiejętności: +${SUP[f.id][3]}%</p>` : ''}`;
  if (can) h += `<div class="rank"><button id="r-minus" ${n.lv < 2 ? 'disabled' : ''} aria-label="Zabierz punkt">−</button><span>Poziom ${n.lv}</span><button id="r-plus" ${points() < 1 ? 'disabled' : ''} aria-label="Dodaj punkt">+</button></div>`;
  box.innerHTML = h + '<div class="row"><button id="n-dup">Powiel</button><button id="n-del">Usuń</button></div>';
  if (can) { $('r-plus').onclick = () => { if (points() > 0) change(() => n.lv++); }; $('r-minus').onclick = () => { if (n.lv > 1) change(() => n.lv--); }; } $('n-dup').onclick = dup; $('n-del').onclick = () => change(() => remove(sel));
}
const dup = () => { if (sel.size) change(() => { const m = {}; for (const id of sel) { const n = node(id); m[id] = add(n.type, n.x + 40, n.y + 40); } for (const w of [...g().wires]) if (m[w[2]]) wire([m[w[0]] || w[0], w[1], m[w[2]], w[3]]); sel = new Set(Object.values(m)); }); };
function fit() { const l = g().nodes, r = $('board').getBoundingClientRect(); if (!l.length) return place(); const x0 = Math.min(...l.map(n => n.x)) - 40, y0 = Math.min(...l.map(n => n.y)) - 40, x1 = Math.max(...l.map(n => n.x)) + W + 40, y1 = Math.max(...l.map(n => n.y)) + 190; view.z = clamp(Math.min(r.width / (x1 - x0), r.height / (y1 - y0)), .2, 1.1); view.x = (r.width - (x1 + x0) * view.z) / 2; view.y = (r.height - (y1 + y0) * view.z) / 2; place(); }

const B = $('board');
B.addEventListener('pointerdown', e => {
  if (e.target.closest('#quick')) return; $('quick').hidden = true; const s = e.target.closest('.sock'), n = e.target.closest('.gn'), w = e.target.closest('.grab'); if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  if (s) { let id = +s.dataset.n, port = s.dataset.p, out = !!s.dataset.o; const i = out ? -1 : g().wires.findLastIndex(q => q[2] === id && q[3] === port); if (i >= 0) { const q = g().wires[i]; change(() => g().wires.splice(i, 1)); id = q[0]; port = q[1]; out = true; } drag = { k: 'wire', id, port, out, a: pos(node(id), port, out), b: toWorld(e) }; }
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
  const d = drag; drag = null; if (!d) return; if (d.k === 'pan' && !d.moved && sel.size) { sel = new Set(); draw(); } if (d.k === 'node' && d.moved) { undo.push(d.was); save(); }
  if (d.k !== 'wire') return; const t = document.elementFromPoint(e.clientX, e.clientY), s = t?.closest('.sock'), n = t?.closest('.gn'); let to = null;
  if (s && !!s.dataset.o !== d.out) to = [+s.dataset.n, s.dataset.p]; else if (n) { const f = info(node(+n.dataset.id).type), want = d.port === 'mod' ? p => p === 'mod' : p => p !== 'mod', p = (d.out ? f.in : f.out).find(want); if (p) to = [+n.dataset.id, p]; }
  if (to) { const w = d.out ? [d.id, d.port, to[0], to[1]] : [to[0], to[1], d.id, d.port]; if (canWire(g(), w)) return change(() => wire(w)); } else if (!n && d.moved && t?.closest('#board')) openMenu(e, d); wires();
};
B.addEventListener('pointerup', drop); B.addEventListener('pointercancel', () => { drag = null; wires(); });
B.addEventListener('dblclick', e => { if (!e.target.closest('.gn,.grab,#quick')) openMenu(e, null); });
B.addEventListener('wheel', e => { if (e.target.closest('#quick')) return; e.preventDefault(); const r = B.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, z = clamp(view.z * (e.deltaY < 0 ? 1.12 : 1 / 1.12), .15, 1.8); view.x = x - (x - view.x) * z / view.z; view.y = y - (y - view.y) * z / view.z; view.z = z; place(); }, { passive: false });
const back = () => { const u = undo.pop(); if (u) { S.graph = JSON.parse(u); sel = new Set(); commit(); } };
export function editorKey(e) { // zwraca true, gdy edytor obsluzyl klawisz
  if (e.target.matches?.('input[type=search]')) return true; if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { back(); e.preventDefault(); return true; }
  if (/^(Delete|Backspace)$/.test(e.code) && sel.size) { change(() => remove(sel)); return true; } if (e.shiftKey && e.code === 'KeyD') { dup(); return true; } return false;
}
$('e-undo').onclick = back; $('e-fit').onclick = fit; $('e-reset').onclick = () => { change(() => { S.graph = starter(S.cls); sel = new Set(); }); fit(); };
$('find').oninput = () => library();
const library = () => list($('lib'), $('find').value, () => true, t => { const r = B.getBoundingClientRect(), k = g().nodes.length % 6 * 26; change(() => { sel = new Set([add(t, (r.width / 2 - view.x) / view.z - W / 2 + k, (r.height / 2 - view.y) / view.z - 60 + k)]); }); });
export function openEditor() { sel = new Set(); undo = []; $('quick').hidden = true; library(); draw(); fit(); }
