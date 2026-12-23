import * as THREE from 'three';
import { World, bellGeo } from './world.js';
import { parts } from './hero.js';
import { lam } from './util.js';
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), bellMat = lam({ color: 0xc08848, side: THREE.DoubleSide }), iron = lam({ color: 0x4a5054 });
export function hangBell(world, x, z, p) {
  const g = new THREE.Group(), sw = new THREE.Group(), add = (geo, m, a, b, c, to = g) => { const q = new THREE.Mesh(geo, m); q.position.set(a, b, c); to.add(q); return q; };
  for (const s of [-1, 1]) { add(box(.2, 2.7, .2), iron, s * 1.05, 1.35, 0); add(box(.36, .2, .9), iron, s * 1.05, .1, 0); world.solid(x + s * .74, z - s * .74, .28); }
  add(box(2.5, .22, .26), iron, 0, 2.7, 0); sw.position.y = 2.6; g.add(sw); add(bellGeo(), bellMat, 0, -1.75, 0, sw).scale.setScalar(1.45); g.position.set(x, 0, z); g.rotation.y = Math.PI / 4; world.group.add(g); return { x, z, p, sw, ax: 0, az: 0, vx: 0, vz: 0 };
}
// Skrzynia na przedmioty: okuta skrzynia z wiekiem w ksztalcie dzwonu
export function stash(world, x, z) {
  const o = new THREE.Group(), lid = new THREE.Group(), m = lam({ vertexColors: true }), W = 0x6a4a2c, B = 0xb87c44; lid.position.set(0, .62, -.4);
  o.add(new THREE.Mesh(parts([[box(1.4, .6, .8), W, 0, .32, 0], [box(1.5, .1, .9), B, 0, .05, 0], [box(1.46, .07, .86), B, 0, .59, 0], ...[-.5, .5].map(s => [box(.14, .6, .86), B, s, .32, 0]), [box(.3, .28, .06), 0xe8c060, 0, .4, .43]]), m), lid);
  lid.add(new THREE.Mesh(parts([[new THREE.CylinderGeometry(.4, .4, 1.36, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), W, 0, .03, .4], ...[-.5, .5].map(s => [new THREE.CylinderGeometry(.44, .44, .14, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), B, s, .03, .4]), [new THREE.CylinderGeometry(.07, .17, .22, 7), 0xe8c060, 0, .52, .4]]), m));
  o.position.set(x, 0, z); o.rotation.y = Math.PI / 4; world.group.add(o); for (const s of [-1, 0, 1]) world.solid(x + s * .4, z - s * .4, .48); return { x, z, lid, a: 0 };
}
export function buildArena(scene) { const world = new World(scene, 7, { arena: true }); return { world, stash: stash(world, 5.5, -5), bells: [[-16, -11, 1], [2, -17, .8], [18, 0, 1.25]].map(b => hangBell(world, ...b)) }; }
