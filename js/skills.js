import * as THREE from 'three';
import { SKILLS, STAT } from './data.js';
import { SUP, info } from './graph.js';
import { G, S, mod, power, speed } from './state.js';
import { hurt } from './monsters.js';
import { parts, tor, cone } from './hero.js';
import { rnd, glow, lam, TAU, damp } from './util.js';

const EL = { ogień: { c: 0xff9a30, t: '#ffb070', p: [2, .7, .15] }, zimno: { c: 0x86dcff, t: '#a8ecff', p: [.5, 1.2, 1.8] }, burza: { c: 0xb49cff, t: '#d9c8ff', p: [1.1, .9, 2] }, fizyczne: { c: 0xe8dcc4, t: '#ffe8c8', p: [1.2, 1, .7] } };
export const cds = {}, dash = { n: 1, t: 0 };
let N = {}, outs = {}, heads = {}, pending = null, combo = 0, comboT = 0, tick3 = 0, low2 = 0, bar2 = 0, tokens = 40, gcd = 0;
const queue = [], mem = {}, live = []; // live: wszystko, co lata, krazy albo lezy na ziemi

// --- Kompilacja grafu: dla kazdej umiejetnosci zbieramy wspomagacze z calego kabla
const FLAG = new Set(['ring', 'back', 'ret', 'homing', 'cursor', 'wild', 'pull', 'blood']), INT = new Set(['proj', 'chain', 'pierce', 'fork', 'split', 'echo', 'wave', 'heal', 'manaHit']);
export const rankVal = (k, v, lv) => typeof v !== 'number' || FLAG.has(k) || v < 0 || k === 'delay' ? v : INT.has(k) ? v + Math.floor((lv - 1) / 2) : Math.round(v * (1 + .2 * (lv - 1)) * 10) / 10;
const costOf = (st, s, extra = 0, cut = 0) => s.mana * st.costMul * (1 + extra / 100) * Math.max(.1, 1 + (st.cost + cut) / 100);
export function compile() {
  const g = S.graph; N = {}; outs = {}; heads = {}; for (const n of g.nodes) N[n.id] = { ...info(n.type), ...n };
  const ups = {}; for (const [a, p, b, q] of g.wires) { if (!N[a] || !N[b]) continue; if (q === 'mod') (ups[b] = ups[b] || []).push(a); else (outs[a + p] = outs[a + p] || []).push(b); }
  for (const id in N) { const n = N[id]; if (n.k !== 'skill') continue;
    const s = SKILLS[n.id_ = n.type.split(':')[1]], st = { more: 1, costMul: 1, el: s.el, sups: [], costs: [] }; for (const k in STAT) if (!(k in st)) st[k] = 0; for (const k in s.base || {}) st[k] += s.base[k];
    const seen = new Set(), walk = i => { for (const u of ups[i] || []) if (!seen.has(u)) { seen.add(u); const v = SUP[N[u].type.split(':')[1]], lv = N[u].lv; st.sups.push(v[0]); for (const k in v[2]) { const x = rankVal(k, v[2][k], lv); if (k === 'more') st.more *= 1 + x / 100; else if (k === 'el') st.el = x; else st[k] += x; } st.costMul *= 1 + v[3] / 100; st.costs.push([v[0], v[3], v[2].cost || 0, v[2].cd ? rankVal('cd', v[2].cd, lv) : 0]); walk(u); } }; walk(+id);
    for (const k in STAT) if (k !== 'more' && k !== 'el') st[k] += mod(n.id_ + '.' + k); st.lvl += n.lv - 1 + mod('all.lvl'); st.area += mod('all.area'); n.st = st; n.s = s;
    st.A = Math.sqrt(Math.max(.15, 1 + st.area / 100)); st.cost_ = costOf(st, s); st.life_ = st.blood ? st.cost_ * .6 : 0; if (st.blood) st.cost_ = 0; st.cd_ = s.cd / (1 + Math.max(-60, mod('cdr') + st.cd) / 100);
    st.power = power() * s.k * (1 + .06 * st.lvl) * Math.max(.1, 1 + (st.dmg + mod('all.dmg') + mod('el.' + st.el)) / 100) * st.more;
  }
  for (const id in N) if (N[id].k === 'key') { const set = new Set(), done = new Set(), go = i => { for (const t of outs[i + 'cast'] || []) { if (N[t].k === 'skill') set.add(t); else if (!done.has(t)) { done.add(t); go(t); } } }; go(id); heads[id] = [...set]; }
}
G.compile = compile;
export const nodeOf = id => N[id];
// Koszty do pokazania w edytorze. Klawisz placi za wszystkie swoje umiejetnosci naraz
export const beat = () => G.P.castRate / speed();
export const costWith = (id, sup) => N[id].st.blood ? 0 : costOf(N[id].st, N[id].s, SUP[sup][3], SUP[sup][2].cost || 0);
export const onKey = id => Object.keys(heads).some(k => heads[k].includes(String(id)) || heads[k].includes(+id));
export function keyCost(code) { const h = [...new Set(Object.values(N).filter(n => n.type === 'key:' + code).flatMap(n => heads[n.id] || []))]; return { heads: h, cost: h.reduce((a, i) => a + N[i].st.cost_, 0), life: h.reduce((a, i) => a + N[i].st.life_, 0), cd: h.length ? Math.max(beat(), ...h.map(i => N[i].st.cd_)) : 0, ready: h.filter(i => !(cds[i] > 0)).reduce((a, i) => a + N[i].st.cost_, 0) }; }
export const bar = () => Object.values(N).filter(n => n.k === 'key').map(n => ({ code: n.type.split(':')[1], heads: heads[n.id] || [], st: h => N[h].st })).filter(b => b.heads.length);

// --- Impulsy. Nie ma limitu wezlow ani polaczen; pula tylko pilnuje, zeby petla nie zawiesila gry
const emit = (id, port, c) => { const l = outs[id + port]; if (!l) return; for (const t of l) if (queue.length < 600) queue.push([t, c]); };
export const event = (src, c = {}) => { for (const id in N) if (N[id].type === 'src:' + src) emit(id, 'cast', { ...here(), e: .8, dep: 1, ...c }); };
const here = () => { const h = G.hero; return { x: h.x, z: h.z, a: Math.PI / 2 - h.aim, tx: G.aim.x, tz: G.aim.z, e: 1, dep: 0 }; };
const nearest = (x, z, R, skip) => { let b = null, m = R; for (const e of G.enemies) if (!e.dead && !skip?.has(e)) { const d = Math.hypot(e.x - x, e.z - z); if (d < m) { m = d; b = e; } } return b; };
function exec(id, c) {
  const n = N[id]; if (!n) return; if (n.k === 'skill') { if (c.allow && !c.allow.has(+id)) return; use(n, id, c); return; }
  const m = mem[id] = mem[id] || { n: 0, t: -9 }, go = q => emit(id, 'cast', q);
  switch (n.type.split(':')[1]) {
    case 'chance': if (Math.random() < .5) go(c); break; case 'third': if (++m.n % 3 === 0) go(c); break; case 'wait': G.later(.5, () => go(c)); break; case 'twice': go(c); G.later(.12, () => go(c)); break;
    case 'random': { const l = outs[id + 'cast']; if (l) queue.push([l[Math.floor(rnd(l.length))], c]); break; } case 'once': if (G.time - m.t >= 1) { m.t = G.time; go(c); } break; case 'amp': go({ ...c, e: c.e * 1.25 }); break;
    case 'near': { const e = nearest(c.x, c.z, 14, c.skip); go(e ? { ...c, a: Math.atan2(e.z - c.z, e.x - c.x), tx: e.x, tz: e.z } : c); break; } case 'home': go({ ...c, x: G.hero.x, z: G.hero.z, a: Math.atan2(c.tz - G.hero.z, c.tx - G.hero.x), me: true }); break;
    case 'well': if (G.time - m.t >= .5) { m.t = G.time; mana(3); } go(c); break; case 'spend': if (G.vit.mana >= 5) { G.vit.mana -= 5; go({ ...c, e: c.e * 1.4 }); } else go(c); break;
    case 'uTen': if (++m.n % 10 === 0) for (const k in N) if (N[k].k === 'key') emit(k, 'cast', { ...c, dep: c.dep + 1, allow: null }); break; case 'uLoop': if (G.time - m.t >= 1.5) { m.t = G.time; go({ ...c, e: Math.max(1, c.e), dep: Math.min(1, c.dep) }); } break;
    case 'uSplit': { const d = Math.hypot(c.tx - c.x, c.tz - c.z) || 1; for (const o of [-.5, 0, .5]) go({ ...c, a: c.a + o, tx: c.x + Math.cos(c.a + o) * d, tz: c.z + Math.sin(c.a + o) * d }); break; }
    case 'uStar': { const s = new Set(c.skip || []); let e, i = 0; while (i++ < 4 && (e = nearest(c.x, c.z, 14, s))) { s.add(e); go({ ...c, a: Math.atan2(e.z - c.z, e.x - c.x), tx: e.x, tz: e.z }); } break; }
    case 'turn': go({ ...c, a: c.a + Math.PI, tx: 2 * c.x - c.tx, tz: 2 * c.z - c.tz }); break; case 'spot': go({ ...c, x: G.aim.x, z: G.aim.z, tx: G.aim.x, tz: G.aim.z, me: false }); break;
  }
}
const mana = v => { G.vit.mana = Math.min(G.vit.maxMana, G.vit.mana + v); };
function use(n, id, c) {
  if (n.st.surge) { const v = G.vit; v.surge = v.surgeT > 0 ? Math.max(v.surge, n.st.surge) : n.st.surge; v.surgeT = 4; }
  const st = n.st, go = q => { const f = FORM[n.s.form]; f(n, id, q); if (st.back) f(n, id, { ...q, a: q.a + Math.PI, tx: 2 * q.x - q.tx, tz: 2 * q.z - q.tz }); };
  if (st.cursor && c.dep < 1) c = { ...c, x: c.tx, z: c.tz, me: false };
  for (let i = 0; i <= st.echo; i++) { const t = st.delay + i * .24; if (t) G.later(t, () => G.vit.life > 0 && go(c)); else go(c); }
}
// Trafienie: wszystkie wspolne cechy dzialaja tu dla kazdej umiejetnosci
function deal(n, id, e, k, c, kx = 0, kz = 0) {
  if (e.dead) return; const st = n.st; let d = st.power * k * c.e; const px = e.x, pz = e.z;
  if (st.exec && e.hp < e.max * .35) d *= 1 + st.exec / 100; if (st.first && e.hp >= e.max) d *= 1 + st.first / 100; if (st.big && (e.elite || e.T.boss)) d *= 1 + st.big / 100; if (st.shatter && e.frozen > 0) d *= 1 + st.shatter / 100; if (st.wild) d *= rnd(.4, 2.2);
  const hp = e.max, dot = Math.max(st.burn, st.bleed), r = hurt(e, d, { color: EL[st.el].t, crit: st.crit, critd: st.critd, kx: kx * (2 + st.knock), kz: kz * (2 + st.knock), freeze: st.freeze, chill: st.chill, stun: st.stun, ...(dot ? { burn: st.power * k * c.e * dot / 100, bleed: st.bleed > st.burn } : {}) }); if (!r) return;
  if (st.heal) G.heal(st.heal); if (st.manaHit) mana(st.manaHit); if (st.manaKill && r.dead) mana(st.manaKill); if (st.manaCrit && r.crit) mana(st.manaCrit); if (st.shield) G.vit.shield = Math.min(G.vit.maxLife * .6, G.vit.shield + st.shield);
  if (r.dead && st.corpse) { G.fx.explode(px, .6, pz, .6); for (const q of inR(px, pz, 2.4)) hurt(q, hp * st.corpse / 100, { color: '#ff7a6a' }); }
  if (c.dep >= 9) return; const ev = (outs[id + 'hit'] ? 1 : 0) + (r.crit && outs[id + 'crit'] ? 2 : 0) + (r.dead && outs[id + 'kill'] ? 4 : 0); if (!ev) return;
  const skip = new Set([e]), t = nearest(px, pz, 11, skip), q = { x: px, z: pz, a: t ? Math.atan2(t.z - pz, t.x - px) : c.a, tx: t ? t.x : px, tz: t ? t.z : pz, e: c.e * .65, dep: c.dep + 1, skip }; if (ev & 1) emit(id, 'hit', q); if (ev & 2) emit(id, 'crit', q); if (ev & 4) emit(id, 'kill', q);
}
function done(n, id, x, z, c, k = 1) {
  const st = n.st; if (st.ground) live.push({ f: 'zone', n, id, x, z, r: 1.7 * st.A, t: 3, tick: 0, k: st.ground / 200, c: { ...c, dep: 9 }, quiet: true }); if (st.blast) { boom(n, x, z, 2.4 * st.A); for (const e of inR(x, z, 2.4 * st.A)) deal(n, id, e, st.blast / 100 * k, { ...c, dep: 9 }); }
  if (c.dep < 9 && outs[id + 'end']) emit(id, 'end', { ...c, x, z, e: c.e * .65, dep: c.dep + 1, me: false, allow: null });
}
const inR = (x, z, r) => G.enemies.filter(e => !e.dead && Math.hypot(e.x - x, e.z - z) < r + e.r);
const hitR = (n, id, x, z, r, k, c, seen) => { const l = inR(x, z, r); for (const e of l) { if (seen) { if (seen.has(e)) continue; seen.add(e); } const d = Math.hypot(e.x - x, e.z - z) || 1, s = n.st.pull ? -2.2 : 1; deal(n, id, e, k, c, (e.x - x) / d * s, (e.z - z) / d * s); } return l.length; };
const busy = () => live.length > 90 ? .3 : live.length > 40 ? .55 : 1;
function sparks(el, x, y, z, m, s = 5) { const p = EL[el].p; m *= busy(); for (let i = 0; i < m; i++) { const a = rnd(TAU), v = rnd(s * .3, s); G.fx.emit(x, y, z, Math.cos(a) * v, rnd(-.5, s * .7), Math.sin(a) * v, ...p, rnd(.25, .6), rnd(.12, .35), -7); } }
function boom(n, x, z, r) { const el = n.st.el; if (el === 'ogień') { G.fx.explode(x, .9, z, Math.min(1.2, r / 2.3) * busy()); G.snd.boom(); } else { G.fx.ring(x, z, r * 1.15, .4, EL[el].c); sparks(el, x, .9, z, 26, 7); el === 'zimno' ? G.snd.ice() : el === 'burza' ? G.snd.zap() : (G.snd.boom(), G.snd.clang(.6)); } G.shake(Math.min(.3, r * .06)); }

const MATS = {}, mat = el => MATS[el] = MATS[el] || glow(EL[el].c, 1.2), steel = lam({ vertexColors: true, side: THREE.DoubleSide });
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), ballG = new THREE.IcosahedronGeometry(.2, 0), iceG = new THREE.ConeGeometry(.11, .75, 4).rotateX(Math.PI / 2), rockG = new THREE.DodecahedronGeometry(.45, 0), spikeG = new THREE.ConeGeometry(.42, 1.9, 4).translate(0, .6, 0), arcG = new THREE.TorusGeometry(.8, .09, 3, 7, 2.2).rotateX(Math.PI / 2).rotateY(.47);
const axeG = parts([[cone(.04, .04, 1), 0x5c4028, 0, 0, 0], [box(.5, .4, .07), 0xa8b4ba, .2, .38, 0], [box(.12, .5, .09), 0xd0d8dc, .46, .38, 0]]).rotateX(Math.PI / 2), anvilG = parts([[box(1.1, .35, .5), 0x606a70, 0, .55, 0], [box(.45, .4, .35), 0x505a60, 0, .2, 0], [box(.8, .2, .55), 0x606a70]]), shieldG = parts([[new THREE.CylinderGeometry(.45, .45, .1, 6).rotateX(Math.PI / 2), 0x8a5a34], [tor(.42, .06), 0xb87c44], [box(.2, .2, .22), 0xd0a860]]), hookG = parts([[cone(.06, .06, 1), 0x707a80, 0, 0, .1, Math.PI / 2], [tor(.42, .075, Math.PI), 0x707a80, 0, 0, .25, Math.PI / 2], [cone(.01, .14, .26), 0xb87c44, .42, 0, .12, -Math.PI / 2], [cone(.01, .14, .26), 0xb87c44, -.42, 0, .12, -Math.PI / 2]]), linkG = box(.09, .05, .2), linkM = lam({ color: 0x8a8f90 });
const put = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); G.scene.add(o); return o; };
function shot(n, id, c, x, z, a, o = {}) {
  if (live.length > 300) return; const st = n.st, sk = n.type.split(':')[1], look = o.look || (sk === 'toss' ? 'axe' : sk === 'icicle' ? 'ice' : 'ball'), v = (n.s.v || 1) * G.P.ball * Math.max(.2, 1 + st.speed / 100);
  const m = put(look === 'axe' ? axeG : look === 'ice' ? iceG : look === 'arc' ? arcG : ballG, look === 'axe' ? steel : mat(st.el), x, 1.15, z), s = (o.s || 1) * (look === 'ball' ? Math.min(2, st.A) : 1); m.scale.setScalar(s); m.rotation.y = look === 'arc' ? Math.PI / 2 - a : Math.PI / 2 - a;
  live.push({ f: 'shot', n, id, c, m, look, dx: Math.cos(a), dz: Math.sin(a), v, r: (n.s.r || 0) * st.A * (o.s || 1), t: (o.life || (look === 'axe' ? .5 : 1.3)) * (1 + st.range / 100), k: o.k || 1, pierce: o.small ? 0 : st.pierce, chain: o.small ? 0 : st.chain, fork: o.small ? 0 : st.fork, split: o.small ? 0 : st.split, ret: o.small || !st.ret ? 0 : 1, small: o.small, seen: new Set(o.seen || c.skip || []) });
}
const fanOut = (st, n, sp, f) => { const m = n + st.proj; for (let i = 0; i < m; i++) f(st.ring ? i / m * TAU : (i - (m - 1) / 2) * sp, i); };
const FORM = {
  proj(n, id, c) { fanOut(n.st, n.s.num || 1, .15, o => shot(n, id, c, c.x, c.z, c.a + o)); if (c.dep < 1) { G.snd.cast(n.st.el); sparks(n.st.el, c.x, 1.2, c.z, 8, 4); } for (let i = 0; i < n.st.wave; i++) shot(n, id, c, c.x, c.z, c.a + (i - (n.st.wave - 1) / 2) * .3, { look: 'arc', k: .5, small: true, life: .6 }); },
  nova(n, id, c) { const R = n.s.r * n.st.A, one = (x, z, k) => { G.fx.ring(x, z, R * 1.15, .5, EL[n.st.el].c); boom(n, x, z, R * .8); const p = EL[n.st.el].p; for (let i = 0; i < 40 * busy(); i++) { const a = rnd(TAU), s = rnd(.5, 1) * R * 2.8; G.fx.emit(x, rnd(.3, 1), z, Math.cos(a) * s, rnd(2), Math.sin(a) * s, ...p, rnd(.3, .7), rnd(.15, .4), -5); } hitR(n, id, x, z, R, k, c); done(n, id, x, z, c, k); }; one(c.x, c.z, 1); const m = n.st.proj; for (let i = 0; i < m; i++) G.later(.1 + i * .06, () => one(c.x + Math.cos(i / m * TAU) * R, c.z + Math.sin(i / m * TAU) * R, .6)); blades(n, id, c); },
  chain(n, id, c) {
    const st = n.st, used = new Set(c.skip || []), col = EL[st.el].c; if (c.dep < 1) G.snd.zap(); let any = false;
    for (let f = 0; f <= st.proj; f++) {
      let e = c.dep < 1 && Math.hypot(c.tx - c.x, c.tz - c.z) < 16 ? nearest(c.tx, c.tz, 6, used) : null; e = e || nearest(c.x, c.z, 9, used); let from = { x: c.x, y: 1.3, z: c.z }, last = null; if (!e) break; any = true;
      for (let j = 0; e && j < 4 + st.chain + st.pierce; j++) { const q = e, src = from, to = { x: e.x, y: Math.min(1.6, e.T.h * .5), z: e.z }, k = .93 ** j, x = e.x, z = e.z; used.add(e); G.later(j * .05, () => { G.fx.bolt(src, to, col, .2); G.fx.bolt(src, to, 0xffffff, .06, .14); deal(n, id, q, k, c, x - src.x > 0 ? .3 : -.3, z - src.z > 0 ? .3 : -.3); }); last = [x, z, j]; from = to; e = nearest(x, z, n.s.r * (1 + st.range / 100) * st.A, used); }
      G.later(last[2] * .05 + .06, () => done(n, id, last[0], last[1], c));
    }
    if (!any && c.dep < 1) { const d = Math.hypot(c.tx - c.x, c.tz - c.z) || 1, k = Math.min(9, d) / d; G.fx.bolt({ x: c.x, y: 1.3, z: c.z }, { x: c.x + (c.tx - c.x) * k, y: .3, z: c.z + (c.tz - c.z) * k }, col); } blades(n, id, c);
  },
  rain(n, id, c) { const st = n.st, r = n.s.r * st.A, m = n.s.num + st.proj, anv = n.type === 'skill:anvils'; for (let i = 0; i < m; i++) { const a = rnd(TAU), d = Math.sqrt(Math.random()) * (2 + st.A * 1.6), x = c.tx + Math.cos(a) * d, z = c.tz + Math.sin(a) * d; live.push({ f: 'fall', n, id, c, x, z, r, t: -.1 * i, m: null, anv }); } blades(n, id, c); },
  slash(n, id, c) {
    const st = n.st, h = G.hero, own = c.dep < 1, kind = own ? h.kind || 'sword' : 'sword', third = own && combo === 2, W = { sword: [1, 1.05, 1], axe: [1.1, 1.35, 1.2], hammer: [.98, .85, 1.5] }[kind] || [1, 1, 1], R = n.s.r * W[0] * st.A * (1 + st.range / 200) * (third ? 1.15 : 1);
    G.fx.slash(c.x, c.z, R + .3, c.a, own && h.combo > 0 ? -1 : 1, third ? 0xffb060 : EL[st.el].c, 1.05); G.snd.swing(kind === 'hammer' ? .6 : 1); if (own) { h.vx += Math.cos(c.a) * 3; h.vz += Math.sin(c.a) * 3; }
    const m = sector(n, id, c, R, st.ring ? 9 : W[1] + st.proj * .2, W[2] * (third ? 1.5 : 1)); if (m) { G.snd.clang(rnd(.8, 1.2)); G.shake(third ? .16 : .08); if (own) G.vit.mana = Math.min(G.vit.maxMana, G.vit.mana + 6 + mod('regen') + m); }
    done(n, id, c.x + Math.cos(c.a) * R * .7, c.z + Math.sin(c.a) * R * .7, c); if (third || !own) blades(n, id, c); if (own) { combo = (combo + 1) % 3; comboT = 1; h.combo *= -1; }
  },
  cone(n, id, c) { const st = n.st, R = n.s.r * st.A * (1 + st.range / 150); for (let i = 0; i < 3; i++) G.later(i * .05, () => G.fx.slash(c.x, c.z, R * (.6 + i * .2), c.a, i % 2 ? -1 : 1, EL[st.el].c, .5 + i * .4)); G.snd.swing(.5); G.shake(.18); if (sector(n, id, c, R, st.ring ? 9 : 1.1 + st.proj * .25, 1)) G.snd.clang(.5); done(n, id, c.x + Math.cos(c.a) * R * .6, c.z + Math.sin(c.a) * R * .6, c); blades(n, id, c); },
  spin(n, id, c) { const st = n.st, t = n.s.dur + st.dur, own = c.dep < 1 || c.me; if (own) { G.hero.spinT = Math.max(G.hero.spinT, t); for (const q of live) if (q.f === 'spin' && q.id === id && q.own) q.t = 0; } live.push({ f: 'spin', n, id, c, own, x: c.x, z: c.z, t, tick: 0, wt: 0, a: 0 }); },
  hook(n, id, c) { G.snd.clang(.6); fanOut(n.st, 1, .38, o => { const a = c.a + o, m = put(hookG, steel, c.x, 1, c.z), l = new THREE.InstancedMesh(linkG, linkM, 26); m.rotation.y = Math.PI / 2 - a; l.frustumCulled = false; G.scene.add(l); live.push({ f: 'hook', n, id, c, m, l, own: c.dep < 1, x: c.x, z: c.z, dx: Math.cos(a), dz: Math.sin(a), d: .8, out: true, max: 9 * (1 + n.st.range / 100), seen: new Set(c.skip || []), drag: [], t: 9 }); }); blades(n, id, c); },
  beam(n, id, c) { const st = n.st, R = n.s.r * (1 + st.range / 100); G.snd.zap(); G.shake(.08); fanOut(st, 1, .22, o => { const a = c.a + o, w = .55 * st.A, dx = Math.cos(a), dz = Math.sin(a), A = { x: c.x, y: 1.2, z: c.z }, B = { x: c.x + dx * R, y: 1, z: c.z + dz * R }; G.fx.bolt(A, B, EL[st.el].c, w, .26, 0); G.fx.bolt(A, B, 0xffffff, w * .3, .18, 0); let last = null; for (const e of G.enemies.slice()) { const u = (e.x - c.x) * dx + (e.z - c.z) * dz; if (u < -e.r || u > R || Math.abs((e.x - c.x) * dz - (e.z - c.z) * dx) > w * .6 + e.r || c.skip?.has(e)) continue; deal(n, id, e, 1, c, dx, dz); sparks(st.el, e.x, 1, e.z, 6); last = e; } if (st.chain && last) { const t = nearest(last.x, last.z, 9, new Set([last])); if (t && c.dep < 9) FORM.beam({ ...n, st: { ...st, chain: st.chain - 1, proj: 0, ring: 0 } }, id, { ...c, x: last.x, z: last.z, a: Math.atan2(t.z - last.z, t.x - last.x), skip: new Set([last]) }); } done(n, id, B.x, B.z, c); }); blades(n, id, c); },
  orb(n, id, c) { fanOut(n.st, 1, .5, o => { const m = put(ballG, mat(n.st.el), c.x, 1.4, c.z); m.scale.setScalar(1.7); live.push({ f: 'orb', n, id, c, m, dx: Math.cos(c.a + o), dz: Math.sin(c.a + o), v: 3.2 * Math.max(.2, 1 + n.st.speed / 100), t: n.s.dur + n.st.dur, tick: 0 }); }); G.snd.zap(); blades(n, id, c); },
  zone(n, id, c) { const st = n.st, R = n.s.r * st.A, m = 1 + st.proj; for (let i = 0; i < m; i++) { const d = i ? R * 1.5 : 0, a = i / Math.max(1, m - 1) * TAU; live.push({ f: 'zone', n, id, c, x: c.tx + Math.cos(a) * d, z: c.tz + Math.sin(a) * d, r: R, t: n.s.dur + st.dur, tick: .4, k: 1 }); G.fx.ring(c.tx + Math.cos(a) * d, c.tz + Math.sin(a) * d, R, .4, EL[st.el].c); } G.snd.cast(st.el); blades(n, id, c); },
  orbit(n, id, c) { const st = n.st, m = n.s.num + st.proj, own = c.dep < 1 || c.me; for (const q of live) if (q.f === 'orbit' && q.id === id && q.own && own) q.t = 0; for (let i = 0; i < m; i++) { const sh = n.type === 'skill:shields'; live.push({ f: 'orbit', n, id, c, own, x: c.x, z: c.z, m: put(sh ? shieldG : ballG, sh ? steel : mat(st.el), c.x, 1, c.z), p: i / m * TAU, r: n.s.r * (.7 + .3 * st.A), t: n.s.dur + st.dur, hits: new Map(), sh }); } G.snd.cast(st.el); blades(n, id, c); },
  line(n, id, c) { const st = n.st, m = Math.round(n.s.num * (1 + st.range / 100)), r = n.s.r * st.A; fanOut(st, 1, .4, o => { const a = c.a + o, seen = new Set(); for (let i = 1; i <= m; i++) { const x = c.x + Math.cos(a) * i * 1.4, z = c.z + Math.sin(a) * i * 1.4; G.later(i * .05, () => { if (!G.world.tile(x, z)) return; if (live.length < 220) { const q = put(spikeG, mat(st.el), x + rnd(-.3, .3), -1, z + rnd(-.3, .3)); q.rotation.set(rnd(-.3, .3), rnd(3), rnd(-.3, .3)); live.push({ f: 'spike', m: q, t: .6 }); } sparks(st.el, x, .2, z, 9, 5); hitR(n, id, x, z, r, 1, c, seen); if (i % 2 === 0) G.snd.step(1.5); if (i === m || st.ground && i % 3 === 0) done(n, id, x, z, i === m ? c : { ...c, dep: 9 }); }); } }); G.snd.boom(); blades(n, id, c); },
};
const blades = (n, id, c) => { if (n.s.form === 'proj') return; const w = n.st.wave; for (let i = 0; i < w; i++) shot(n, id, c, c.x, c.z, n.st.ring || n.s.form === 'nova' ? c.a + i / w * TAU : c.a + (i - (w - 1) / 2) * .3, { look: 'arc', k: .6, small: true, life: .6 }); };
function sector(n, id, c, R, arc, k) { let m = 0; for (const e of inR(c.x, c.z, R)) { const d = Math.atan2(e.z - c.z, e.x - c.x) - c.a; if (arc < 3 && Math.hypot(e.x - c.x, e.z - c.z) > e.r + .7 && Math.cos(d) < Math.cos(arc)) continue; m++; deal(n, id, e, k, c, Math.cos(c.a) * 1.5 * (n.st.pull ? -1 : 1), Math.sin(c.a) * 1.5 * (n.st.pull ? -1 : 1)); sparks('fizyczne', e.x, 1, e.z, 5); } return m; }

const m4 = new THREE.Matrix4(), eu = new THREE.Euler();
const STEP = {
  shot(q, dt) {
    const { n, id, c, m } = q, p = m.position, st = n.st, k = Math.max(1, Math.ceil(q.v * dt / .22)); q.t -= dt; let foe = null, wall = false;
    if (q.ret === 2) { const dx = G.hero.x - p.x, dz = G.hero.z - p.z, d = Math.hypot(dx, dz); if (d < .8) { rm(q); return true; } q.dx = dx / d; q.dz = dz / d; q.t = 1; }
    else if (st.homing) { const t = nearest(p.x, p.z, 7, q.seen); if (t) { const d = Math.hypot(t.x - p.x, t.z - p.z) || 1; q.dx += (t.x - p.x) / d * dt * 7; q.dz += (t.z - p.z) / d * dt * 7; const l = Math.hypot(q.dx, q.dz); q.dx /= l; q.dz /= l; } }
    for (let s = 0; s < k && !foe && !wall; s++) { p.x += q.dx * q.v * dt / k; p.z += q.dz * q.v * dt / k; if (q.ret !== 2) { if (G.world.isTall(p.x, p.z)) wall = true; for (const o of G.world.near(p.x, p.z)) if (Math.hypot(p.x - o.x, p.z - o.z) < o.r + .1) wall = true; for (const b of G.bells) if (Math.hypot(p.x - b.x, p.z - b.z) < .95) { wall = true; b.vx += q.dx * 5; b.vz += q.dz * 5; G.snd.bell(b.p); } } for (const e of G.enemies) if (!e.dead && !q.seen.has(e) && Math.hypot(p.x - e.x, p.z - e.z) < e.r + (q.look === 'arc' ? .9 : q.look === 'axe' ? .55 : .24) * m.scale.x) { foe = e; break; } }
    if (q.look === 'axe') m.rotation.y -= dt * 22; else if (q.look !== 'arc') { m.rotation.y = Math.PI / 2 - Math.atan2(q.dz, q.dx); if (q.look === 'ball') m.rotation.z += dt * 9; }
    if (Math.random() < dt * 70 * busy()) G.fx.emit(p.x + rnd(-.1, .1), p.y, p.z + rnd(-.1, .1), q.dx * 2, rnd(1), q.dz * 2, ...EL[st.el].p, rnd(.2, .45), rnd(.2, .4) * m.scale.x, 1);
    if (foe) { q.seen.add(foe); if (q.r) { boom(n, p.x, p.z, q.r); hitR(n, id, p.x, p.z, q.r, q.k, c); } else { deal(n, id, foe, q.k, c, q.dx, q.dz); sparks(st.el, p.x, 1, p.z, 6); }
      if (q.fork > 0) { q.fork--; for (const o of [-.6, .6]) shot(n, id, c, p.x, p.z, Math.atan2(q.dz, q.dx) + o, { small: true, s: .75, k: q.k * .7, seen: q.seen, look: q.look }); }
      if (q.pierce > 0 || q.look === 'arc' || q.ret === 2) { q.pierce--; return false; } if (q.chain > 0) { const t = nearest(p.x, p.z, 8, q.seen); if (t) { q.chain--; const d = Math.hypot(t.x - p.x, t.z - p.z) || 1; q.dx = (t.x - p.x) / d; q.dz = (t.z - p.z) / d; q.t = Math.max(q.t, .8); return false; } } }
    if (!foe && !wall && q.t > 0) return false; const burst = () => { for (let i = 0; i < q.split; i++) shot(n, id, c, p.x, p.z, i / q.split * TAU + q.t, { small: true, s: .55, k: .4, life: .5, seen: foe ? [foe] : [], look: q.look }); if (!q.small) done(n, id, p.x, p.z, c); };
    if (q.ret === 1) { q.ret = 2; q.seen = new Set(); burst(); return false; } // koniec lotu wypada w miejscu zawrotu
    if (!foe && q.r && G.world.tile(p.x, p.z)) { boom(n, p.x, p.z, q.r); hitR(n, id, p.x, p.z, q.r, q.k, c); } burst(); return true;
  },
  fall(q, dt) { q.t += dt; if (q.t < 0) return false; if (!q.m) { q.m = put(q.anv ? anvilG : rockG, q.anv ? steel : mat(q.n.st.el), 0, 20, 0); G.fx.ring(q.x, q.z, q.r, .5, EL[q.n.st.el].c, 1); } const u = q.t / .5; if (u >= 1) { boom(q.n, q.x, q.z, q.r * 1.1); hitR(q.n, q.id, q.x, q.z, q.r, 1, q.c); done(q.n, q.id, q.x, q.z, q.c); return true; } q.m.position.set(q.x + (1 - u) * 3, (1 - u) * 13, q.z - (1 - u) * 2); q.m.rotation.x += dt * 6; return false; },
  spin(q, dt) { const st = q.n.st, h = G.hero, R = q.n.s.r * st.A * (1 + st.range / 200); if (q.own) { q.x = h.x; q.z = h.z; q.a = -h.spinA; } else q.a += dt * 20; q.t -= dt; q.tick -= dt; q.wt -= dt; if (st.pull) for (const e of inR(q.x, q.z, R + 3)) { const d = Math.hypot(e.x - q.x, e.z - q.z); if (d > 1.4 && !e.T.boss) G.world.move(e, (q.x - e.x) / d * 5 * dt, (q.z - e.z) / d * 5 * dt, .4); }
    if (q.tick <= 0) { q.tick = .2 / Math.max(.5, 1 + mod('cast') / 200); for (let i = 0; i < 2; i++) G.fx.slash(q.x, q.z, R + .3, q.a + i * Math.PI, 1, i ? 0xffb060 : EL[st.el].c, .95 + i * .15); G.snd.swing(1.1); if (hitR(q.n, q.id, q.x, q.z, R, 1 + st.proj * .15, q.c)) G.snd.clang(rnd(.9, 1.3)); } if (st.wave && q.wt <= 0) { q.wt = .45; blades(q.n, q.id, { ...q.c, x: q.x, z: q.z, a: q.a }); } if (q.t > 0) return false; done(q.n, q.id, q.x, q.z, q.c); return true; },
  hook(q, dt) {
    const h = q.own ? G.hero : q.c, V = 24 * Math.max(.3, 1 + q.n.st.speed / 100) * dt; if (q.out) { q.d += V; q.x = h.x + q.dx * q.d; q.z = h.z + q.dz * q.d; if (q.d >= q.max || G.world.isTall(q.x, q.z)) { q.out = false; done(q.n, q.id, q.x, q.z, q.c); } } else { const dx = h.x - q.x, dz = h.z - q.z, d = Math.hypot(dx, dz) || 1, s = Math.min(d, V); q.x += dx / d * s; q.z += dz / d * s; q.d = d - s; for (const e of q.drag) if (!e.dead && d > 1.8) G.world.move(e, dx / d * s, dz / d * s, .4); }
    q.m.position.set(q.x, 1, q.z); for (const e of inR(q.x, q.z, q.n.s.r * q.n.st.A)) if (!q.seen.has(e)) { q.seen.add(e); deal(q.n, q.id, e, 1, q.c); G.snd.clang(.7); if (!e.dead && !e.T.boss) q.drag.push(e); }
    const L = Math.hypot(q.x - h.x, q.z - h.z), a = Math.atan2(q.x - h.x, q.z - h.z); for (let j = 0; j < 26; j++) { const u = j / 26 * L; m4.makeRotationFromEuler(eu.set(0, a, j % 2 * 1.57)).setPosition(h.x + Math.sin(a) * u, 1.05, h.z + Math.cos(a) * u); q.l.setMatrixAt(j, m4); } q.l.instanceMatrix.needsUpdate = true; return !q.out && q.d < .7;
  },
  orb(q, dt) { const p = q.m.position, st = q.n.st; q.t -= dt; q.tick -= dt; const x = p.x + q.dx * q.v * dt, z = p.z + q.dz * q.v * dt; if (!G.world.isTall(x, z)) { p.x = x; p.z = z; } q.m.rotation.x += dt * 5; q.m.rotation.y += dt * 4; if (q.tick <= 0) { q.tick = .34; const used = new Set(); for (let i = 0; i <= st.chain; i++) { const e = nearest(p.x, p.z, q.n.s.r * st.A, used); if (!e) break; used.add(e); G.fx.bolt(p, { x: e.x, y: 1, z: e.z }, EL[st.el].c, .16); deal(q.n, q.id, e, 1, q.c); } if (used.size) G.snd.zap(); } if (q.t > 0) return false; boom(q.n, p.x, p.z, 1.6); done(q.n, q.id, p.x, p.z, q.c); return true; },
  zone(q, dt) { q.t -= dt; q.tick -= dt; if (Math.random() < dt * 40 * busy()) { const a = rnd(TAU), d = Math.sqrt(Math.random()) * q.r; G.fx.emit(q.x + Math.cos(a) * d, .08, q.z + Math.sin(a) * d, 0, rnd(.6, 2.2), 0, ...EL[q.n.st.el].p, .6, .45, 1); } if (q.tick <= 0) { q.tick = .5; if (!q.quiet || Math.random() < .5) G.fx.ring(q.x, q.z, q.r, .5, EL[q.n.st.el].c, 1); hitR(q.n, q.id, q.x, q.z, q.r, q.k, q.c); } if (q.t > 0) return false; if (!q.quiet) done({ ...q.n, st: { ...q.n.st, ground: 0 } }, q.id, q.x, q.z, q.c); return true; },
  orbit(q, dt) { const h = q.own ? G.hero : q, st = q.n.st; q.t -= dt; q.p += dt * 3.4 * Math.max(.3, 1 + st.speed / 100); const x = h.x + Math.cos(q.p) * q.r, z = h.z + Math.sin(q.p) * q.r; q.m.position.set(x, 1, z); q.m.rotation.y = q.sh ? Math.PI / 2 - q.p : q.p * 3; if (!q.sh) { q.m.scale.setScalar(1.4 * st.A); if (Math.random() < dt * 25 * busy()) G.fx.emit(x, 1, z, 0, 1, 0, ...EL[st.el].p, .4, .35, 1); } for (const e of inR(x, z, .5 * st.A)) if (G.time - (q.hits.get(e) ?? -9) > .5) { q.hits.set(e, G.time); deal(q.n, q.id, e, 1, q.c, Math.cos(q.p), Math.sin(q.p)); } if (q.t > 0) return false; done(q.n, q.id, x, z, q.c); return true; },
  spike(q, dt) { q.t -= dt; q.m.position.y = q.t > .45 ? -1 + (.6 - q.t) / .15 : q.t < .2 ? (q.t - .2) * 8 : 0; return q.t <= 0; },
};
function rm(q) { if (q.m) G.scene.remove(q.m); if (q.l) { G.scene.remove(q.l); q.l.dispose(); } q.m = q.l = null; }

// --- Klawisze
let sayJam = 0; const spinning = () => live.some(q => q.f === 'spin' && q.own);
export function cast(code) {
  if (G.jam[code] > 0) { if (sayJam < G.time) { sayJam = G.time + 1.5; G.ui.say('Ten klawisz jest zagłuszony'); } return; }
  if (pending || gcd > 0 || G.vit.life <= 0 || G.hero.spinT > 0) return; let want = [], ks = []; for (const id in N) if (N[id].type === 'key:' + code && heads[id].length) { const r = heads[id].filter(h => !(cds[h] > 0)); if (r.length) { ks.push(id); want.push(...r); } } if (!want.length) return; want = [...new Set(want)];
  const c = want.reduce((a, h) => a + N[h].st.cost_, 0); if (G.vit.mana < c) { const ok = want.filter(h => N[h].st.cost_ <= .01); if (!ok.length) { G.ui.noMana(); return; } want = ok; } else G.vit.mana -= c;
  want = want.filter(h => { const l = N[h].st.life_; if (!l) return true; if (G.vit.life <= l + 1) return false; G.vit.life -= l; return true; }); if (!want.length) { G.ui.say('Za mało życia'); return; }
  for (const h of want) if (N[h].st.free && N[h].st.cost_ > .05 && Math.random() * 100 < Math.min(80, N[h].st.free)) { mana(N[h].st.cost_); G.ui.number(G.hero.x, 2.5, G.hero.z, 'Gratis', false, '#9fd4ff'); }
  gcd = G.P.castRate / speed(); for (const h of want) cds[h] = Math.max(gcd, N[h].st.cd_); const f = N[want[0]].s.form; G.hero.over = f === 'nova' || f === 'rain' || f === 'line' || f === 'slash' && G.hero.kind === 'hammer'; G.hero.cast = Math.max(0, .13 - .13 / speed()); pending = { ks, want };
}
export const maxDash = () => 1 + mod('dash.charges'); export const dashCd = () => 2.2 / (1 + (mod('cdr') + mod('dash.cd')) / 100);
const hand = new THREE.Vector3(), plain = k => power() * k / 100 * (1 + mod('all.dmg') / 100);
export function doDash() {
  const h = G.hero; if (dash.n < 1 || h.dashT > 0 || G.vit.life <= 0) return false; dash.n--; let { x, z } = G.wish; const l = Math.hypot(x, z); if (l > .01) { x /= l; z /= l; } else { x = Math.sin(h.aim); z = Math.cos(h.aim); }
  G.goal(null); const D = G.P.dash * (1 + mod('dash.dist') / 100); let land = null, gap = false; // zryw przenosi nad przepascia, jesli jest gdzie wyladowac
  for (let d = .4; d < D * 1.3 && !land; d += .2) { const ax = h.x + x * d, az = h.z + z * d; if (!G.world.tile(ax, az)) gap = true; else if (gap && G.world.free(ax, az, .42)) land = [ax, az]; }
  h.dash(x, z, land ? Math.hypot(land[0] - h.x, land[1] - h.z) : D, land); G.vit.safe = .24; G.snd.dash(); dash.seen = new Set(); G.fx.ring(h.x, h.z, 1.4, .35, 0x70e8d0);
  const n = mod('dash.nova'); if (n) { G.fx.ring(h.x, h.z, 3.2, .45, 0x70d8ff); for (const e of inR(h.x, h.z, 2.8)) hurt(e, plain(n), { color: '#a8ecff', freeze: .8 }); G.snd.ice(); }
  if (mod('dash.shield')) G.vit.shield = Math.max(G.vit.shield, mod('dash.shield')); if (mod('dash.haste')) G.vit.haste = 2; G.later(.18, () => event('dash')); return true;
}
export function updateSkills(dt) {
  const { hero, fx } = G; gcd -= dt; for (const k in cds) cds[k] -= dt; for (const k in G.jam) if ((G.jam[k] -= dt) <= 0) delete G.jam[k]; if ((comboT -= dt) <= 0) combo = 0;
  if (pending && hero.cast >= .13) { const p = pending; pending = null; if (hero.war) hand.set(hero.x, 1.2, hero.z); else hero.castHand(hand); const c = { ...here(), x: hand.x, z: hand.z, me: true, allow: new Set(p.want) }, d = Math.hypot(c.tx - hero.x, c.tz - hero.z); if (!hero.war && d > 1.6) c.a = Math.atan2(c.tz - hand.z, c.tx - hand.x); if (['nova', 'spin', 'orbit'].includes(N[p.want[0]]?.s.form)) { c.x = hero.x; c.z = hero.z; } for (const k of p.ks) emit(k, 'cast', c); if (!hero.war && hero.dashT <= 0) { hero.vx -= Math.cos(c.a) * .6; hero.vz -= Math.sin(c.a) * .6; } }
  if ((tick3 += dt) > 3) { tick3 = 0; if (G.enemies.some(e => !e.asleep)) event('tick'); } if ((low2 += dt) > 2 && G.vit.life > 0 && G.vit.life < G.vit.maxLife * .35) { low2 = 0; event('low'); }
  if ((bar2 += dt) > 2) { const q = G.vit.mana / G.vit.maxMana; if (G.enemies.some(e => !e.asleep) && (q > .99 || q < .25)) { bar2 = 0; event(q > .5 ? 'full' : 'empty'); } }
  tokens = Math.min(40, tokens + dt * 260 * Math.max(0, 1 - live.length / 260)); let m = queue.length; while (m-- > 0 && tokens >= 1) { const [id, c] = queue.shift(); if (c.dep) tokens--; exec(id, c); if (live.length > 260) tokens = 0; } if (queue.length > 400) queue.splice(0, queue.length - 400);
  if (dash.n < maxDash()) { dash.t += dt; if (dash.t >= dashCd()) { dash.t = 0; dash.n++; } } else { dash.t = 0; dash.n = maxDash(); }
  if (hero.dashT > 0) { for (let i = 0; i < 4; i++) fx.emit(hero.x + rnd(-.3, .3), rnd(.2, 1.8), hero.z + rnd(-.3, .3), 0, rnd(.5), 0, .3, 1.2, 1, rnd(.25, .5), rnd(.2, .5), .5); const k = mod('dash.hit'); if (k) for (const e of inR(hero.x, hero.z, 1.1)) if (!dash.seen.has(e)) { dash.seen.add(e); hurt(e, plain(k), { color: '#a8ecff', stun: .3 }); } }
  const L = fx.lights[2]; let lit = null; for (let i = live.length; i--;) { const q = live[i]; if (!q) continue; if (STEP[q.f](q, dt)) { rm(q); const j = live[i] === q ? i : live.indexOf(q); if (j >= 0) live.splice(j, 1); } else if (q.f === 'shot' || q.f === 'orb') lit = q; }
  L.intensity = damp(L.intensity, lit ? 26 : 0, 18, dt); if (lit) { L.color.set(EL[lit.n.st.el].c); L.position.copy(lit.m.position); }
}
export function clearSkills() { for (const q of live) rm(q); live.length = queue.length = 0; pending = null; G.jam = {}; dash.n = maxDash(); if (G.hero) G.hero.spinT = 0; for (const k in cds) cds[k] = 0; }
export const load = () => ({ live: live.length, queue: queue.length });
