// Efekt za caly zestaw: krag na ziemi, krazace bryly i czasteczki. Tylko wyglad, premie licza sie w items.js
import * as THREE from 'three';
import { SETS, setCount } from './items.js';
import { G, S } from './state.js';
import { glow, rnd, pick, TAU } from './util.js';
const SHAPE = {
  oct: new THREE.OctahedronGeometry(.13).scale(.8, 1.5, .8), flame: new THREE.ConeGeometry(.12, .42, 5), needle: new THREE.ConeGeometry(.045, .55, 4), ball: new THREE.IcosahedronGeometry(.13, 0), box: new THREE.BoxGeometry(.26, .16, .16),
  coin: new THREE.CylinderGeometry(.13, .13, .035, 8).rotateX(Math.PI / 2), blade: new THREE.ConeGeometry(.1, .75, 4).scale(1, 1, .3), shield: new THREE.CylinderGeometry(.24, .16, .05, 6).rotateX(Math.PI / 2), axe: new THREE.CylinderGeometry(.26, .26, .05, 5, 1, false, .4, 2).rotateX(Math.PI / 2),
};
const rune = (c, n) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: new THREE.Color(c) }, n: { value: n } }, vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec2 p;uniform float t,n;uniform vec3 c;void main(){float d=length(p),a=atan(p.y,p.x);float o=step(abs(d-.93),.03)+step(abs(d-.62),.02);float s=step(abs(d-(.62+.31*abs(sin((a+t*.6)*n*.5)))),.03);float k=step(abs(d-.4),.05)*step(.3,sin((a-t)*n*2.));gl_FragColor=vec4(c*(o+s+k)*(.5+.18*sin(t*3.)),1.);}' });
const plane = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mats = {}, hot = c => mats[c] = mats[c] || glow(c, 1.25);
export const root = new THREE.Group(); let on = [], sig = '', t = 0;
export const full = eq => Object.keys(SETS).filter(k => setCount(eq, k) === SETS[k].p.length);
export function wearAura(party) { // party = swietuj, gdy gracz wlasnie skompletowal zestaw
  if (!root.parent) G.scene.add(root); const l = full(S.eq), key = l.join(); if (key === sig) return; const fresh = l.filter(k => !on.some(q => q.k === k)); sig = key;
  for (const q of on) { root.remove(q.g); q.floor.material.dispose(); }
  on = l.map((k, i) => { const f = SETS[k].fx, g = new THREE.Group(), floor = new THREE.Mesh(plane, rune(f.c[0], f.rune)); floor.position.y = .05 + i * .01; floor.scale.setScalar(1.35 + i * .5); g.add(floor); const bits = Array.from({ length: f.n }, (_, j) => { const m = new THREE.Mesh(SHAPE[f.s], hot(f.c[j % f.c.length])); g.add(m); return m; }); root.add(g); return { k, f, g, floor, bits, i, z: 0 }; });
  if (party && fresh.length) { const f = SETS[fresh[0]], h = G.hero; G.ui.say(`Cały zestaw: ${f.n}`, true); G.snd.level(); for (let i = 0; i < 3; i++) G.later(i * .15, () => G.fx.ring(h.x, h.z, 3 + i * 1.6, .7, f.fx.c[i % f.fx.c.length])); for (let i = 0; i < 90; i++) { const a = rnd(TAU), c = new THREE.Color(pick(f.fx.c)); G.fx.emit(h.x + Math.cos(a), rnd(1.5), h.z + Math.sin(a), Math.cos(a) * 2, rnd(2, 7), Math.sin(a) * 2, c.r * 2, c.g * 2, c.b * 2, rnd(.6, 1.3), rnd(.12, .32)); } }
}
const col = new THREE.Color();
export function tickAura(dt, still) {
  const h = G.hero; root.visible = G.vit.life > 0; root.position.set(h.x, 0, h.z); t += dt;
  for (const q of on) {
    const f = q.f, R = f.r + q.i * .3; q.floor.material.uniforms.t.value = t;
    q.bits.forEach((m, j) => { const a = t * f.sp * (q.i % 2 ? -1 : 1) + j / f.n * TAU; m.position.set(Math.cos(a) * R, f.h + Math.sin(t * 2.2 + j * 1.7) * .18, Math.sin(a) * R); m.rotation.y = f.s === 'shield' || f.s === 'axe' ? Math.PI / 2 - a : a * 2; m.rotation.z = f.s === 'needle' ? -1.2 : f.s === 'axe' ? t * 5 : 0; });
    if (still || G.vit.life <= 0) continue;
    if (Math.random() < dt * 26) { const a = rnd(TAU), r = rnd(.5, 1.3), x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r; col.set(pick(f.c)); const c = [col.r * 1.6, col.g * 1.6, col.b * 1.6];
      if (f.p === 'rise') G.fx.emit(x, .1, z, 0, rnd(1, 2.6), 0, ...c, rnd(.5, 1), rnd(.12, .3), .6); if (f.p === 'fall') G.fx.emit(x, 2.7, z, rnd(-.4, .4), -.6, rnd(-.4, .4), ...c, rnd(.8, 1.3), rnd(.08, .2), -1.4); if (f.p === 'swirl') G.fx.emit(x, rnd(.1, 1.8), z, -Math.sin(a) * 3, .8, Math.cos(a) * 3, ...c, rnd(.5, .9), rnd(.1, .24)); if (f.p === 'spark') G.fx.emit(x, rnd(.4, 2), z, rnd(-3, 3), rnd(-1, 3), rnd(-3, 3), ...c, .25, .16); }
    if ((q.z -= dt) < 0) { q.z = f.p === 'spark' ? .45 : 1.6; const a = q.bits[0].position, b = q.bits[1 + Math.floor(rnd(f.n - 1))].position; if (f.p === 'spark') G.fx.bolt({ x: h.x + a.x, y: a.y, z: h.z + a.z }, { x: h.x + b.x, y: b.y, z: h.z + b.z }, f.c[0], .07, .16, .3); if (f.p === 'pulse') G.fx.ring(h.x, h.z, 2.2, .8, f.c[0]); }
  }
}
