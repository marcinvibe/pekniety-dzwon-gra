import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { SKILLS } from './data.js';
import { SUP, KEYS, info } from './graph.js';
import { lam } from './util.js';
// Wezly jako bryly 3D: znak wycisniety z konturu na podstawce, ktorej ksztalt mowi o rodzaju wezla
const FL = SKILLS.fire.icon, BOLT = SKILLS.chain.icon, SNOW = 'M10 1h4v6l5-3 2 3-5 3 5 4-2 3-5-3v8h-4v-8l-5 3-2-3 5-4-5-3 2-3 5 3z', CLOCK = 'M12 2a10 10 0 1 0 .1 0zM11 6h3v6l4 3-2 2-5-4z', GLASS = 'M4 2h16v3l-6 7 6 7v3H4v-3l6-7-6-7z', EYE = 'M12 1a11 11 0 1 0 .1 0zM12 5a7 7 0 1 1-.1 0zM12 9a3 3 0 1 0 .1 0z', TURN = 'M3 9l7-7v4h4a7 7 0 0 1 0 15H5v-4h9a3 3 0 0 0 0-7h-4v5z', HAND = 'M5 2l15 11-7 1 4 7-3 2-4-8-5 5z', FORK = 'M10 22v-9L4 7H2V2h6v3l4 4 4-4V2h6v5h-2l-6 6v9z', HEART = 'M12 22L2 11c-2-6 6-11 10-5 4-6 12-1 10 5z', SKULL = 'M12 1a9 9 0 0 1 9 9c0 4-2 5-4 6v6H7v-6c-2-1-4-2-4-6a9 9 0 0 1 9-9zM8 9a2 2 0 1 0 .1 0zM16 9a2 2 0 1 0 .1 0z';
const ART = {
  multi: 'M3 3l7 2-5 5zM12 8l9 3-6 6zM4 14l7 2-5 5z', ring: 'M12 1l2 5h-4zM23 12l-5 2v-4zM12 23l-2-5h4zM1 12l5-2v4zM12 9l3 3-3 3-3-3z', back: 'M1 8l6-5v3h6v4H7v3zM23 16l-6 5v-3h-6v-4h6v-3z', pierce: 'M1 11h7V4h3v7h5V7l7 5-7 5v-4h-5v7H8v-7H1z', jump: 'M1 19l5-12 4 7 5-11 2 5 5-1-4 9-5-3-4 9-4-6-1 4z', fork: FORK, split: 'M12 8l4 4-4 4-4-4zM12 1l2 4h-4zM12 23l-2-4h4zM1 12l4-2v4zM23 12l-4 2v-4zM4 4l4 2-2 2zM20 4l-2 4-2-2zM4 20l2-4 2 2zM20 20l-4-2 2-2z', ret: TURN, homing: EYE, fast: 'M2 4l9 8-9 8zM12 4l10 8-10 8z', slow: 'M12 2l7 11a7 7 0 1 1-14 0z', wave: 'M4 3c8 3 8 15 0 18 4-6 4-12 0-18zM12 3c10 3 10 15 0 18 5-6 5-12 0-18z',
  echo: 'M3 3h11v11H3zM16 8h5v13H8v-5h8z', echo3: 'M12 2l2 3c4 1 4 6 5 11l2 2H3l2-2c1-5 1-10 5-11zM9 19h6l-3 3z', delay: 'M10 9a7 7 0 1 0 .1 0zM15 8l3-6 4 2-3 6z', cursor: HAND, long: GLASS, quick: CLOCK, area: 'M1 1h8L6 4l4 4-2 2-4-4-3 3zM23 1v8l-3-3-4 4-2-2 4-4-3-3zM1 23v-8l3 3 4-4 2 2-4 4 3 3zM23 23h-8l3-3-4-4 2-2 4 4 3-3z', focus: 'M12 10L7 2h10zM12 14l5 8H7zM10 12l-8 5V7zM14 12l8-5v10z', reach: 'M1 10h14V5l8 7-8 7v-5H1z', ground: 'M2 17h20l-3 5H5zM12 1c1 4 5 6 5 10a5 5 0 0 1-10 0c0-3 3-4 5-10z', blast: 'M12 1l3 7 7-3-3 7 4 5-7-1-4 7-3-7-8 2 4-6-4-6 7 1z', pull: 'M3 2h6v11a3 3 0 0 0 6 0V2h6v11a9 9 0 0 1-18 0z',
  burn: FL, bleed: 'M3 2l5 2-3 17-2-5zM10 2l5 2-3 18-2-5zM17 2l5 2-3 17-2-5z', freeze: SNOW, chill: 'M1 5h14l4 3-4 3H1zM5 13h14l4 3-4 3H5z', stun: 'M4 3h14l3 4-3 4h-4v12H9V11H4z', knock: 'M6 2h7v11l9 4v5H6z', corpse: SKULL, power: 'M12 1l10 10h-6v11H8V11H2z', raw: 'M20 2l2 2L10 16l-3-3zM6 14l4 4-4 4-4-4z', crit: 'M21 2l1 1L9 18l-7 4 4-7z', critd: 'M10 1v22L2 12zM14 1l8 11-8 11z', exec: 'M10 1h4v22h-4zM15 3c5 0 7 4 7 8-3-2-5-2-7-1zM9 3v7c-2-1-4-1-7 1 0-4 2-8 7-8z', first: 'M7 5l5-4h4v17h4v5H6v-5h5V8L7 10z', big: 'M2 5l5 5 5-8 5 8 5-5-2 15H4z', shatter: 'M3 3h8l-2 7 4 2-3 9H3zM14 3h7v18h-8l3-10-4-2z', wild: 'M3 3h18v18H3zM7 5a2 2 0 1 0 .1 0zM17 15a2 2 0 1 0 .1 0zM12 10a2 2 0 1 0 .1 0z', greedy: 'M3 3h18v5H3zM3 10h18v5H3zM3 17h18v5H3z',
  leech: HEART, refund: 'M21 9l-7-7v4h-4a7 7 0 0 0 0 15h9v-4h-9a3 3 0 0 1 0-7h4v5z', shield: SKILLS.shields.icon, thrift: 'M12 1a11 11 0 1 0 .1 0zM8 8h8v8H8z', toFire: FL, toCold: SNOW, toStorm: BOLT, toPhys: SKILLS.slash.icon,
};
const LOG = { chance: 'M11 2v20a10 10 0 0 1 0-20zM14 2a10 10 0 0 1 0 20z', third: 'M3 14h4v8H3zM10 9h4v13h-4zM17 2h4v20h-4z', wait: GLASS, twice: 'M2 4l9 8-9 8zM12 4l10 8-10 8z', random: FORK, once: 'M5 11h14v11H5zM7 10V7a5 5 0 0 1 10 0v3h-3V7a2 2 0 0 0-4 0v3z', amp: 'M9 2h6v7h7v6h-7v7H9v-7H2V9h7z', near: EYE, home: 'M12 2l11 10h-4v10H5V12H1z', turn: TURN, spot: HAND };
const SRCA = { dash: 'M2 5h8v2H2zM1 11h7v2H1zM2 17h8v2H2zM11 3l11 9-11 9 3-9z', hurt: BOLT, tick: CLOCK, kill: SKULL, low: HEART, flask: 'M9 2h6v2l-1 1v4l5 9a3 3 0 0 1-3 4H8a3 3 0 0 1-3-4l5-9V5L9 4z' };
const ELC = { ogień: 0xff8a34, zimno: 0x7fdcff, burza: 0xb79cff, fizyczne: 0xe6dcc6 }, GRP = { Pociski: 0xffd36a, Powtórzenia: 0x7fe0b0, Obszar: 0xff9a5c, Rany: 0xff6a6a, Moc: 0xf2e6c8, Przetrwanie: 0x8ff07a, Żywioł: 0xc6a4ff };
const geos = {}, bodies = {}, thumbs = {}, SW = 176, SH = 144; let R, scene, cam, pivot;
function emblem(d) {
  if (geos[d]) return geos[d]; const l = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="${d}"/></svg>`).paths.flatMap(p => SVGLoader.createShapes(p));
  const g = new THREE.ExtrudeGeometry(l, { depth: 4, curveSegments: 4, bevelEnabled: true, bevelThickness: 1, bevelSize: .5, bevelSegments: 1 }); g.scale(1 / 13, 1 / 13, 1 / 13); g.rotateX(Math.PI); g.center(); return geos[d] = g;
}
function letter(t) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 64; x.fillStyle = '#e9ddbf'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#2a1a10'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${t.length > 1 ? 34 : 60}px "Jersey 10",monospace`; x.fillText(t, 32, 34); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.magFilter = THREE.NearestFilter; return m; }
function build(type, el) {
  const f = info(type), g = new THREE.Group(), add = (geo, c, z = 0, o) => { const m = new THREE.Mesh(geo, lam({ color: c, ...o })); m.position.z = z; g.add(m); return m; }, disc = (n, r, h, a = 0) => new THREE.CylinderGeometry(r * .9, r, h, n).rotateX(Math.PI / 2).rotateZ(a);
  if (f.k === 'key') { const b = new THREE.CylinderGeometry(.98, 1.3, .95, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2); add(b, 0x8a7238); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 1.22), new THREE.MeshBasicMaterial({ map: letter(f.id === 'ppm' ? 'PPM' : KEYS[f.id]) })); m.position.z = .5; g.add(m); g.userData.flat = true; }
  if (f.k === 'skill') { const c = ELC[el] || ELC[SKILLS[f.id].el]; add(disc(12, 1.22, .3), 0x5a3a22, -.32); add(new THREE.TorusGeometry(1.14, .12, 4, 12), 0xd09a50, -.16); add(emblem(SKILLS[f.id].icon), c, .22, { emissive: c, emissiveIntensity: .22 }).scale.setScalar(.88); }
  if (f.k === 'sup') { const c = GRP[SUP[f.id][1]]; add(disc(6, 1.12, .34, Math.PI / 6), 0x2c5688, -.3); add(emblem(ART[f.id]), c, .2, { emissive: c, emissiveIntensity: .18 }).scale.setScalar(.72); }
  if (f.k === 'logic') { add(disc(10, .96, .34), 0x6a5590, -.28); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, t = add(new THREE.BoxGeometry(.34, .3, .3), 0x6a5590, -.28); t.position.x = Math.cos(a) * 1.02; t.position.y = Math.sin(a) * 1.02; t.rotation.z = a; } add(emblem(LOG[f.id]), 0xe4d4ff, .16).scale.setScalar(.62); }
  if (f.k === 'src') { add(disc(4, 1.25, .34), 0x36795a, -.3); add(emblem(SRCA[f.id]), 0xc8ffd8, .16).scale.setScalar(.6); }
  return g;
}
function shot(type, el, t, big) {
  if (!R) { R = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); R.setSize(SW, SH, false); scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(24, SW / SH, .1, 20); cam.position.set(0, .5, 7.4); cam.lookAt(0, 0, 0); const a = new THREE.DirectionalLight(0xfff0dc, 3), b = new THREE.DirectionalLight(0x80b0ff, 1.4); a.position.set(-2, 3, 4); b.position.set(3, -1, 1); scene.add(a, b, new THREE.AmbientLight(0xffffff, 1), pivot = new THREE.Group()); }
  const k = type + el, m = bodies[k] = bodies[k] || build(type, el); pivot.clear(); pivot.add(m); m.rotation.set(-.12, Math.sin(t) * (m.userData.flat ? .38 : .62) - .12, 0); m.scale.setScalar(big ? 1.1 : 1); R.render(scene, cam); return R.domElement;
}
// Miniatura do listy, liczona raz
export function thumb(type) { return thumbs[type] = thumbs[type] || shot(type, '', -.5).toDataURL(); }
// Ozywia widoczne wezly: kazdy rodzaj liczymy raz i kopiujemy do wszystkich jego plotnek
export function paint(list, t) {
  const by = new Map(); for (const c of list) { const k = c.dataset.t + '|' + c.dataset.el + '|' + (c.dataset.on || ''); by.has(k) ? by.get(k).push(c) : by.set(k, [c]); }
  for (const [k, l] of by) { const [type, el, on] = k.split('|'), im = shot(type, el, on ? t * 2.4 : -.45, on); for (const c of l) { const x = c.getContext('2d'); x.clearRect(0, 0, SW, SH); x.drawImage(im, 0, 0); } }
}
export const SIZE = [SW, SH];
