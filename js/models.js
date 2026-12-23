import * as THREE from 'three';
import { parts, sph, cone, tor, lathe, cap } from './hero.js';
import { RAR } from './items.js';
import { lam, glow } from './util.js';
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), oct = r => new THREE.OctahedronGeometry(r), rock = r => new THREE.DodecahedronGeometry(r, 0), fan = (r, h, a, l) => new THREE.CylinderGeometry(r, r, h, 5, 1, false, a, l).rotateX(Math.PI / 2);
const blade = (w, h, t) => { const g = new THREE.CylinderGeometry(w * .55, w, h, 4); g.scale(1, 1, t); return g; }, tip = (w, h, t) => { const g = new THREE.ConeGeometry(w * .55, h, 4); g.scale(1, 1, t); return g; };
const TIER = [{ m: 0x8b857a, g: 0x6f5a40, l: 0x6a4c34, w: 0x5c4028 }, { m: 0xb87c44, g: 0x7d8a8c, l: 0x4c5f56, w: 0x4a3424 }, { m: 0xb9c6cc, g: 0xd0a04a, l: 0x1f6a63, w: 0x3a2a28 }, { m: 0x59687a, g: 0xe8bc58, l: 0x6a3050, w: 0x2c2028 }];
const GEM = [0xc8b890, 0x74b8ff, 0xffdc50, 0xff7a2c, 0x5cf088], PI = Math.PI;
// Kazdy model zwraca [bryly, bryly swiecace]; bron ma uchwyt w punkcie 0 i celuje w gore
const MAKE = {
  wand: (c, t) => [[[cone(.022, .038, .78), c.w, 0, .28, 0], [tor(.045, .014), c.m, 0, .12, 0, PI / 2], [tor(.04, .014), c.m, 0, .5, 0, PI / 2], ...[0, 1, 2].slice(0, t + 1).map(i => [cone(.006, .02, .24), c.g, Math.cos(i * 2.1) * .07, .72, Math.sin(i * 2.1) * .07, Math.sin(i * 2.1) * .35, 0, -Math.cos(i * 2.1) * .35])], [[oct(.07 + t * .012), 0xffffff, 0, .76, 0, 0, 0, 0, 1, 1.5, 1]]],
  staff: (c, t) => [[[cone(.03, .04, 1.9), c.w, 0, .35, 0], [tor(.05, .018), c.m, 0, 1.1, 0, PI / 2], [tor(.05, .018), c.m, 0, -.45, 0, PI / 2], [tor(.17, .028, 4.6), c.m, 0, 1.46, 0, 0, 0, -.75], ...(t > 1 ? [[cone(.01, .035, .26), c.g, -.2, 1.6, 0, 0, 0, .6], [cone(.01, .035, .26), c.g, .2, 1.6, 0, 0, 0, -.6]] : [])], [[t % 2 ? rock(.09) : oct(.11), 0xffffff, 0, 1.46, 0]]],
  orb: (c, t) => [[[cone(.05, .1, .12), c.m, 0, 0, 0], ...[0, 1, 2, 3].slice(0, 3 + (t > 1)).map((i, _, a) => { const q = i / a.length * PI * 2; return [cone(.012, .03, .3), c.g, Math.cos(q) * .16, .17, Math.sin(q) * .16, -Math.sin(q) * .25, 0, Math.cos(q) * .25]; }), ...(t ? [[tor(.2, .016), c.m, 0, .2, 0, PI / 2 + .3]] : [])], [[sph(.145, 7, 5), 0xffffff, 0, .2, 0]]],
  tome: (c, t) => [[[box(.4, .52, .035), c.l, 0, .26, .07], [box(.4, .52, .035), c.l, 0, .26, -.07], [box(.035, .52, .17), c.l, -.2, .26, 0], [box(.35, .47, .11), 0xd8caa0, .01, .26, 0], ...[[.17, .49], [.17, .03], [-.17, .49], [-.17, .03]].map(([x, y]) => [box(.08, .08, .19), c.m, x, y, 0]), ...(t ? [[box(.42, .05, .2), c.g, 0, .26, 0]] : [])], [[oct(.065), 0xffffff, 0, .27, .1, 0, 0, 0, 1, 1.4, .6]]],
  sword: (c, t) => [[[blade(.085 + t * .012, .85, .22), t > 0 ? c.m : 0xa8a8a0, 0, .6, 0], [tip(.085 + t * .012, .2, .22), t > 0 ? c.m : 0xa8a8a0, 0, 1.12, 0], [box(.34 + t * .04, .06, .08), c.g, 0, .15, 0], ...(t > 1 ? [[box(.06, .14, .08), c.g, .19, .2, 0], [box(.06, .14, .08), c.g, -.19, .2, 0]] : []), [cone(.028, .032, .26), c.w, 0, 0, 0], [sph(.05, 5, 4), c.g, 0, -.15, 0]], t > 1 ? [[blade(.02, .7, .9), 0xffffff, 0, .58, .012]] : []],
  axe: (c, t) => [[[cone(.03, .036, 1.15), c.w, 0, .4, 0], [box(.14, .2, .1), c.g, 0, .82, 0], [fan(.36 + t * .03, .05, -.75 + PI / 2, 1.5), t ? c.m : 0x9a9a94, .02, .82, 0], ...(t > 1 ? [[fan(.36, .05, -.75 - PI / 2, 1.5), c.m, -.02, .82, 0]] : [[box(.14, .09, .08), c.g, -.12, .82, 0]]), [cone(.005, .05, t > 1 ? .2 : .01), c.g, 0, 1.06, 0], [tor(.04, .015), c.m, 0, -.12, 0, PI / 2]], t > 2 ? [[oct(.06), 0xffffff, 0, .82, .06]] : []],
  hammer: (c, t) => [[[cone(.033, .04, 1.2), c.w, 0, .38, 0], [box(.52 + t * .04, .27, .27), t ? c.m : 0x77756e, 0, .96, 0], [box(.07, .32, .32), c.g, .19, .96, 0], [box(.07, .32, .32), c.g, -.19, .96, 0], ...(t > 1 ? [[cone(.01, .09, .2), c.g, 0, 1.18, 0]] : []), [tor(.045, .018), c.g, 0, -.15, 0, PI / 2]], t > 1 ? [[box(.12, .12, .3), 0xffffff, 0, .96, 0]] : []],
  shield: (c, t) => [[[new THREE.CylinderGeometry(.42, .42, .05, [10, 6, 8, 5][t]).rotateX(PI / 2), t ? c.m : 0x7a5a38, 0, 0, 0, 0, 0, 0, 1, 1.25, 1], [tor(.4, .035), c.g, 0, 0, .03, 0, 0, 0, 1, 1.25, 1], [box(.09, .95, .03), c.g, 0, 0, .04], ...(t ? [[box(.72, .09, .03), c.g, 0, .05, .04]] : []), [sph(.12, 6, 4), c.g, 0, .05, .05, 0, 0, 0, 1, 1, .7]], t > 1 ? [[oct(.07), 0xffffff, 0, .05, .14]] : []],
  helm: (c, t, w) => w ? [[[sph(.3, 7, 5), t ? c.m : 0x5c4028, 0, .1, 0, 0, 0, 0, 1, 1.1, 1.05], [tor(.3, .035), c.g, 0, .04, 0, PI / 2], [box(.07, .3, .05), c.g, 0, -.02, .31], ...(t > 1 ? [[cone(.31, .29, .34), c.m, 0, -.12, 0]] : [[box(.05, .24, .2), c.g, .27, -.1, .04], [box(.05, .24, .2), c.g, -.27, -.1, .04]]), ...(t > 1 ? [[box(.05, .14, .5), 0x9c2f28, 0, .45, -.04]] : [])], t > 1 ? [[box(.34, .045, .03), 0xffffff, 0, .03, .31]] : []] : [[[tor(.27, .04), c.m, 0, 0, 0, PI / 2], ...(t ? [-1, 0, 1].map(i => [cone(.008, .045, .24 + (i ? 0 : .1)), c.g, i * .15, .13 + (i ? 0 : .04), .24 - Math.abs(i) * .04]) : [[sph(.27, 7, 5), c.l, 0, .03, 0, 0, 0, 0, 1, 1, 1]])], [[oct(.06), 0xffffff, 0, .02, .3]]],
  robe: (c, t, w) => w ? [[[lathe([[.2, -.35], [.27, -.1], [.31, .18], [.2, .36], [.12, .38]]), t === 1 ? 0x7d8486 : t ? c.m : c.w, 0, 0, 0, 0, 0, 0, 1, 1, .72], [sph(.15, 6, 4), c.g, .32, .24, 0, 0, 0, -.4, 1.1, .8, 1], [sph(.15, 6, 4), c.g, -.32, .24, 0, 0, 0, .4, 1.1, .8, 1], [box(.05, .5, .04), c.g, 0, 0, .21], [tor(.22, .03), c.g, 0, -.3, 0, PI / 2, 0, 0, 1, .75, 1]], t > 1 ? [[oct(.06), 0xffffff, 0, .12, .24]] : []] : [[[lathe([[.42, -.5], [.3, -.2], [.17, .05], [.22, .3], [.12, .42]]), c.l, 0, 0, 0, 0, 0, 0, 1, 1, .7], [cone(.07, .13, .5), c.l, .3, .1, 0, 0, 0, .6], [cone(.07, .13, .5), c.l, -.3, .1, 0, 0, 0, -.6], [tor(.18, .03), c.m, 0, .03, 0, PI / 2, 0, 0, 1, .75, 1], [tor(.41, .02), c.g, 0, -.48, 0, PI / 2, 0, 0, 1, .7, 1]], t ? [[oct(.045), 0xffffff, 0, .3, .17]] : []],
  gloves: (c, t) => [[[box(.24, .26, .12), c.l, 0, .05, 0], ...[-1.5, -.5, .5, 1.5].map(i => [cap(.03, .13), c.l, i * .062, .27, 0]), [cap(.034, .1), c.l, .17, .08, 0, 0, 0, -.7], [cone(.15, .19, .22), t ? c.m : c.w, 0, -.18, 0, 0, 0, PI], ...(t ? [[box(.24, .07, .05), c.g, 0, .14, .07]] : [])], t > 1 ? [[oct(.045), 0xffffff, 0, .03, .09]] : []],
  belt: (c, t) => [[[new THREE.CylinderGeometry(.36, .36, .13, 9, 1, true), c.l, 0, 0, 0, 0, 0, 0, 1, 1, .62], [new THREE.CylinderGeometry(.33, .33, .13, 9, 1, true).scale(-1, 1, 1), c.w, 0, 0, 0, 0, 0, 0, 1, 1, .62], [box(.2 + t * .03, .2 + t * .02, .06), c.m, 0, 0, .24], [box(.09, .09, .08), c.g, 0, 0, .25], ...(t ? [[box(.1, .16, .09), c.w, .26, -.06, .16], [box(.1, .16, .09), c.w, -.26, -.06, .16]] : [])], t > 1 ? [[oct(.05), 0xffffff, 0, 0, .3]] : []],
  boots: (c, t) => [[-.14, .14].flatMap(x => [[cone(.105, .08, .36), c.l, x, .1, -.04, 0, 0, PI], [box(.15, .13, .32), c.l, x, -.13, .05], [box(.17, .04, .35), c.w, x, -.21, .05], [cone(.12, .115, .06), c.g, x, .28, -.04], ...(t ? [[box(.16, .09, .1), c.m, x, -.12, .19]] : [])]), t > 1 ? [[oct(.04), 0xffffff, -.14, .1, .07], [oct(.04), 0xffffff, .14, .1, .07]] : []],
  amulet: (c, t) => [[[tor(.28, .018, 5), c.g, 0, .16, 0, 0, 0, -.93], [t > 1 ? fan(.17, .05, 0, PI * 2) : tor(.11, .035), c.m, 0, -.2, 0], ...(t ? [[cone(.03, .005, .12), c.g, 0, -.38, 0]] : [])], [[oct(.09), 0xffffff, 0, -.2, .03, 0, 0, 0, 1, 1.2, .7]]],
  ring: (c, t) => [[[tor(.2, .042 + t * .008), c.m, 0, 0, 0], [cone(.08, .05, .08), c.g, 0, .23, 0]], [[oct(.085 + t * .012), 0xffffff, 0, .31, 0]]],
};
const geos = {}, solid = lam({ vertexColors: true, side: THREE.DoubleSide }), glows = {};
export const hash = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const keyOf = (it, war) => `${it.kind}|${it.tier}|${war ? 1 : 0}|${it.rar > 2 ? it.set || it.name : ''}`;
export function palette(it) { // te same kolory ma ikona, model i czesc stroju na postaci
  let c = TIER[it.tier] || TIER[0]; if (it.rar > 2) { const h = hash(it.set || it.name) % 360 / 360, q = (a, s, l) => new THREE.Color().setHSL((h + a) % 1, s, l).getHex(); c = { m: q(0, .38, .5), g: it.rar === 4 ? 0x7fd890 : 0xf0b050, l: q(.08, .45, .28), w: 0x2c2028 }; }
  return { ...c, gem: it.rar ? GEM[it.rar] : 0xb8a888, rar: it.rar };
}
export function itemModel(it, war) {
  const k = keyOf(it, war); if (!geos[k]) {
    const c = palette(it);
    const [a, b] = MAKE[it.kind](c, it.tier, war); geos[k] = [parts(a), b.length ? parts(b) : null];
  }
  const col = it.rar > 2 ? GEM[it.rar] : it.rar ? GEM[it.rar] : 0xb8a888, g = new THREE.Group(); g.add(new THREE.Mesh(geos[k][0], solid)); if (geos[k][1]) g.add(new THREE.Mesh(geos[k][1], glows[col] = glows[col] || glow(col, 1.1)));
  return g;
}
// Ikona to zdjecie tego samego modelu, zrobione raz i zapamietane
let R, scene, cam; const icons = {};
export function icon(it, war) {
  const k = keyOf(it, war) + it.rar; if (icons[k]) return icons[k];
  if (!R) { R = new THREE.WebGLRenderer({ alpha: true, antialias: false }); R.setSize(48, 48); scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(24, 1, .1, 20); cam.position.z = 5.4; const s = new THREE.DirectionalLight(0xfff0dc, 3.2), b = new THREE.DirectionalLight(0x80b0ff, 1.6); s.position.set(-2, 3, 4); b.position.set(3, -1, 1); scene.add(s, b, new THREE.AmbientLight(0xffffff, 1)); }
  const g = itemModel(it, war), holder = new THREE.Group(), long = ['wand', 'staff', 'sword', 'axe', 'hammer'].includes(it.kind); holder.add(g); g.rotation.set(long ? 0 : .3, long ? .5 : it.kind === 'boots' ? .8 : -.45, 0); if (long) holder.rotation.z = -.75;
  scene.add(holder); holder.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(holder, true), z = b.getSize(new THREE.Vector3()), m = b.getCenter(new THREE.Vector3()), f = 2 / Math.max(z.x, z.y); holder.scale.setScalar(f); holder.position.copy(m).multiplyScalar(-f);
  R.render(scene, cam); scene.remove(holder); return icons[k] = R.domElement.toDataURL();
}
export const beamColor = r => RAR[r][1];
