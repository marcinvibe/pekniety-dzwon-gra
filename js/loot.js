import * as THREE from 'three';
import { makeItem, RAR } from './items.js';
import { itemModel } from './models.js';
import { UNODES, info } from './graph.js';
import { G, S, mod, save } from './state.js';
import { rnd, pick, glow, TAU } from './util.js';
export const BAG = 30, STASH = 60;
const drops = [], beam = new THREE.CylinderGeometry(.06, .13, 4.5, 4, 1, true).translate(0, 2.25, 0), v = new THREE.Vector3();
const mats = RAR.map(([, c]) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false }));
const nodeG = new THREE.OctahedronGeometry(.3), nodeR = new THREE.TorusGeometry(.42, .05, 4, 6), nodeM = glow(0xe0a0ff, 1.3), nodeN = glow(0xffc860, 1.2);
const nodeModel = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(nodeG, nodeM), new THREE.Mesh(nodeR, nodeN)); return g; };
// Unikalny wezel: rzadki lup, czesciej taki, ktorego jeszcze nie masz
export function dropNode(x, z) { const type = pick(UNODES.flatMap(t => S.nodes[t] ? [t] : [t, t, t])); dropItem(x, z, { node: type, name: `Węzeł: ${info(type).n}`, rar: 3, slot: '' }); G.snd.loot(3); }
export function dropItem(x, z, it) {
  let tx = x, tz = z; for (let i = 0; i < 12; i++) { const a = rnd(TAU), r = rnd(.5, 2.4); if (G.world.free(x + Math.cos(a) * r, z + Math.sin(a) * r, .4)) { tx = x + Math.cos(a) * r; tz = z + Math.sin(a) * r; break; } }
  const o = new THREE.Group(); const m = it.node ? nodeModel() : itemModel(it, S.cls === 'war'); m.rotation.set(it.slot === 'wand' ? 1.1 : .5, 0, 0); const sp = new THREE.Group(); sp.add(m); o.add(sp); if (it.rar > 1) o.add(new THREE.Mesh(beam, mats[it.rar])); G.scene.add(o);
  const el = document.createElement('button'); el.className = 'drop r' + it.rar + (it.node ? ' node' : ''); el.textContent = it.name; const d = { it, o, el, x, z, tx, tz, t: 0 }; el.addEventListener('click', () => G.goal({ x: d.tx, z: d.tz, t: 0, d: 1e9, drop: d })); document.getElementById('drops').append(el); drops.push(d);
}
export function chestDrops(x, z, w) { if (Math.random() < .03) dropNode(x, z); const l = w + Math.floor(S.lvl / 3); for (let i = 0; i < 3; i++) G.later(i * .12, () => { const it = makeItem(S.cls, l, mod('mf') + 150, i ? 0 : 1); dropItem(x, z, it); if (it.rar > 1) G.snd.loot(it.rar); }); }
export function rollDrops(e) {
  if (Math.random() < (e.T.boss ? .2 : e.type === 'thief' ? .12 : e.elite ? .01 : .0008)) dropNode(e.x, e.z);
  const mf = mod('mf'), l = e.w + Math.floor(S.lvl / 3), k = e.T.boss ? 6 : e.type === 'thief' ? 4 : e.elite ? 2 : Math.random() < ({ brute: .22, furnace: .5, swarm: .015, lumplet: .015 }[e.type] ?? .07) ? 1 : 0;
  for (let i = 0; i < k; i++) G.later(i * .1 + .1, () => { const it = makeItem(S.cls, l, mf + (e.T.boss ? 200 : e.elite ? 80 : 0), e.T.boss && !i ? 2 : e.elite && !i ? 1 : 0); dropItem(e.x, e.z, it); if (it.rar > 1) G.snd.loot(it.rar); });
}
const takeNode = d => { const t = d.it.node; S.nodes[t] = (S.nodes[t] || 0) + 1; remove(d); };
export function take(d) {
  if (d.it.node) { G.ui.say(`Nowy węzeł: ${info(d.it.node).n} (K)`, true); G.snd.level(); takeNode(d); save(); return true; }
  if (S.bag.length >= BAG) { G.ui.say('Plecak jest pełny'); return false; } S.bag.push(d.it); if (d.it.rar > 2 && !S.found.includes(d.it.name)) G.ui.say(`Nowe w kolekcji: ${d.it.name}`); G.snd.loot(d.it.rar); remove(d); save(); G.ui.dirty = true; return true;
}
function remove(d) { G.scene.remove(d.o); d.el.remove(); drops.splice(drops.indexOf(d), 1); }
export function takeNear() { for (const d of drops.filter(d => Math.hypot(d.tx - G.hero.x, d.tz - G.hero.z) < 4.5)) if (!take(d)) break; }
export function updateLoot(dt) {
  const used = [];
  for (const d of drops) {
    d.t += dt; const u = Math.min(1, d.t / .5); d.o.position.set(d.x + (d.tx - d.x) * u, (d.it.slot === 'wand' ? .3 : .42) + Math.sin(u * Math.PI) * 2.2 + Math.sin(d.t * 2.5) * .05, d.z + (d.tz - d.z) * u); d.o.children[0].rotation.y = d.t * 2;
    v.copy(d.o.position).setY(.7).project(G.camera); const X = (v.x * .5 + .5) * innerWidth; let Y = (.5 - v.y * .5) * innerHeight; const on = u === 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05; d.el.hidden = !on; if (!on) continue;
    for (let k = 0; k < 14; k++) if (used.some(q => Math.abs(q[0] - X) < 150 && Math.abs(q[1] - Y) < 27)) Y -= 27; used.push([X, Y]); d.el.style.transform = `translate(${X | 0}px,${Y | 0}px) translate(-50%,-50%)`;
  }
}
// Nowa plansza: niezebrane przedmioty zamieniaja sie w pyl, a unikaty i zestawy trafiaja do kolekcji lub skrzyni
export function sweep() { for (const d of [...drops]) { if (d.it.node) { takeNode(d); continue; } if (d.it.rar > 2 && !S.vault.some(q => q.name === d.it.name)) { S.vault.push(d.it); remove(d); continue; } if (d.it.rar > 2 && S.stash.length < STASH) { S.stash.push(d.it); remove(d); continue; } S.dust += [1, 2, 6, 15, 15][d.it.rar]; remove(d); } }
export function clearLoot() { for (const d of [...drops]) remove(d); }
export { drops };
