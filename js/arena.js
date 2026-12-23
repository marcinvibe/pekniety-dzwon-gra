import * as THREE from 'three';
import { World, bellGeo } from './world.js';
import { lam } from './util.js';
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), bellMat = lam({ color: 0xc08848, side: THREE.DoubleSide }), iron = lam({ color: 0x4a5054 });
export function hangBell(world, x, z, p) {
  const g = new THREE.Group(), sw = new THREE.Group(), add = (geo, m, a, b, c, to = g) => { const q = new THREE.Mesh(geo, m); q.position.set(a, b, c); to.add(q); return q; };
  for (const s of [-1, 1]) { add(box(.2, 2.7, .2), iron, s * 1.05, 1.35, 0); add(box(.36, .2, .9), iron, s * 1.05, .1, 0); world.solid(x + s * .74, z - s * .74, .28); }
  add(box(2.5, .22, .26), iron, 0, 2.7, 0); sw.position.y = 2.6; g.add(sw); add(bellGeo(), bellMat, 0, -1.75, 0, sw).scale.setScalar(1.45); g.position.set(x, 0, z); g.rotation.y = Math.PI / 4; world.group.add(g); return { x, z, p, sw, ax: 0, az: 0, vx: 0, vz: 0 };
}
export function buildArena(scene) { const world = new World(scene, 7, { arena: true }); return { world, bells: [[-16, -11, 1], [2, -17, .8], [18, 0, 1.25]].map(b => hangBell(world, ...b)) }; }
