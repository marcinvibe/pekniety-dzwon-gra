import * as THREE from 'three';
import { parts, sph, cone, tor, lathe } from './hero.js';
import { bellGeo } from './world.js';
import { G, S, mod, power } from './state.js';
import { wardHit, wardNear } from './stage.js';
import { bar } from './skills.js';
import { KEYS } from './graph.js';
import { rnd, pick, clamp, damp, angDamp, rimMat, glow, blob, TAU } from './util.js';

const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), rock = r => new THREE.DodecahedronGeometry(r, 0);
const SOOT = 0x34302f, IRON = 0x4a5254, BRZ = 0xa8693f, RUST = 0x7a3a26, SLAG = 0x4d4643;
const hot = glow(0xff7a28, 1.3), hotPale = glow(0xffd080, 1.2), mint = glow(0x58f0a0, 1.2), violet = glow(0xb070ff, 1.3), cache = {};
const GLOW = { caster: hotPale, healer: mint, jammer: violet, thief: hotPale };
const geo = (k, f) => cache[k] || (cache[k] = parts(f()));
// Kazdy typ: staty, a w "make" czesci [nazwa, x, y, z, bryly, bryly swiecace]
export const TYPES = {
  imp: { n: 'Sadzak', hp: 22, dmg: 7, sp: 4.7, r: .42, xp: 5, h: 1.3, rim: 0xff8a50, make: () => [
    ['body', 0, .72, 0, [[sph(.34, 9, 7), SOOT, 0, 0, 0, .3, 0, 0, 1, .95, 1.1], [cone(.1, .15, .42), IRON, .05, .4, -.16, -.35], [tor(.1, .03), BRZ, .05, .6, -.23, 1.2], [box(.42, .07, .1), IRON, 0, -.02, .34]], [[sph(.17, 8, 6), 0xffffff, 0, -.1, .25, 0, 0, 0, 1.2, .55, .6], [sph(.04, 6, 5), 0xffffff, -.12, .14, .33], [sph(.055, 6, 5), 0xffffff, .12, .16, .32]]],
    ['armL', -.36, .8, 0, [[cone(.06, .1, .5), SOOT, 0, -.24, 0], [box(.16, .18, .14), IRON, 0, -.52, .04]]], ['armR', .36, .8, 0, [[cone(.06, .1, .5), SOOT, 0, -.24, 0], [box(.16, .18, .14), IRON, 0, -.52, .04]]], ['legL', -.16, .45, 0, [[cone(.09, .07, .4), SOOT, 0, -.22, 0], [box(.15, .08, .24), IRON, 0, -.41, .05]]], ['legR', .16, .45, 0, [[cone(.09, .07, .4), SOOT, 0, -.22, 0], [box(.15, .08, .24), IRON, 0, -.41, .05]]]] },
  caster: { n: 'Odlewnik', hp: 28, dmg: 10, sp: 3.1, r: .45, xp: 9, h: 2.1, rim: 0xffb060, float: 1, make: () => [
    ['body', 0, .3, 0, [[lathe([[.05, 0], [.42, .1], [.3, .6], [.2, 1], [.3, 1.18], [.1, 1.25]]), 0x5b3f52], [tor(.27, .035), BRZ, 0, .72, 0, 1.57]]], ['head', 0, 1.72, 0, [[cone(.32, .2, .36, true), IRON], [tor(.32, .04), BRZ, 0, .18, 0, 1.57], [cone(.2, .02, .1), IRON, 0, -.2, 0]], [[cone(.29, .29, .04), 0xffffff, 0, .13, 0], [box(.22, .05, .04), 0xffffff, 0, -.02, .26]]],
    ['armL', -.34, 1.35, 0, [[cone(.05, .13, .6), 0x5b3f52, 0, -.28, 0]], [[sph(.07, 6, 5), 0xffffff, 0, -.62, 0]]], ['armR', .34, 1.35, 0, [[cone(.05, .13, .6), 0x5b3f52, 0, -.28, 0]], [[sph(.07, 6, 5), 0xffffff, 0, -.62, 0]]]] },
  bomb: { n: 'Iskrownik', hp: 15, dmg: 20, sp: 5.9, r: .4, xp: 7, h: 1.3, rim: 0xff5030, make: () => [
    ['body', 0, .75, 0, [[sph(.36, 12, 9), RUST], [tor(.37, .045), IRON, 0, 0, 0, 1.57], [tor(.37, .045), IRON], [cone(.08, .12, .2), BRZ, 0, .42, 0]], [[sph(.09, 6, 5), 0xffffff, 0, .58, 0], [box(.2, .07, .05), 0xffffff, 0, .1, .35]]], ['legL', -.17, .45, 0, [[cone(.05, .05, .42), IRON, 0, -.21, 0]]], ['legR', .17, .45, 0, [[cone(.05, .05, .42), IRON, 0, -.21, 0]]]] },
  brute: { n: 'Szlakowiec', hp: 105, dmg: 22, sp: 2.7, r: .85, xp: 20, h: 2.8, rim: 0xff8040, make: () => [
    ['body', 0, 1.45, 0, [[rock(.75), SLAG, 0, 0, 0, .4, .3, 0, 1.15, 1, .9], [rock(.42), SLAG, -.62, .42, -.05], [rock(.5), IRON, .62, .42, -.05, 1], [rock(.3), SOOT, 0, .62, .32]], [[sph(.42, 8, 6), 0xffffff, 0, .02, .42, 0, 0, 0, .9, .35, .75], [box(.26, .06, .06), 0xffffff, 0, .66, .6]]],
    ['armL', -.88, 1.75, 0, [[rock(.27), SLAG, 0, -.35, 0], [rock(.4), SLAG, 0, -.95, .1]]], ['armR', .88, 1.75, 0, [[rock(.27), SLAG, 0, -.35, 0], [box(.62, .3, .95), IRON, 0, -1, .1], [box(.42, .5, .5), IRON, 0, -.8, .1]]], ['legL', -.36, .85, 0, [[rock(.3), SLAG, 0, -.3, 0], [rock(.32), SOOT, 0, -.62, .06]]], ['legR', .36, .85, 0, [[rock(.3), SLAG, 0, -.3, 0], [rock(.32), SOOT, 0, -.62, .06]]]] },
  shield: { n: 'Tarczownik', tip: 'zatrzymuje ciosy z przodu, zajdź go z boku', hp: 52, dmg: 13, sp: 2.9, r: .55, xp: 14, h: 1.9, rim: 0x90c0d0, make: () => [
    ['body', 0, 1, 0, [[box(.62, .7, .42), IRON], [sph(.24, 8, 6), SOOT, 0, .5, .02], [cone(.2, .27, .2), BRZ, 0, .66, 0], [box(.7, .1, .48), BRZ, 0, -.3, 0]], [[box(.26, .05, .05), 0xffffff, 0, .52, .24]]], ['armL', -.42, 1.2, 0, [[cone(.09, .12, .5), IRON, 0, -.2, 0]]], ['armR', .42, 1.2, 0, [[cone(.08, .1, .5), SOOT, 0, -.22, 0], [cone(.05, .05, 1), 0x5c4028, 0, -.45, .3, 1.57], [cone(.01, .12, .3), BRZ, 0, -.45, .92, 1.57]]],
    ['guard', -.1, .95, .52, [[box(1.05, 1.35, .1), 0x5b7a80], [box(1.15, .12, .14), BRZ, 0, .62, 0], [box(1.15, .12, .14), BRZ, 0, -.62, 0], [sph(.19, 8, 6), BRZ, 0, 0, .06]]], ['legL', -.18, .55, 0, [[cone(.12, .1, .5), IRON, 0, -.25, 0], [box(.2, .1, .32), SOOT, 0, -.5, .05]]], ['legR', .18, .55, 0, [[cone(.12, .1, .5), IRON, 0, -.25, 0], [box(.2, .1, .32), SOOT, 0, -.5, .05]]]] },
  healer: { n: 'Uzdrowiciel', tip: 'leczy innych, zabij go pierwszego', hp: 34, dmg: 0, sp: 3.4, r: .45, xp: 15, h: 2.2, rim: 0x60f0a8, float: 1, make: () => [
    ['body', 0, .3, 0, [[lathe([[.05, 0], [.46, .15], [.34, .5], [.16, 1.05], [.26, 1.2], [.1, 1.28]]), 0x3f6a58], [tor(.3, .035), BRZ, 0, .55, 0, 1.57]]], ['head', 0, 1.75, 0, [[lathe([[.02, -.22], [.2, -.1], [.22, .1], [.05, .24]]), 0xcbbfa8], [tor(.36, .035), BRZ, 0, .1, -.12]], [[box(.2, .05, .04), 0xffffff, 0, 0, .21]]],
    ['armL', -.34, 1.35, 0, [[cone(.05, .12, .6), 0x3f6a58, 0, -.28, 0]], [[sph(.1, 6, 5), 0xffffff, 0, -.66, 0]]], ['armR', .34, 1.35, 0, [[cone(.05, .12, .6), 0x3f6a58, 0, -.28, 0]], [[sph(.1, 6, 5), 0xffffff, 0, -.66, 0]]]] },
  swarm: { n: 'Opiłek', hp: 7, dmg: 3, sp: 5.6, r: .26, xp: 1.5, h: .8, rim: 0xc0c8d0, make: () => [
    ['body', 0, .36, 0, [[new THREE.OctahedronGeometry(.24, 0), 0x7a868c, 0, 0, 0, 0, .4, 0, 1, .7, 1.4], [cone(.01, .07, .3), IRON, -.12, .16, -.1, -.6], [cone(.01, .07, .3), IRON, .12, .16, -.1, -.6]], [[box(.18, .05, .04), 0xffffff, 0, .04, .26]]], ['legL', -.15, .26, 0, [[cone(.02, .05, .28), IRON, -.05, -.13, 0]]], ['legR', .15, .26, 0, [[cone(.02, .05, .28), IRON, .05, -.13, 0]]]] },
  jammer: { n: 'Zagłuszacz', tip: 'jego fioletowe kule wyłączają klawisz na 3 s', hp: 34, dmg: 5, sp: 2.9, r: .5, xp: 14, h: 2.2, rim: 0xb880ff, float: 1, make: () => [
    ['body', 0, .35, 0, [[lathe([[.05, 0], [.3, .15], [.2, .6], [.34, 1], [.1, 1.15]]), 0x443a5c], [tor(.32, .04), IRON, 0, .95, 0, 1.57]]], ['head', 0, 1.8, 0, [[cone(.52, .12, .5, true), BRZ, 0, 0, .16, 1.57], [cone(.1, .1, .3), IRON, 0, 0, -.16, 1.57]], [[sph(.14, 8, 6), 0xffffff, 0, 0, .2]]],
    ['armL', -.4, 1.3, 0, [[cone(.05, .1, .6), 0x443a5c, 0, -.28, 0]]], ['armR', .4, 1.3, 0, [[cone(.05, .1, .6), 0x443a5c, 0, -.28, 0]]]] },
  furnace: { n: 'Piec', hp: 150, dmg: 0, sp: 0, r: 1.05, xp: 26, h: 2.9, rim: 0xff8040, still: 1, make: () => [
    ['body', 0, 0, 0, [[lathe([[.05, 0], [1.05, 0], [1.1, .5], [.85, 1.5], [.45, 2], [.4, 2.6], [.5, 2.75], [.3, 2.75]]), 0x6a5048], [tor(1.02, .09), BRZ, 0, .55, 0, 1.57], [tor(.7, .08), IRON, 0, 1.65, 0, 1.57], [box(.95, .14, .3), IRON, 0, 1.12, .86], [box(.95, .14, .4), IRON, 0, .28, .98]], [[box(.72, .7, .2), 0xffffff, 0, .7, .92], [cone(.34, .34, .06), 0xffffff, 0, 2.74, 0]]]] },
  thief: { n: 'Skarbnik', tip: 'ucieka, goń go', hp: 120, dmg: 0, sp: 5, r: .5, xp: 45, h: 1.8, rim: 0xffd060, make: () => [
    ['body', 0, .85, 0, [[sph(.36, 9, 7), 0x3d5a57], [sph(.62, 9, 7), 0x8a6a3a, 0, .4, -.5, 0, 0, 0, 1, 1, .9], [tor(.2, .06), BRZ, 0, .98, -.55, 1.57], [cone(.05, .34, .42), 0x3d5a57, 0, .5, .08]], [[sph(.05, 6, 5), 0xffffff, -.12, .32, .3], [sph(.05, 6, 5), 0xffffff, .12, .32, .3], [sph(.1, 6, 5), 0xffffff, .2, .95, -.4]]], ['armL', -.38, .95, 0, [[cone(.06, .09, .45), 0x3d5a57, 0, -.2, 0]]], ['armR', .38, .95, 0, [[cone(.06, .09, .45), 0x3d5a57, 0, -.2, 0]]], ['legL', -.16, .5, 0, [[cone(.1, .07, .45), SOOT, 0, -.24, 0]]], ['legR', .16, .5, 0, [[cone(.1, .07, .45), SOOT, 0, -.24, 0]]]] },
  hromgar: { n: 'Hromgar, Żywy Dzwon', hp: 1000, dmg: 24, sp: 2.5, r: 1.7, xp: 160, h: 5, boss: 1, float: 1, rim: 0xffa060, make: () => {
    const hand = s => [[box(.8, .35, .9), BRZ], [box(.18, .22, .5), IRON, -.29, 0, .6, .3], [box(.18, .22, .56), IRON, -.02, 0, .64, .3], [box(.18, .22, .5), IRON, .25, 0, .6, .3], [box(.2, .22, .5), IRON, s * -.5, 0, .2, 0, s * -.6], [tor(.42, .09), IRON, 0, 0, -.45]];
    return [['body', 0, .9, 0, [[bellGeo(10), BRZ, 0, 0, 0, 0, 0, 0, 2.7, 3, 2.7], [tor(1.83, .13), IRON, 0, .12, 0, 1.57], [tor(1.2, .08), IRON, 0, 1.6, 0, 1.57], [tor(.4, .13), IRON, 0, 3.2, 0], [box(.75, .12, .2), IRON, -.42, 2.25, 1.02, 0, 0, -.3], [box(.75, .12, .2), IRON, .42, 2.25, 1.02, 0, 0, .3]], [[sph(.13, 8, 6), 0xffffff, -.38, 2.03, 1.06], [sph(.13, 8, 6), 0xffffff, .38, 2.03, 1.06], [box(.07, .6, .1), 0xffffff, .16, 1.55, 1.18, .1, 0, .4], [box(.07, .6, .1), 0xffffff, .2, 1.05, 1.3, .25, 0, -.45], [box(.07, .55, .1), 0xffffff, .22, .55, 1.48, .4, 0, .35], [sph(.75, 10, 8), 0xffffff, 0, .25, 0]]],
      ['armL', -2.5, 1.9, .5, hand(-1)], ['armR', 2.5, 1.9, .5, hand(1)]]; } },
  zarna: { n: 'Żarna, Matka Miechów', hp: 900, dmg: 20, sp: 3.5, r: 1.4, xp: 170, h: 5, boss: 1, float: 1, rim: 0xe890ff, make: () => {
    const wing = s => [0, 1, 2, 3].map(i => [cone(.62 - i * .1, .5 - i * .1, .2), i % 2 ? RUST : 0x6b2f45, s * i * .42, i * .16, 0, 0, 0, 1.57, 1, 1, 1.5]).concat([[box(.15, 1.9, .15), BRZ, s * 1.65, .3, 0, 0, 0, s * -.35]]);
    return [['body', 0, .7, 0, [[lathe([[.05, 0], [.9, .25], [1, .8], [.6, 1.6], [.75, 2.2], [.5, 2.7], [.1, 2.8]]), 0x6b2f45], [tor(.95, .1), BRZ, 0, .8, 0, 1.57], [tor(.64, .08), BRZ, 0, 1.6, 0, 1.57], [box(.9, .1, .12), IRON, 0, 1, .95], [box(.9, .1, .12), IRON, 0, .7, 1]], [[sph(.55, 10, 8), 0xffffff, 0, .85, .55, 0, 0, 0, 1, .8, .8]]],
      ['head', 0, 3.75, 0, [[lathe([[.02, -.5], [.3, -.3], [.4, .1], [.25, .4], [.05, .45]]), 0xcbbfa8], [cone(.05, .16, .9), IRON, -.3, .6, 0, 0, 0, .5], [cone(.05, .16, .9), IRON, .3, .6, 0, 0, 0, -.5], [cone(.05, .14, 1), IRON, 0, .8, -.05]], [[sph(.06, 6, 5), 0xffffff, -.14, .05, .36], [sph(.06, 6, 5), 0xffffff, .14, .05, .36], [sph(.05, 6, 5), 0xffffff, 0, .22, .34]]], ['armL', -.85, 2.6, 0, wing(-1)], ['armR', .85, 2.6, 0, wing(1)]]; } },
};
const AFX = [['Prędki', 0x60ffd0, e => { e.sp *= 1.45; }], ['Kuty', 0xffd060, e => { e.max *= 1.7; }], ['Wściekły', 0xff4040, e => { e.dmg *= 1.5; }], ['Lodoodporny', 0x70b0ff, e => { e.noFreeze = true; }]];
const debris = [], shots = [], waves = [], shotGeo = new THREE.IcosahedronGeometry(.2, 1);
export { shots };

export function spawn(type, x, z, w, elite = false, asleep = false, room = null) {
  const T = TYPES[type], root = new THREE.Group(), mat = rimMat({ vertexColors: true, roughness: .55, metalness: T.boss ? .6 : .3, side: T.boss ? THREE.DoubleSide : THREE.FrontSide }, T.rim, 2.6, .7), p = {};
  T.make && T.make().forEach(([k, px, py, pz, a, b]) => {
    const g = new THREE.Group(); g.position.set(px, py, pz); g.userData.y = py; g.userData.x = px; const m = new THREE.Mesh(geo(type + k, () => a), mat); m.castShadow = true; g.add(m);
    if (b) g.add(new THREE.Mesh(geo(type + k + 'g', () => b), GLOW[type] || hot)); root.add(g); p[k] = g;
  });
  const e = { type, T, root, mat, p, x, z, r: T.r, sp: T.sp * rnd(.92, 1.08), dmg: T.dmg * 1.1 ** (w - 1), max: T.hp * (T.boss ? 1.25 : 1.2) ** (w - 1), xp: T.xp * .7 * (1 + .14 * (w - 1)), yaw: rnd(TAU), t: rnd(9), cd: rnd(.4, 1.2), born: 0, kx: 0, kz: 0, frozen: 0, chill: 0, stun: 0, burn: 0, burnT: 0, flash: 0, atk: 0, phase: 0, w, scale: 1, name: T.n, elite, asleep, room };
  if (G.trial('pospiech')) e.sp *= 1.25; root.add(blob(T.r * 1.25));
  if (elite) { const a = pick(AFX); a[2](e); e.max *= 2.8; e.xp *= 3.5; e.scale = 1.35; e.r *= 1.25; e.name = `${a[0]} ${T.n}`; mat.userData.rim.value.set(a[1]).multiplyScalar(2); }
  e.hp = e.max; root.position.set(x, 0, z); root.scale.setScalar(asleep ? e.scale : .01); if (asleep) e.born = 1; root.rotation.y = e.yaw; G.scene.add(root); G.enemies.push(e); if (!asleep) { G.fx.ring(x, z, T.boss ? 5 : 1.3, .6, 0xff6a30); warn(e); } return e;
}
const told = new Set(), warn = e => { if (e.T.tip && !told.has(e.type)) { told.add(e.type); G.ui.say(`${e.T.n}: ${e.T.tip}`); } };
const wake = e => { if (!e.asleep) return; e.asleep = false; warn(e); e.cd = Math.max(e.cd, .5); if (e.T.boss) { G.ui.say(e.T.n, true); G.snd.bell(.4); e.cd = 1.4; } for (const q of G.enemies) if (q.room === e.room && q.asleep) wake(q); };
export function hurt(e, dmg, o = {}) {
  if (e.dead || e.born < .25) return null; wake(e);
  if (e.type === 'shield' && !o.dot && !(e.open > 0) && e.frozen <= 0 && e.stun <= 0) { // tarcza zatrzymuje to, co przychodzi z przodu
    let sx = -(o.kx || 0), sz = -(o.kz || 0); if (!sx && !sz) { sx = G.hero.x - e.x; sz = G.hero.z - e.z; } const l = Math.hypot(sx, sz) || 1;
    if ((sx * Math.sin(e.yaw) + sz * Math.cos(e.yaw)) / l > .42) { dmg *= .12; o = { color: '#9fc4d0' }; e.guard = 1; G.snd.clang(1.3); for (let i = 0; i < 5; i++) G.fx.emit(e.x + sx / l * .6, 1.1, e.z + sz / l * .6, rnd(-3, 3), rnd(1, 4), rnd(-3, 3), 1.4, 1.6, 1.8, .3, .16, -8); }
  }
  const crit = !o.dot && Math.random() * 100 < 5 + mod('crit') + (o.crit || 0); if (crit) dmg *= 1.6 + mod('critd') / 100;
  dmg *= rnd(.92, 1.08); if (o.critd && crit) dmg *= 1 + o.critd / 160; e.hp -= dmg; if (!o.dot) e.flash = 1; G.ui.number(e.x, e.T.h * e.scale * .8, e.z, Math.max(1, Math.round(dmg)), crit, o.color || '#ffd9b0', o.dot);
  const k = e.T.boss || e.T.still ? 0 : e.type === 'brute' ? .35 : 1; if (o.kx || o.kz) { e.kx += o.kx * k; e.kz += o.kz * k; }
  if (o.freeze) { if (e.T.boss || e.noFreeze) e.chill = Math.max(e.chill, o.freeze); else e.frozen = Math.max(e.frozen, o.freeze); }
  if (o.stun && !e.T.boss) e.stun = Math.max(e.stun, o.stun); if (o.burn) { e.burn = Math.max(e.burnT > 0 ? e.burn : 0, o.burn); e.burnT = 3; e.bleed = !!o.bleed; }
  if (o.chill) e.chill = Math.max(e.chill, o.chill); if (e.hp <= 0) kill(e, o); return { crit, dead: e.dead };
}
function kill(e, o) {
  e.dead = true; e.mat.emissive.setScalar(0); G.enemies.splice(G.enemies.indexOf(e), 1); const ice = e.frozen > 0; e.root.updateMatrixWorld(true);
  for (const k in e.p) { const g = e.p[k]; G.scene.attach(g); debris.push({ g, m: e.mat, vx: (o.kx || 0) * .7 + rnd(-3, 3), vy: rnd(3, 7), vz: (o.kz || 0) * .7 + rnd(-3, 3), rx: rnd(-9, 9), rz: rnd(-9, 9), t: 0 }); }
  G.scene.remove(e.root); const n = e.T.boss ? 160 : 22;
  for (let i = 0; i < n; i++) G.fx.emit(e.x + rnd(-.4, .4), rnd(.4, e.T.h * .8), e.z + rnd(-.4, .4), rnd(-5, 5), rnd(1, 7), rnd(-5, 5), ice ? .5 : 2.6, ice ? 1.6 : .8, ice ? 2.4 : .2, rnd(.3, .9), rnd(.1, .35), -9);
  if (e.type === 'furnace') { G.fx.explode(e.x, 1.2, e.z, 1.1); G.snd.boom(); G.shake(.35); }
  if (e.T.boss) { for (let i = 0; i < 5; i++) G.later(i * .16, () => G.fx.explode(e.x + rnd(-2, 2), rnd(1, 3), e.z + rnd(-2, 2))); G.snd.bell(.5); G.snd.boom(); G.shake(.9); for (const s of shots) s.life = 0; }
  if (e.type === 'bomb' && !e.blown) blast(e, .12);
  G.killed(e);
}
function blast(e, delay = 0) { // Iskrownik rani takze inne potwory
  e.blown = true; const { x, z, dmg } = e;
  G.later(delay, () => { G.fx.explode(x, .7, z); G.snd.boom(); G.shake(.2); if (Math.hypot(G.hero.x - x, G.hero.z - z) < 2.5) G.hit(dmg); wardNear(x, z, 2.5, dmg); for (const q of [...G.enemies]) if (Math.hypot(q.x - x, q.z - z) < 2.8) hurt(q, 20 + q.max * .18, { color: '#ff9a50' }); });
}
function shoot(x, z, a, sp, dmg, y = 1.2, s = 1, jam = false) { const o = new THREE.Mesh(shotGeo, jam ? violet : hot); o.position.set(x, y, z); o.scale.setScalar(s); G.scene.add(o); shots.push({ o, dx: Math.cos(a) * sp, dz: Math.sin(a) * sp, dmg, life: 4.5, r: .2 * s, jam }); }
export const danger = (x, z, r, t, dmg, e) => { G.fx.ring(x, z, r, t, 0xff3a1c, 3); G.later(t, () => { if (e?.dead) return; G.fx.ring(x, z, r * 1.1, .4, 0xff8a40); G.shake(.25); G.snd.boom(); for (let i = 0; i < 30; i++) { const a = rnd(TAU); G.fx.emit(x + Math.cos(a) * r * .6, .1, z + Math.sin(a) * r * .6, Math.cos(a) * 4, rnd(2, 6), Math.sin(a) * 4, 2.4, .7, .2, rnd(.3, .6), rnd(.15, .4), -9); } if (Math.hypot(G.hero.x - x, G.hero.z - z) < r) G.hit(dmg); if (e) wardNear(x, z, r, dmg); }); };
// Zagluszenie: losowy klawisz milknie, ale nigdy wszystkie naraz
function jamKey() { const l = bar().map(b => b.code).filter(c => !(G.jam[c] > 0)); if (l.length < 2) return; const c = pick(l); G.jam[c] = 3; G.ui.say(`Zagłuszony klawisz: ${KEYS[c]}`); G.snd.zap(); }
const flee = new Int16Array(240 * 240);
const toll = (e, sp = 7.5) => { const o = G.fx.band(e.x, e.z, 0xff9a50); o.material.uniforms.g.value = rnd(TAU); waves.push({ o, x: e.x, z: e.z, r: 1.6, sp, dmg: e.dmg, hit: false }); G.snd.bell(.45); G.shake(.2); };
const minions = (e, t, n) => { if (G.enemies.filter(q => !q.asleep).length < 16) for (let i = 0; i < n; i++) { const a = rnd(TAU); if (G.world.free(e.x + Math.cos(a) * 4, e.z + Math.sin(a) * 4, .6)) spawn(t, e.x + Math.cos(a) * 4, e.z + Math.sin(a) * 4, e.w); } };

const BOSS = {
  hromgar(e, d, a) {
    const k = ['toll', 'slam', 'toll2', 'slam', 'call'][e.phase++ % 5], rage = e.hp < e.max * .5;
    if (k === 'toll') { toll(e); if (rage) G.later(.8, () => !e.dead && toll(e)); e.cd = 2.2; }
    if (k === 'toll2') { [0, .7, 1.4].slice(0, rage ? 3 : 2).forEach(t => G.later(t, () => !e.dead && toll(e, 8.5))); e.cd = 3; }
    if (k === 'slam') { for (let i = 0; i < (rage ? 5 : 3); i++) G.later(i * .45, () => { if (e.dead) return; e.atk = 1; danger(G.hero.x + G.hero.vx * .3, G.hero.z + G.hero.vz * .3, 2.9, .75, e.dmg * 1.2, e); }); e.cd = rage ? 3.2 : 2.6; }
    if (k === 'call') { minions(e, 'imp', 5); e.cd = 1.6; }
  },
  zarna(e, d, a) {
    const k = ['fan', 'spiral', 'line', 'fan', 'call'][e.phase++ % 5], rage = e.hp < e.max * .5, fire = (b, s = 8) => !e.dead && shoot(e.x, e.z, b, s, e.dmg * .7, 1.4, 1.4); e.atk = 1;
    if (k === 'fan') { for (let v = 0; v < (rage ? 3 : 2); v++) G.later(v * .5, () => { const b = Math.atan2(G.hero.z - e.z, G.hero.x - e.x); for (let i = -3; i <= 3; i++) fire(b + (i + v % 2 * .5) * .2, 9); }); e.cd = 2.3; }
    if (k === 'spiral') { const n = rage ? 54 : 36; for (let i = 0; i < n; i++) G.later(i * .06, () => { fire(a + i * .42, 6); if (rage) fire(a + Math.PI + i * .42, 6); }); e.hold = n * .06; e.cd = n * .06 + 1; }
    if (k === 'line') { for (const s of rage ? [-.45, 0, .45] : [0]) for (let i = 1; i < 9; i++) { const x = e.x + Math.cos(a + s) * i * 2.4, z = e.z + Math.sin(a + s) * i * 2.4; G.later(i * .07, () => !e.dead && danger(x, z, 1.7, .75, e.dmg, e)); } e.hold = 1; e.cd = 2.4; }
    if (k === 'call') { minions(e, 'bomb', 4); e.cd = 1.8; }
  },
};
export function updateMonsters(dt) {
  const H = G.hero, L = G.enemies, dead = G.vit.life <= 0;
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { // potwory rozpychaja sie nawzajem
    const a = L[i], b = L[j]; if (a.asleep || b.asleep) continue; const dx = b.x - a.x, dz = b.z - a.z, m = a.r + b.r, q = dx * dx + dz * dz; if (q > m * m || q < 1e-6) continue;
    const d = Math.sqrt(q), k = (m - d) / d * .5, wa = b.r / m, wb = a.r / m; if (!a.T.still) G.world.move(a, -dx * k * wa, -dz * k * wa, .4); if (!b.T.still) G.world.move(b, dx * k * wb, dz * k * wb, .4);
  }
  for (const e of [...L]) {
    if (e.dead) continue;
    const far = Math.hypot(H.x - e.x, H.z - e.z); e.root.visible = far < 34;
    if (e.asleep) { const fd = G.world.dist(e.x, e.z); if (!dead && (e.T.boss ? far < 15 : far < 12.5) && fd >= 0 && fd < 13) wake(e); else { e.root.position.set(e.x, e.T.float ? Math.sin(G.time * 2 + e.t) * .1 : 0, e.z); continue; } }
    e.born += dt; e.root.scale.setScalar(e.scale * clamp(e.born / .5) * (1 + Math.max(0, .5 - e.born) * .3)); if (e.born < .5) continue;
    if (e.burnT > 0) { e.burnT -= dt; e.tick = (e.tick || 0) + dt; if (e.tick > .5) { e.tick -= .5; hurt(e, e.burn * .5, { dot: true, color: e.bleed ? '#ff5a5a' : '#ff8a3a' }); if (e.dead) continue; } if (Math.random() < dt * 14) G.fx.emit(e.x + rnd(-.3, .3), rnd(.3, 1.3), e.z + rnd(-.3, .3), 0, e.bleed ? .5 : 2, 0, e.bleed ? .9 : 2, e.bleed ? .05 : .6, .05, .5, .3, e.bleed ? -6 : 1); }
    e.flash = damp(e.flash, 0, 14, dt); const ice = e.frozen > 0 ? 1 : e.chill > 0 ? .4 : 0; e.mat.emissive.setRGB(e.flash * .32 + ice * .04, e.flash * .24 + ice * .28, e.flash * .17 + ice * .42);
    G.world.move(e, e.kx * dt, e.kz * dt, .4); e.kx = damp(e.kx, 0, 7, dt); e.kz = damp(e.kz, 0, 7, dt);
    const slow = e.chill > 0 ? .6 : 1; e.chill -= dt; if (e.frozen > 0) { e.frozen -= dt; e.root.position.set(e.x, 0, e.z); continue; } if (e.stun > 0) { e.stun -= dt; e.root.position.set(e.x + Math.sin(e.stun * 60) * .04, 0, e.z); continue; }
    const wd = G.level.ward, F = e.foe && wd && wd.hp > 0 ? wd : H, DT = dt * slow, dx = F.x - e.x, dz = F.z - e.z, d = Math.hypot(dx, dz) || 1, a = Math.atan2(dz, dx); e.t += DT; e.cd -= DT * (G.trial('pospiech') ? 1.3 : 1); e.open = (e.open || 0) - DT; e.guard = damp(e.guard || 0, 0, 8, DT); e.hold = (e.hold || 0) - DT; e.atk = Math.max(0, e.atk - DT * 1.8);
    let mv = 0, way = null; const near = e.r + (F === H ? .45 : 1.25), strike = () => F === H ? G.hit(e.dmg, e) : wardHit(e.dmg);
    if (dead) mv = 0;
    else if (e.T.boss) { if (e.cd <= 0) BOSS[e.type](e, d, a); mv = e.hold > 0 ? 0 : d > (e.type === 'zarna' ? 7 : 3.2) ? 1 : 0; if (d < near && e.cd < 1.5 && !e.touch) { G.hit(e.dmg * .5, e); e.touch = 1; } if (e.touch) { e.touch -= DT; if (e.touch < 0) e.touch = 0; } }
    else if (e.wind > 0) { e.wind -= DT; if (e.wind <= 0) { if ((e.type === 'imp' || e.type === 'swarm') && d < near + .9 || e.type === 'shield' && d < near + 1.3) strike(); if (e.type === 'jammer') shoot(e.x, e.z, a, 6.5, e.dmg, 1.4, 1.7, true); if (e.type === 'caster') shoot(e.x, e.z, Math.atan2(F.z + F.vz * .25 - e.z, F.x + F.vx * .25 - e.x), 8.5, e.dmg); if (e.type === 'bomb') { e.hp = 0; blast(e); kill(e, {}); continue; } } }
    else if (e.type === 'imp') { if (d < near + .45) { if (e.cd <= 0) { e.wind = .32; e.cd = 1.15; e.atk = 1; } } else mv = 1; }
    else if (e.type === 'caster') { mv = d > 10 ? 1 : d < 5.5 ? -.8 : 0; if (d < 12 && e.cd <= 0 && G.world.los(e.x, e.z, F.x, F.z)) { e.wind = .5; e.cd = 2.6; e.atk = 1; } }
    else if (e.type === 'swarm') { if (d < near + .4) { if (e.cd <= 0) { e.wind = .22; e.cd = .9; } } else mv = 1; }
    else if (e.type === 'shield') { if (d < near + .9) { if (e.cd <= 0) { e.wind = .5; e.open = 1.3; e.cd = 2.4; e.atk = 1.2; } } else if (!(e.open > 0)) mv = 1; }
    else if (e.type === 'jammer') { mv = d > 11 ? 1 : d < 6.5 ? -.8 : 0; if (d < 13 && e.cd <= 0 && G.world.los(e.x, e.z, F.x, F.z)) { e.wind = .7; e.cd = 5; e.atk = 1.2; G.fx.ring(e.x, e.z, 1.4, .7, 0xb070ff, 1); } }
    else if (e.type === 'healer') { mv = d > 12 ? 1 : d < 8 ? -1 : 0; if (e.cd <= 0) { e.cd = 2.6; const l = L.filter(q => q !== e && !q.dead && !q.asleep && !q.T.boss && !q.T.still && q.type !== 'healer' && q.hp < q.max * .95 && Math.hypot(q.x - e.x, q.z - e.z) < 9).slice(0, 5); for (const q of l) { const h = Math.min(q.max - q.hp, q.max * .2); q.hp += h; G.fx.bolt({ x: e.x, y: 1.4, z: e.z }, { x: q.x, y: q.T.h * .6, z: q.z }, 0x58f0a0, .14, .35, .25); G.ui.number(q.x, q.T.h * q.scale * .8, q.z, '+' + Math.max(1, Math.round(h)), false, '#7dffb4'); } if (l.length) { e.atk = 1; G.fx.ring(e.x, e.z, 2, .5, 0x58f0a0); } } }
    else if (e.type === 'furnace') { if (e.cd <= 0 && d < 24) { e.cd = 4.6; e.kids = (e.kids || []).filter(q => !q.dead); if (e.kids.length < 7) { e.atk = 1; G.snd.fire(); for (let i = 0, n = 2 + (e.w > 4); i < n; i++) { const b = a + rnd(-.9, .9), x = e.x + Math.cos(b) * 2.1, z = e.z + Math.sin(b) * 2.1; if (G.world.free(x, z, .5)) e.kids.push(spawn(Math.random() < .3 ? 'swarm' : 'imp', x, z, e.w)); } } } }
    else if (e.type === 'thief') { // biegnie do sali z dala od gracza, a zapedzony w rog przemyka obok
      const W = G.world; if (!e.goal || Math.hypot(e.goal.x - e.x, e.goal.z - e.z) < 1.6 || d < 4 && e.cd <= 0) { e.cd = 1.6; const l = W.chain.map(R => W.pos(R)).filter(p => Math.hypot(p.x - e.x, p.z - e.z) > 4), sc = p => Math.hypot(p.x - H.x, p.z - H.z) - .5 * Math.hypot(p.x - e.x, p.z - e.z) - (((p.x - e.x) * dx + (p.z - e.z) * dz) / d > 0 ? 9 : 0); e.goal = l.reduce((b, p) => sc(p) > sc(b) ? p : b); W.field(e.goal.x, e.goal.z, flee); }
      e.sp = G.P.speed * (d < 3 ? 1 : .8); if (d < 16) { way = W.steer(e.x, e.z, flee); mv = way ? 1 : 0; } if (Math.random() < dt * 5) G.fx.emit(e.x, 1.2, e.z, rnd(-1, 1), 2, rnd(-1, 1), 2, 1.6, .4, .7, .2, -8); }
    else if (e.type === 'bomb') { if (d < near + .8) { e.wind = .5; G.fx.ring(e.x, e.z, 2.5, .5, 0xff3a1c, 3); } else mv = 1; }
    else if (d < 3 && e.cd <= 0) { e.cd = 2.6; e.hold = .95; e.atk = 1.5; danger(e.x + dx / d * 1.9, e.z + dz / d * 1.9, 2.4 * e.scale, .8, e.dmg, e); } else if (e.hold <= 0 && d > 2) mv = 1;
    if (mv) { let ma = a; if (way) ma = Math.atan2(way[1], way[0]); else if (mv > 0 && !G.world.los(e.x, e.z, F.x, F.z)) { const st = G.world.steer(e.x, e.z); if (st) ma = Math.atan2(st[1], st[0]); else mv = 0; } const w = ma === a ? Math.sin(e.t * .9) * .35 : 0, c = Math.cos(ma + w), s = Math.sin(ma + w), ox = e.x, oz = e.z; G.world.move(e, c * mv * e.sp * DT, s * mv * e.sp * DT, .4); if (Math.hypot(e.x - ox, e.z - oz) < e.sp * DT * .3) G.world.move(e, -s * e.sp * DT, c * e.sp * DT, .4); }
    if (!e.T.still) e.yaw = angDamp(e.yaw, way ? Math.atan2(way[0], way[1]) : Math.atan2(dx, dz), e.type === 'shield' ? 1.7 : e.T.boss ? 3 : 8, DT); e.root.rotation.y = e.yaw; e.root.position.set(e.x, e.T.float ? Math.sin(e.t * 2) * .12 : 0, e.z);
    const p = e.p, s = Math.sin(e.t * e.sp * 2.3) * Math.abs(mv), w = e.atk; e.run = damp(e.run || 0, Math.abs(mv), 8, dt);
    if (p.legL) { p.legL.rotation.x = s * .9; p.legR.rotation.x = -s * .9; p.body.position.y = p.body.userData.y + Math.abs(s) * .08; p.body.rotation.x = .12 * e.run; }
    if (e.type === 'bomb') p.body.scale.setScalar(e.wind > 0 ? 1.15 + Math.sin(e.t * 50) * .15 : 1);
    if (p.guard) { const o = clamp(e.open > 0 ? 1 : 0); e.gx = damp(e.gx || 0, o, 10, dt); p.guard.position.x = p.guard.userData.x - e.gx * .55; p.guard.rotation.y = -e.gx * 1.1; p.guard.position.z = .52 - e.guard * .12; }
    if (e.type === 'furnace') { const k = 1 + Math.sin(e.t * 3) * .015 + w * .08; p.body.scale.set(k, 2 - k, k); if (Math.random() < dt * 16) G.fx.emit(e.x + rnd(-.2, .2), 2.8, e.z + rnd(-.2, .2), rnd(-.3, .3), rnd(1, 3), rnd(-.3, .3), 1.8, .5, .1, .8, .45, 1); }
    if (e.type === 'hromgar') { p.body.rotation.z = Math.sin(e.t * 1.7) * .1; p.body.rotation.x = .08; for (const [h, q] of [[p.armL, 0], [p.armR, 2]]) { h.position.y = h.userData.y + Math.sin(e.t * 1.6 + q) * .25 + Math.sin(w * Math.PI) * 1.3; h.rotation.x = .3 + Math.sin(w * Math.PI) * -.9; } }
    else if (e.type === 'zarna') { const f = 1 + Math.sin(e.t * 3.4) * .16 + w * .3; p.armL.scale.x = p.armR.scale.x = f; p.armL.rotation.z = -Math.sin(e.t * 1.7) * .15; p.armR.rotation.z = -p.armL.rotation.z; p.head.position.y = p.head.userData.y + Math.sin(e.t * 1.7) * .1; p.head.rotation.x = -w * .4; }
    else if (p.armL) { const lift = e.type === 'brute' ? -Math.min(1, w) * 2.4 : -w * 2.1; p.armL.rotation.x = -s * .7 + (e.type === 'brute' || e.type === 'shield' ? 0 : lift); p.armR.rotation.x = s * .7 + lift; }
  }
  for (let i = shots.length; i--;) { const s = shots[i], p = s.o.position; s.life -= dt; if (s.jam) { const b = angDamp(Math.atan2(s.dz, s.dx), Math.atan2(H.z - p.z, H.x - p.x), 1.1, dt), v = Math.hypot(s.dx, s.dz); s.dx = Math.cos(b) * v; s.dz = Math.sin(b) * v; } p.x += s.dx * dt; p.z += s.dz * dt; if (Math.random() < dt * 30) G.fx.emit(p.x, p.y, p.z, 0, .5, 0, ...(s.jam ? [1.1, .5, 2] : [2, .5, .15]), .35, .4 * s.o.scale.x); if (!dead && Math.hypot(H.x - p.x, H.z - p.z) < .38 + s.r) { if (G.hit(s.dmg) !== false) { s.life = 0; if (s.jam) jamKey(); } } else if (!s.jam && wardNear(p.x, p.z, .5, s.dmg)) s.life = 0; if (s.life <= 0 || !G.world.tile(p.x, p.z)) { G.scene.remove(s.o); shots.splice(i, 1); } }
  for (let i = waves.length; i--;) { const w = waves[i], u = w.o.material.uniforms; w.r += w.sp * dt; w.o.scale.setScalar(w.r / .9); u.q.value = clamp((w.r - 17) / 6); const d = Math.hypot(H.x - w.x, H.z - w.z), an = Math.atan2(H.z - w.z, H.x - w.x) - u.g.value;
    if (!w.hit && Math.abs(d - w.r) < .5 && Math.cos(an * 3) < .72 && w.r < 21) { w.hit = true; G.hit(w.dmg); } if (w.r > 23) { G.scene.remove(w.o); w.o.material.dispose(); waves.splice(i, 1); } }
  for (let i = debris.length; i--;) { const b = debris[i], g = b.g; b.t += dt; b.vy -= 18 * dt; g.position.x += b.vx * dt; g.position.y += b.vy * dt; g.position.z += b.vz * dt; if (g.position.y < .2 && b.vy < 0 && G.world.tile(g.position.x, g.position.z)) { g.position.y = .2; b.vy *= -.35; b.vx *= .6; b.vz *= .6; b.rx *= .5; b.rz *= .5; } g.rotation.x += b.rx * dt; g.rotation.z += b.rz * dt; if (b.t > 1.1) g.scale.multiplyScalar(Math.exp(-6 * dt)); if (b.t > 1.8) { G.scene.remove(g); b.m.dispose(); debris.splice(i, 1); } }
}
// Koniec zadania: pozostali wrogowie rozsypuja sie bez lupow
export function banish(f = q => !q.asleep) { for (const e of G.enemies.filter(f)) { e.dead = true; G.enemies.splice(G.enemies.indexOf(e), 1); for (let i = 0; i < 12; i++) G.fx.emit(e.x + rnd(-.4, .4), rnd(.2, e.T.h), e.z + rnd(-.4, .4), 0, rnd(.5, 3), 0, .5, 1.4, 1.1, rnd(.4, .9), .25, 1); G.scene.remove(e.root); e.mat.dispose(); } for (const s of shots) s.life = 0; }
export function clearMonsters() { for (const e of G.enemies) { G.scene.remove(e.root); e.mat.dispose(); } G.enemies.length = 0; for (const s of shots) G.scene.remove(s.o); shots.length = 0; for (const w of waves) G.scene.remove(w.o); waves.length = 0; }
