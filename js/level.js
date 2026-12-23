// Generowane plansze: gotowe do podlaczenia, na razie gra ich nie uzywa
import * as THREE from 'three';
import { World, THEMES } from './world.js';
import { hangBell } from './arena.js';
import { G, S } from './state.js';
import { spawn } from './monsters.js';
import { chestDrops } from './loot.js';
import { parts, tor, cone } from './hero.js';
import { rng, rnd, pick, lam, TAU } from './util.js';
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), vc = lam({ vertexColors: true, side: THREE.DoubleSide });
const gateGeo = parts([[cone(.45, .6, 3.6), 0x6a7672, -1.7, 1.8, 0], [cone(.45, .6, 3.6), 0x6a7672, 1.7, 1.8, 0], [box(4.6, .6, .9), 0x7c8a84, 0, 3.8, 0], [tor(1.3, .12, Math.PI), 0xb87c44, 0, 2.3, 0], [box(5, .3, 1.8), 0x505c58, 0, .02, 0]]);
const chestGeo = parts([[box(1.1, .55, .7), 0x6a4a2c, 0, .28, 0], [box(.12, .6, .76), 0xb87c44, -.38, .29, 0], [box(.12, .6, .76), 0xb87c44, .38, .29, 0]]), lidGeo = parts([[box(1.12, .26, .72), 0x7a5634, 0, .13, .36], [box(.13, .3, .78), 0xb87c44, -.38, .13, .36], [box(.13, .3, .78), 0xb87c44, .38, .13, .36], [box(.2, .22, .08), 0xe8c060, 0, .02, .74]]);
const portalMat = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: new THREE.Color() } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float t;uniform vec3 c;void main(){vec2 p=floor((u-.5)*24.)/12.;float v=sin(length(p)*9.-t*5.+atan(p.y,p.x)*3.);gl_FragColor=vec4(c*(.55+.45*step(0.,v)),.75);}' });
const pool = w => [['imp', 6], ['caster', w > 1 ? 2.4 : 0], ['bomb', w > 2 ? 2 : 0], ['brute', w > 3 ? 1.1 + w * .03 : 0]];
const roll = p => { let r = rnd(p.reduce((a, b) => a + b[1], 0)); for (const [k, v] of p) if ((r -= v) < 0) return k; return 'imp'; };
export const theme = w => THEMES[Math.floor((w - 1) / 5) % THEMES.length];
export function build(scene, w, seed, empty = false) {
  const boss = w % 5 === 0, r = rng(seed + 5), world = new World(scene, seed, { boss, count: boss ? 3 : 4 + Math.min(2, Math.floor(w / 6)) }, theme(w)), L = { world, bells: [], chests: [], boss, gate: null }; G.world = world;
  const end = world.chain[world.chain.length - 1], ep = world.pos(end), g = new THREE.Group(); g.add(new THREE.Mesh(gateGeo, vc)); portalMat.uniforms.c.value.set(world.theme.fire); const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 3.3), portalMat); pl.position.y = 1.85; pl.visible = false; g.add(pl);
  const gz = ep.z - (boss ? 14 : 5.5), gx = ep.x; g.position.set(gx, 0, gz); g.rotation.y = .25; world.group.add(g); for (const s of [-1, 1]) world.solid(gx + s * 1.7, gz - s * .42, .6); L.gate = { x: gx, z: gz + 1, pl, open: false, room: end };
  if (empty) return L;
  world.rooms.forEach((R, ri) => {
    const p = world.pos(R); if (R.type === 'start') return;
    if (R.type === 'side') { const o = new THREE.Group(), lid = new THREE.Mesh(lidGeo, vc); lid.position.set(0, .55, -.36); o.add(new THREE.Mesh(chestGeo, vc), lid); o.position.set(p.x, 0, p.z); o.rotation.y = .6; world.group.add(o); world.solid(p.x, p.z, .6); L.chests.push({ x: p.x, z: p.z, lid, t: -1 }); }
    if (R.type === 'mob' && R.shape !== 3 && r() < .4) { const x = p.x - (R.hw - 2) * 1.5, z = p.z - (R.hh - 2) * 1.5; if (Math.abs(x - p.x) > 4.3 && Math.abs(z - p.z) > 4.3 && world.free(x, z, 1.4)) L.bells.push(hangBell(world, x, z, .8 + r() * .5)); }
    if (R.type === 'boss') { spawn(w % 10 === 5 ? 'hromgar' : 'zarna', p.x, p.z, w, false, true, ri); return; }
    const n = R.type === 'side' ? 3 + Math.min(4, w * .2) : Math.min(13, 5 + w * .4 + rnd(2)), elites = R.type === 'exit' ? 1 + (w > 7) : w > 1 && Math.random() < .25 + w * .01 ? 1 : 0;
    for (let i = 0; i < n; i++) { const [x, z] = world.room(R); spawn(i < elites ? pick(w > 3 ? ['brute', 'imp', 'caster'] : ['imp']) : roll(pool(w)), x, z, w, i < elites, true, ri); }
  });
  return L;
}
export function updateLevel(L, dt) {
  portalMat.uniforms.t.value += dt; const H = G.hero, gi = L.world.rooms.indexOf(L.gate.room);
  if (!L.gate.open && G.run.state === 'play' && !G.enemies.some(e => e.room === gi || L.boss && !e.asleep)) { L.gate.open = L.gate.pl.visible = true; if (L.boss || L.seenGate) { G.ui.say(L.boss ? 'Boss pokonany. Zbierz łupy i wejdź w bramę' : 'Brama otwarta', L.boss); G.snd.bell(.7); } }
  L.near = Math.hypot(H.x - L.gate.x, H.z - L.gate.z) < 3.2; if (Math.hypot(H.x - L.gate.x, H.z - L.gate.z) < 16) L.seenGate = true;
  for (const c of L.chests) { if (c.t < 0 && Math.hypot(H.x - c.x, H.z - c.z) < 1.9) { c.t = 0; chestDrops(c.x, c.z, G.run.wave); G.snd.loot(2); } if (c.t >= 0 && c.t < 1) { c.t += dt * 2.5; c.lid.rotation.x = -Math.min(1, c.t) * 1.9; } }
  for (const b of L.bells) { b.vx += (-b.ax * 26 - b.vx * .9) * dt; b.vz += (-b.az * 26 - b.vz * .9) * dt; b.ax += b.vx * dt * .35; b.az += b.vz * dt * .35; b.sw.rotation.set(-(b.ax + b.az) * .707, 0, (b.ax - b.az) * .707); }
}
