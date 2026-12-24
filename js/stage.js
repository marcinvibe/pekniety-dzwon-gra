// Plansza: generowana mapa z celem, utrudnieniami i bramami do nastepnych plansz
import * as THREE from 'three';
import { World, THEMES } from './world.js';
import { hangBell, stash } from './arena.js';
import { G } from './state.js';
import { spawn, danger, banish } from './monsters.js';
import { chestDrops } from './loot.js';
import { parts, tor, cone } from './hero.js';
import { REWARDS, TRIALS } from './data.js';
import { rng, rnd, pick, lam, clamp, TAU } from './util.js';
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), vc = lam({ vertexColors: true, side: THREE.DoubleSide });
const gateGeo = parts([[cone(.45, .6, 3.6), 0x6a7672, -1.7, 1.8, 0], [cone(.45, .6, 3.6), 0x6a7672, 1.7, 1.8, 0], [box(4.6, .6, .9), 0x7c8a84, 0, 3.8, 0], [tor(1.3, .12, Math.PI), 0xb87c44, 0, 2.3, 0], [box(5, .1, 1.8), 0x505c58, 0, .02, 0]]);
const chestGeo = parts([[box(1.1, .55, .7), 0x6a4a2c, 0, .28, 0], [box(.12, .6, .76), 0xb87c44, -.38, .29, 0], [box(.12, .6, .76), 0xb87c44, .38, .29, 0]]), lidGeo = parts([[box(1.12, .26, .72), 0x7a5634, 0, .13, .36], [box(.13, .3, .78), 0xb87c44, -.38, .13, .36], [box(.13, .3, .78), 0xb87c44, .38, .13, .36], [box(.2, .22, .08), 0xe8c060, 0, .02, .74]]);
const portal = c => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: new THREE.Color(c) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float t;uniform vec3 c;void main(){vec2 p=floor((u-.5)*24.)/12.;float v=sin(length(p)*9.-t*5.+atan(p.y,p.x)*3.);gl_FragColor=vec4(c*(.55+.45*step(0.,v)),.75);}' });
const PORTAL = [portal(0x58d8b0), portal(0xffb040), portal(0xff4a38)], poolGeo = new THREE.CircleGeometry(1, 11).rotateX(-Math.PI / 2), poolMat = new THREE.MeshBasicMaterial({ color: 0xff6a20 });
const pool = w => [['imp', 6], ['swarm', 1.5], ['caster', w > 1 ? 2.2 : 0], ['shield', w > 1 ? 1.5 : 0], ['bomb', w > 2 ? 1.8 : 0], ['healer', w > 2 ? .9 : 0], ['jammer', w > 3 ? .9 : 0], ['brute', w > 3 ? 1.1 + w * .03 : 0], ['lump', w > 1 ? 1.3 : 0], ['leaper', w > 2 ? 1.4 : 0], ['archer', w > 2 ? 1.3 : 0], ['hook', w > 4 ? .9 : 0]];
const roll = w => { const p = pool(w); let r = rnd(p.reduce((a, b) => a + b[1], 0)); for (const [k, v] of p) if ((r -= v) < 0) return k; return 'imp'; };
export const theme = w => THEMES[Math.floor((w - 1) / 5) % THEMES.length];
export const bossOf = w => ['hromgar', 'zarna', 'przadka'][(Math.max(1, Math.round(w / 5)) - 1) % 3];

// Trzy bramy: od latwej z mala nagroda do trudnej z duza. Przed bossem jest tylko jedna
export function offers(w, seed) {
  if ((w + 1) % 5 === 0) return [{ goal: 'boss', trials: [], reward: 'wezel' }];
  const r = rng(seed + 77), take = l => l.splice(Math.floor(r() * l.length), 1)[0], goals = ['dzwon', 'piece', 'czas', 'skarb', 'znicze', 'wozek', 'lowy', 'odlamki'], t = Object.keys(TRIALS), rw = [['pyl', 'rzadki'], ['dar', 'wezel', 'rzadki'], ['unikat', 'dar', 'wezel']], used = new Set();
  return [0, 1, 2].map(i => { const l = t.slice(), reward = take(rw[i].filter(k => !used.has(k))); used.add(reward); return { goal: take(goals), trials: Array.from({ length: i }, () => take(l)), reward }; });
}
// Jeden wylosowany stwor; opilki przychodza cala chmara
function put(type, x, z, w, elite, asleep, room) {
  if (type !== 'swarm') return [spawn(type, x, z, w, elite, asleep, room)];
  return Array.from({ length: 5 }, (_, i) => { const a = i / 5 * TAU, X = x + Math.cos(a) * .9, Z = z + Math.sin(a) * .9, ok = G.world.free(X, Z, .4); return spawn(type, ok ? X : x, ok ? Z : z, w, false, asleep, room); });
}
const eliteType = w => pick(w > 3 ? ['brute', 'imp', 'caster', 'shield', 'leaper', 'archer'] : ['imp']);

const fireGeo = parts([[cone(.55, .3, .5), 0x505c58, 0, .25, 0], [cone(.12, .16, .8), 0x6a7672, 0, .85, 0], [cone(.62, .25, .4), 0xb87c44, 0, 1.4, 0], [tor(.62, .07), 0xb87c44, 0, 1.6, 0, 1.57]]);
const wheel = (x, z) => [new THREE.CylinderGeometry(.42, .42, .16, 9).rotateZ(Math.PI / 2), 0x4a3624, x, .42, z], cartGeo = parts([[box(1.3, .22, 1.9), 0x7a5634, 0, .72, 0], [box(.12, .5, 1.9), 0x6a4a2c, -.62, 1, 0], [box(.12, .5, 1.9), 0x6a4a2c, .62, 1, 0], [box(1.3, .5, .12), 0x6a4a2c, 0, 1, -.92], wheel(-.74, .6), wheel(.74, .6), wheel(-.74, -.6), wheel(.74, -.6), [new THREE.DodecahedronGeometry(.42, 0), 0xe0a850, -.2, 1.15, .3], [new THREE.DodecahedronGeometry(.38, 0), 0xc88a40, .22, 1.12, -.35], [new THREE.DodecahedronGeometry(.3, 0), 0xffd070, .15, 1.4, .05]]);
const circle = new THREE.RingGeometry(2.8, 3, 28).rotateX(-Math.PI / 2), fill = new THREE.CircleGeometry(2.8, 28).rotateX(-Math.PI / 2), circM = new THREE.MeshBasicMaterial({ color: 0xffb050 }), fillM = new THREE.MeshBasicMaterial({ color: 0xff8a30, transparent: true, opacity: .28, depthWrite: false }), shardGeo = new THREE.OctahedronGeometry(.24).scale(.7, 1.3, .7), shardM = new THREE.MeshBasicMaterial({ color: 0x7af0ff });
const main = e => G.world.rooms[e.room]?.type !== 'side'; // bez skarbcow, do ktorych czasem trzeba skoczyc
const worth = e => e.type === 'swarm' || e.type === 'lumplet' ? .2 : e.elite ? 1.5 : .6;
export function buildStage(scene, w, seed, spec, done = false) {
  const { goal, trials } = spec, boss = goal === 'boss', hall = goal === 'dzwon' || goal === 'czas', r = rng(seed + 5);
  const world = new World(scene, seed, { boss, hall, count: boss || hall ? 3 : 4 + Math.min(1, Math.floor(w / 6)) }, theme(w)), L = { world, w, goal, trials, spec, bells: [], chests: [], gates: [], pools: [], open: false, t: 0, on: false, crack: 2, next: 0, path: new Int16Array(world.flow.length), pathT: 0 };
  G.world = world; G.level = L; G.bells = L.bells; const chain = world.chain, end = chain[chain.length - 1], prev = chain[chain.length - 2], c = L.end = { ...world.pos(end), R: end.hw * 2, i: world.rooms.indexOf(end) };
  // Skrzynia w pierwszym wolnym rogu sali startowej
  const spot = [[4.2, -4.2], [-4.2, -4.2], [4.2, 4.2], [-4.2, 4.2]].find(([x, z]) => world.free(x, z, .9) && !world.near(x, z).some(o => Math.hypot(o.x - x, o.z - z) < 1.6)) || [4.2, -4.2]; L.stash = stash(world, ...spot);
  // Bramy stoja lukiem u gory ekranu i omijaja korytarz, ktorym sie wchodzi
  const dx = prev.cx - end.cx, dz = prev.cz - end.cz, side = Math.abs(dx) > Math.abs(dz) ? (dx < 0 ? 'x' : '') : dz < 0 ? 'z' : '', arc = side === 'x' ? [220, 262, 304] : side === 'z' ? [146, 188, 230] : [175, 225, 275], list = offers(w, seed), R = 10;
  list.forEach((o, i) => {
    const a = arc[list.length === 1 ? side === 'x' ? 0 : side === 'z' ? 2 : 1 : i] * Math.PI / 180, x = c.x + Math.cos(a) * R, z = c.z + Math.sin(a) * R, g = new THREE.Group(), pl = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 3.3), PORTAL[boss ? i : o.goal === 'boss' ? 2 : i]), ry = Math.atan2(c.x - x, c.z - z);
    g.add(new THREE.Mesh(gateGeo, vc), pl); pl.position.y = 1.85; pl.visible = false; g.position.set(x, 0, z); g.rotation.y = ry; world.group.add(g); for (const s of [-1, 1]) world.solid(x + s * 1.7 * Math.cos(ry), z - s * 1.7 * Math.sin(ry), .6); L.gates.push({ ...o, i, x, z, pl });
  });
  if (done) { finish(L); return L; }
  if (goal === 'dzwon') { const b = hangBell(world, c.x, c.z, .8), m = 420 * 1.1 ** (w - 1); L.bells.push(b); L.ward = { x: c.x, z: c.z, vx: 0, vz: 0, r: .9, hp: m, max: m, b }; }
  world.rooms.forEach((R, ri) => {
    const p = world.pos(R); if (R.type === 'start' || R.type === 'hall') return;
    if (R.type === 'side') { const o = new THREE.Group(), lid = new THREE.Mesh(lidGeo, vc); lid.position.set(0, .55, -.36); o.add(new THREE.Mesh(chestGeo, vc), lid); o.position.set(p.x, 0, p.z); o.rotation.y = .6; world.group.add(o); world.solid(p.x, p.z, .6); L.chests.push({ x: p.x, z: p.z, lid, t: -1 }); }
    if (R.type === 'mob' && R.shape !== 3 && r() < .4) { const x = p.x - (R.hw - 2) * 1.5, z = p.z - (R.hh - 2) * 1.5; if (Math.abs(x - p.x) > 4.3 && Math.abs(z - p.z) > 4.3 && world.free(x, z, 1.4)) L.bells.push(hangBell(world, x, z, .8 + r() * .5)); }
    if (R.type === 'boss') { spawn(bossOf(w), p.x, p.z, w, false, true, ri); return; }
    const n = R.type === 'side' ? 3 + Math.min(4, w * .2) : Math.min(13, 5 + w * .4 + rnd(2)), elites = (R.type === 'exit' ? 1 + (w > 7) : w > 1 && Math.random() < .25 + w * .01 ? 1 : 0) + (trials.includes('orszak') ? 2 : 0); let heal = 0;
    for (let i = 0; i < n; i++) { const [x, z] = world.room(R); let t = i < elites ? eliteType(w) : roll(w); if (t === 'healer' && heal++) t = 'imp'; put(t, x, z, w, i < elites, true, ri); }
  });
  const mobs = chain.filter(R => R.type === 'mob');
  L.fires = []; L.prey = []; L.shards = [];
  if (goal === 'znicze') for (const R of mobs.slice(-3)) { const [x, z] = world.room(R), g = new THREE.Group(), f = new THREE.Mesh(fill, fillM); f.position.y = .05; f.scale.setScalar(.01); const c = new THREE.Mesh(circle, circM); c.position.y = .06; g.add(new THREE.Mesh(fireGeo, vc), c, f); g.position.set(x, 0, z); world.group.add(g); world.solid(x, z, .6); L.fires.push({ x, z, f, p: 0, lit: false, wave: false }); }
  if (goal === 'wozek') { const g = new THREE.Group(), m = 480 * 1.1 ** (w - 1); g.add(new THREE.Mesh(cartGeo, vc)); world.group.add(g); L.ward = { name: 'Wózek', x: 0, z: -1.2, vx: 0, vz: 0, r: .9, hp: m, max: m, b: { vx: 0, vz: 0, sw: g } }; L.rail = new Int16Array(world.flow.length); world.field(c.x, c.z, L.rail); L.on = true; L.next = 7; for (const e of G.enemies) if (Math.random() < .4) e.foe = true; }
  if (goal === 'lowy') for (const R of mobs.slice(-3)) { const e = spawn(pick(w > 3 ? ['brute', 'leaper', 'archer', 'shield', 'lump'] : ['imp', 'caster', 'lump']), ...world.room(R), w, true, true, world.rooms.indexOf(R)); e.prey = true; e.hp = e.max *= 1.4; L.prey.push(e); }
  if (goal === 'odlamki') { L.need = Math.max(5, Math.min(18, Math.floor(G.enemies.filter(main).reduce((s, e) => s + worth(e), 0) * .75))); L.got = 0; L.sum = 0; }
  if (goal === 'piece') for (const R of mobs.slice(-3)) spawn('furnace', ...world.room(R), w, false, true, world.rooms.indexOf(R));
  if (goal === 'skarb') { const R = mobs[1]; L.thief = spawn('thief', ...world.room(R), w, false, true, world.rooms.indexOf(R)); L.t = 60; }
  if (hall) L.t = goal === 'czas' ? 60 : 40;
  return L;
}
export function arenaStage(world, st, bells) { G.world = world; G.bells = bells; return G.level = { world, bells, stash: st, chests: [], gates: [], pools: [], trials: [], idle: true }; }
export function dropStage(L) { for (const p of L.pools) L.world.group.remove(p.m); L.world.dispose(); }
function finish(L) { L.open = true; for (const g of L.gates) g.pl.visible = true; }

const awake = () => G.enemies.some(e => !e.asleep);
export const furnaces = () => G.enemies.filter(e => e.type === 'furnace');
export const guards = L => G.enemies.filter(e => e.room === L.end.i).length;
function end(L, ok) { finish(L); if (L.ward || L.goal === 'czas') banish(); G.done(ok); }
export function wardHit(dmg) { const L = G.level, q = L.ward; if (!q || !L.on || L.open || q.hp <= 0) return; q.hp -= dmg; q.b.vx += rnd(-2, 2); q.b.vz += rnd(-2, 2); G.snd.clang(.4); if (q.hp <= 0) { q.hp = 0; q.b.sw.visible = false; G.fx.explode(q.x, 1.4, q.z, 1.3); G.snd.bell(.4); G.snd.boom(); G.shake(.6); end(L, false); } }
export const wardNear = (x, z, r, dmg) => { const q = G.level.ward; if (q && Math.hypot(q.x - x, q.z - z) < r + .6) { wardHit(dmg); return true; } return false; };
function wave(L) { // grupa wrogow w sali: kolo gracza, ale nie na nim
  const c = L.end, w = L.w, n = 4 + Math.min(7, w * .35); if (G.enemies.filter(e => !e.asleep).length > 14 + Math.min(16, w)) return;
  for (let i = 0; i < n; i++) for (let k = 0; k < 40; k++) { const a = rnd(TAU), d = Math.sqrt(Math.random()) * (c.R - 3), x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; if (Math.hypot(x - G.hero.x, z - G.hero.z) < 6.5 || L.ward && d < 9 || !L.world.free(x, z, 1)) continue; const el = Math.random() < (L.trials.includes('orszak') ? .2 : w > 2 ? .05 : 0); for (const e of put(el ? eliteType(w) : roll(w), x, z, w, el, false, L.end.i)) if (L.ward && Math.random() < .65) e.foe = true; break; }
}
function ambush(L, x, z, n) { // zasadzka wokol punktu
  if (G.enemies.filter(e => !e.asleep).length > 16) return; const room = G.world.rooms.findIndex(R => { const p = G.world.pos(R); return Math.hypot(p.x - x, p.z - z) < 8; });
  for (let i = 0; i < n; i++) for (let k = 0; k < 30; k++) { const a = rnd(TAU), d = rnd(5, 9), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (!L.world.free(X, Z, 1) || Math.hypot(X - G.hero.x, Z - G.hero.z) < 3.5 || !L.world.los(X, Z, x, z)) continue; for (const e of put(roll(L.w), X, Z, L.w, false, false, room)) if (L.ward && Math.random() < .6) e.foe = true; break; }
}
export function stageKill(e) { // odlamki wypadaja rowno, wiec zawsze ich starczy
  const L = G.level; if (L.goal !== 'odlamki' || L.open) return; L.sum += worth(e); while (L.sum >= 1) { L.sum--; const m = new THREE.Mesh(shardGeo, shardM); m.position.set(e.x, .6, e.z); L.world.group.add(m); L.shards.push({ x: e.x, z: e.z, m }); }
}
// Wszystkie miejsca, ktore pokazuje mapa
export const marks = L => L.open ? L.gates : L.goal === 'piece' ? furnaces() : L.goal === 'znicze' ? L.fires.filter(f => !f.lit) : L.goal === 'lowy' ? L.prey.filter(e => !e.dead) : L.goal === 'odlamki' && L.shards.length ? L.shards : L.goal === 'wozek' ? [L.ward, L.end] : [target(L)];
// Dokad teraz isc: z tego korzysta strzalka i mapa
export function target(L) {
  const H = G.hero, near = l => l.reduce((b, q) => !b || Math.hypot(q.x - H.x, q.z - H.z) < Math.hypot(b.x - H.x, b.z - H.z) ? q : b, null);
  if (L.idle) return null; if (L.open) return near(L.gates); if (L.goal === 'piece') return near(furnaces()); if (L.goal === 'skarb') return L.thief; if (L.goal === 'znicze' || L.goal === 'lowy') return near(marks(L)); if (L.goal === 'odlamki') return near(L.shards) || near(G.enemies.filter(main)) || near(G.enemies) || L.end; if (L.goal === 'wozek') return Math.hypot(L.ward.x - H.x, L.ward.z - H.z) > 6 ? L.ward : L.end; return L.end;
}
export function updateStage(L, dt) {
  if (L.idle) return; const H = G.hero, W = L.world, play = G.run.state === 'play'; for (const m of PORTAL) m.uniforms.t.value += dt;
  if ((L.pathT -= dt) < 0) { L.pathT = .4; const t = target(L); if (t) W.field(t.x, t.z, L.path); }
  for (const c of L.chests) { if (c.t < 0 && Math.hypot(H.x - c.x, H.z - c.z) < 1.9) { c.t = 0; chestDrops(c.x, c.z, L.w); G.snd.loot(2); } if (c.t >= 0 && c.t < 1) { c.t += dt * 2.5; c.lid.rotation.x = -Math.min(1, c.t) * 1.9; } }
  for (let i = L.pools.length; i--;) { const p = L.pools[i]; p.t -= dt; p.m.scale.setScalar(p.r * clamp(p.t * 2) * (1 + Math.sin(G.time * 9 + i) * .03)); if (Math.random() < dt * 12) G.fx.emit(p.x + rnd(-1, 1), .1, p.z + rnd(-1, 1), 0, rnd(1, 3), 0, 2.2, .6, .1, .5, .3, 1); if (play && p.t > .3 && (p.c -= dt) < 0 && Math.hypot(H.x - p.x, H.z - p.z) < p.r * .85) { p.c = .55; G.hit(p.dmg); } if (p.t <= 0) { W.group.remove(p.m); L.pools.splice(i, 1); } }
  for (const f of L.fires || []) if (f.lit && Math.random() < dt * 40) G.fx.emit(f.x + rnd(-.3, .3), 1.6, f.z + rnd(-.3, .3), 0, rnd(1, 3.4), 0, 2.4, .9, .2, rnd(.3, .7), .42, 1);
  if (!play) return; const inHall = Math.hypot(H.x - L.end.x, H.z - L.end.z) < L.end.R + 1;
  if (L.trials.includes('peka') && awake() && (L.crack -= dt) < 0) { L.crack = 1.7; const x = H.x + H.vx * .35, z = H.z + H.vz * .35, dmg = 6 * 1.1 ** (L.w - 1); if (W.tile(x, z)) { danger(x, z, 1.8, 1, dmg); G.later(1, () => { if (G.level !== L || L.open) return; const m = new THREE.Mesh(poolGeo, poolMat); m.position.set(x, .035, z); m.scale.setScalar(.01); W.group.add(m); L.pools.push({ x, z, r: 1.8, t: 4.5, c: .4, dmg, m }); }); } }
  if (L.goal === 'czas' || L.goal === 'dzwon') {
    if (!L.on) { if (Math.hypot(H.x - L.end.x, H.z - L.end.z) < L.end.R - 5) { L.on = true; G.ui.say(L.ward ? 'Broń dzwonu!' : 'Przetrwaj!', true); G.snd.bell(.7); } return; }
    if (inHall || L.ward) L.t -= dt; L.away = !inHall; if ((L.next -= dt) < 0 && L.t > 3) { L.next = 3; wave(L); } if (L.t <= 0) end(L, true); return;
  }
  if (L.goal === 'skarb') { const e = L.thief; if (e.dead) end(L, true); else if (!e.asleep && (L.t -= dt) <= 0) { banish(q => q === e); end(L, false); } return; }
  if (L.goal === 'znicze') {
    for (const f of L.fires) { if (f.lit) continue; const on = Math.hypot(H.x - f.x, H.z - f.z) < 3; f.p = clamp(f.p + (on ? dt / 5 : -dt / 12)); f.f.scale.setScalar(Math.max(.01, f.p)); if (on && !f.wave) { f.wave = true; ambush(L, f.x, f.z, 4 + Math.min(5, L.w * .3)); } if (f.p >= 1) { f.lit = true; G.fx.ring(f.x, f.z, 4, .6, 0xffb050); G.snd.fire(); G.snd.bell(1.1); } }
    if (L.fires.every(f => f.lit)) end(L, true); return;
  }
  if (L.goal === 'wozek') {
    const q = L.ward, near = Math.hypot(H.x - q.x, H.z - q.z) < 7, s = near && W.steer(q.x, q.z, L.rail); L.away = !near; q.vx = q.vz = 0;
    if (s) { const ox = q.x, oz = q.z, k = 2.9 * dt; W.move(q, s[0] * k, s[1] * k, .7); if (Math.hypot(q.x - ox, q.z - oz) < k * .4) { q.x = ox + s[0] * k; q.z = oz + s[1] * k; } q.yaw = Math.atan2(s[0], s[1]); if ((L.next -= dt) < 0) { L.next = 8; ambush(L, q.x, q.z, 3 + Math.min(5, L.w * .3)); } }
    const g = q.b.sw; g.position.set(q.x, near ? Math.abs(Math.sin(G.time * 9)) * .04 : 0, q.z); g.rotation.y += Math.atan2(Math.sin((q.yaw || 0) - g.rotation.y), Math.cos((q.yaw || 0) - g.rotation.y)) * Math.min(1, dt * 5);
    if (Math.hypot(q.x - L.end.x, q.z - L.end.z) < 3) end(L, true); return;
  }
  if (L.goal === 'lowy') { if (L.prey.every(e => e.dead)) end(L, true); return; }
  if (L.goal === 'odlamki') {
    for (let i = L.shards.length; i--;) { const s = L.shards[i], d = Math.hypot(H.x - s.x, H.z - s.z); if (d < 3.4) { const k = Math.min(1, dt * 9 / Math.max(.3, d)); s.x += (H.x - s.x) * k; s.z += (H.z - s.z) * k; } s.m.position.set(s.x, .6 + Math.sin(G.time * 3 + i) * .12, s.z); s.m.rotation.y += dt * 3; if (d < .8) { W.group.remove(s.m); L.shards.splice(i, 1); L.got++; G.snd.loot(1); } }
    if (L.got >= L.need || !G.enemies.length && !L.shards.length) { for (const s of L.shards) W.group.remove(s.m); L.shards = []; end(L, true); } return;
  }
  if (L.goal === 'piece' ? !furnaces().length : L.goal === 'boss' ? !G.enemies.some(e => e.T.boss) : !guards(L)) end(L, true);
}
export const nearGate = L => L.open ? L.gates.find(g => Math.hypot(G.hero.x - g.x, G.hero.z - g.z) < 3) : null;
export const rewardText = (w, o) => o.reward === 'pyl' ? `${REWARDS.pyl}` : REWARDS[o.reward];
