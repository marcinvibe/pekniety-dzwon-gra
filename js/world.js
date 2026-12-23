import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, clamp, lerp, stoneTex, lam, affine, glow, TAU } from './util.js';
export const T = 2, N = 240;
const idx = (x, z) => z * N + x;
let mats;

// Krainy zmieniaja sie co piec plansz
export const THEMES = [
  { n: 'Ludwisarnia', floor: 0xd8cfc0, wall: 0xb9c4bc, glow: [1.5, .42, .1], cliff: [1.3, .36, .14], fog: 0x120f12, sun: 0xffe6cc, sky: 0x9fb6b8, ground: 0x7a3a20, fire: 0xff8a3c },
  { n: 'Zamarznięta Cysterna', floor: 0xa9c4dc, wall: 0x8fb0cc, glow: [.18, .75, 1.3], cliff: [.2, .65, 1.05], fog: 0x0a1420, sun: 0xd2ecff, sky: 0x8fb8e0, ground: 0x1c4a6a, fire: 0x62c8ff },
  { n: 'Ogrody Rdzy', floor: 0xc4c08c, wall: 0xb48c74, glow: [.62, 1.05, .16], cliff: [.5, .8, .16], fog: 0x12140c, sun: 0xf2f0c0, sky: 0xa8b088, ground: 0x4c5a1c, fire: 0xb8e04a },
];
export function initWorldMaterials() {
  const f = stoneTex({ seed: 11, dark: [58, 56, 56], light: [164, 156, 142] }), w = stoneTex({ seed: 42, size: 64, rows: 6, dark: [50, 58, 58], light: [138, 144, 134] });
  mats = {
    floor: affine(new THREE.MeshLambertMaterial({ map: f, vertexColors: true })), wall: affine(new THREE.MeshLambertMaterial({ map: w, vertexColors: true, flatShading: false })), cliff: affine(new THREE.MeshBasicMaterial({ map: w, vertexColors: true })),
    bronze: lam({ color: 0xb87c44 }), verd: lam({ color: 0x5b8a78 }), iron: lam({ color: 0x4a5054 }), coal: glow(0xffa040, 1.3),
    lava: new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, hc: { value: new THREE.Vector3(1.5, .42, .1) } },
      vertexShader: 'varying vec2 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `varying vec2 p;uniform float t;uniform vec3 hc;
      float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 q){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(q);q=mat2(1.6,1.2,-1.2,1.6)*q;a*=.5;}return s;}
      void main(){vec2 q=floor(mod(p,4096.)*5.)/5.*.085;vec2 w=vec2(fb(q+t*.05),fb(q+7.3-t*.04));float c=fb(q*1.3+w*2.2+vec2(t*.07,0.));
      float v=1.-smoothstep(0.,.13,abs(c-.5));float hot=smoothstep(.52,.75,w.x);
      vec3 col=mix(vec3(.022,.022,.026),hc*.35,smoothstep(.3,.7,c)*.5+hot*.35);
      col+=v*hc*(.35+hot*1.1);gl_FragColor=vec4(floor(col*.8*10.)/10.,1.);}` }),
  };
  return mats;
}

export function generate(seed, opt = {}) {
  const r = rng(seed), grid = new Uint8Array(N * N), rooms = [], cuts = [];
  const ri = (a, b) => a + Math.floor(r() * (b - a + 1));
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const main = dirs[ri(0, 3)], perp = dirs.filter(d => d[0] * main[0] + d[1] * main[1] === 0);
  const fits = R => Math.abs(R.cx - N / 2) + R.hw < N / 2 - 6 && Math.abs(R.cz - N / 2) + R.hh < N / 2 - 6 && rooms.every(q => Math.abs(q.cx - R.cx) > q.hw + R.hw + 3 || Math.abs(q.cz - R.cz) > q.hh + R.hh + 3);
  const carve = (x, z, w = 1) => { for (let a = -w; a <= w; a++) for (let b = -w; b <= w; b++) grid[idx(x + a, z + b)] = 1; };
  const line = (x0, z0, x1, z1) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0));
    for (let i = 0; i <= n; i++) carve(Math.round(lerp(x0, x1, n ? i / n : 0)), Math.round(lerp(z0, z1, n ? i / n : 0)));
  };
  const attach = (from, d, spec, broken) => {
    const R = { ...spec }, gap = broken ? 6 : ri(4, 6), off = broken ? 0 : ri(-2, 2);
    R.cx = from.cx + d[0] * (from.hw + R.hw + gap) + (d[0] ? 0 : off);
    R.cz = from.cz + d[1] * (from.hh + R.hh + gap) + (d[1] ? 0 : off);
    if (!fits(R)) return null;
    rooms.push(R);
    if (d[0]) { const m = from.cx + d[0] * (from.hw + 2); line(from.cx, from.cz, m, from.cz); line(m, from.cz, m, R.cz); line(m, R.cz, R.cx, R.cz); }
    else { const m = from.cz + d[1] * (from.hh + 2); line(from.cx, from.cz, from.cx, m); line(from.cx, m, R.cx, m); line(R.cx, m, R.cx, R.cz); }
    if (broken) cuts.push([from.cx + d[0] * (from.hw + 3), from.cz + d[1] * (from.hh + 3), d]);
    return R;
  };
  const spec = () => ({ hw: ri(4, 7), hh: ri(4, 7), shape: ri(0, 3), type: 'mob' });
  let cur = { cx: N / 2, cz: N / 2, hw: 4, hh: 4, shape: 1, type: 'start' };
  rooms.push(cur);
  const chain = [cur], count = opt.count || 5;
  for (let i = 0; i < count; i++) {
    let next = null;
    for (let k = 0; k < 30 && !next; k++) {
      const end = i === count - 1, d = k > 18 || r() < .55 ? main : perp[ri(0, 1)];
      next = attach(cur, d, end ? opt.boss ? { hw: 10, hh: 10, shape: 1, type: 'boss' } : { hw: 6, hh: 6, shape: 1, type: 'exit' } : spec(), false);
    }
    if (!next) return generate(seed + 7919, opt);
    cur = next; chain.push(cur);
  }
  for (let i = 1; i < count; i++) if (r() < .75) attach(chain[i], perp[ri(0, 1)], { hw: 4, hh: 4, shape: 1, type: 'side' }, r() < .6); // skarbiec, czasem za przerwanym mostem
  for (const R of rooms) for (let z = -R.hh; z <= R.hh; z++) for (let x = -R.hw; x <= R.hw; x++) {
    const nx = Math.abs(x) / (R.hw + .4), nz = Math.abs(z) / (R.hh + .4);
    if (R.shape === 1 && nx * nx + nz * nz > 1) continue;
    if (R.shape === 2 && Math.abs(x) + Math.abs(z) > R.hw + R.hh - 2) continue;
    grid[idx(R.cx + x, R.cz + z)] = 1;
  }
  for (const R of rooms) if (R.shape === 3 && R.hw >= 5 && R.hh >= 5) for (let z = -1; z <= 1; z++) for (let x = -1; x <= 1; x++) grid[idx(R.cx + x, R.cz + z)] = 0;
  for (const [x, z, d] of cuts) for (let a = 0; a < 2; a++) for (let b = -1; b <= 1; b++) grid[idx(x + d[0] * a + (d[0] ? 0 : b), z + d[1] * a + (d[1] ? 0 : b))] = 0;
  // Brama musi byc osiagalna bez zrywu
  const seen = new Uint8Array(N * N), q = [idx(N / 2, N / 2)], goal = idx(cur.cx, cur.cz); seen[q[0]] = 1;
  for (let i = 0; i < q.length; i++) for (const d of [1, -1, N, -N]) if (grid[q[i] + d] && !seen[q[i] + d]) { seen[q[i] + d] = 1; q.push(q[i] + d); }
  return seen[goal] ? { grid, rooms, chain, r, seed } : generate(seed + 7919, opt);
}

// Arena: jeden prostokatny taras
export function arena(seed) {
  const grid = new Uint8Array(N * N), R = { cx: N / 2, cz: N / 2, hw: 12, hh: 11, shape: 0, type: 'arena' };
  for (let z = -R.hh; z <= R.hh; z++) for (let x = -R.hw; x <= R.hw; x++) grid[idx(R.cx + x, R.cz + z)] = 1;
  return { grid, rooms: [R], chain: [R], r: rng(seed), seed };
}

class Build {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
  quad(a, b, c, d, n, uv, cols) {
    for (const i of [0, 1, 2, 0, 2, 3]) { this.p.push(...[a, b, c, d][i]); this.n.push(...n); this.u.push(...uv[i]); this.c.push(...cols[i]); }
  }
  box(x, y, z, sx, sy, sz, col = 1, s = .22) {
    const X0 = x - sx / 2, X1 = x + sx / 2, Z0 = z - sz / 2, Z1 = z + sz / 2, Y1 = y + sy;
    const lo = Array(3).fill(col * .55), hi = Array(3).fill(col), c = [lo, lo, hi, hi], t = [hi, hi, hi, hi];
    const uv = (a0, a1, b0, b1) => [[a0 * s, b0 * s], [a1 * s, b0 * s], [a1 * s, b1 * s], [a0 * s, b1 * s]];
    this.quad([X0, y, Z1], [X1, y, Z1], [X1, Y1, Z1], [X0, Y1, Z1], [0, 0, 1], uv(X0, X1, y, Y1), c);
    this.quad([X1, y, Z1], [X1, y, Z0], [X1, Y1, Z0], [X1, Y1, Z1], [1, 0, 0], uv(Z1, Z0, y, Y1), c);
    this.quad([X1, y, Z0], [X0, y, Z0], [X0, Y1, Z0], [X1, Y1, Z0], [0, 0, -1], uv(X1, X0, y, Y1), c);
    this.quad([X0, y, Z0], [X0, y, Z1], [X0, Y1, Z1], [X0, Y1, Z0], [-1, 0, 0], uv(Z0, Z1, y, Y1), c);
    this.quad([X0, Y1, Z1], [X1, Y1, Z1], [X1, Y1, Z0], [X0, Y1, Z0], [0, 1, 0], uv(X0, X1, Z1, Z0), t);
  }
  mesh(mat, cast, recv) {
    const g = new THREE.BufferGeometry();
    for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = recv; return m;
  }
}

const bellPts = [[0, 1], [.16, 1], [.3, .95], [.38, .82], [.42, .6], [.48, .35], [.6, .12], [.7, 0], [.64, 0], [.54, .14], [.4, .4], [.34, .7], [0, .86]].map(p => new THREE.Vector2(...p));
export const bellGeo = (seg = 9) => new THREE.LatheGeometry(bellPts.slice().reverse(), seg);
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g; };

export class World {
  constructor(scene, seed, opt, theme = THEMES[0]) {
    Object.assign(this, opt?.arena ? arena(seed) : generate(seed, opt)); this.theme = theme; this.tall = new Uint8Array(N * N);
    mats.floor.color.set(theme.floor); mats.wall.color.set(theme.wall); mats.lava.uniforms.hc.value.set(...theme.glow); mats.coal.color.set(theme.fire).multiplyScalar(1.3);
    this.scene = scene; this.group = new THREE.Group(); scene.add(this.group);
    this.solids = new Map(); this.torches = [];
    this.seen = new Uint8Array(N * N); this.flow = new Int16Array(N * N).fill(-1); this.queue = new Int32Array(N * N);
    this.build();
  }
  tile(x, z) { return this.grid[idx(Math.round(x / T) + N / 2, Math.round(z / T) + N / 2)]; }
  pos(R) { return { x: (R.cx - N / 2) * T, z: (R.cz - N / 2) * T }; }
  isTall(x, z) { return this.tall[idx(Math.round(x / T) + N / 2, Math.round(z / T) + N / 2)]; }
  room(R, r = Math.random) { const p = this.pos(R); for (let i = 0; i < 40; i++) { const x = p.x + (r() * 2 - 1) * (R.hw - 1) * T, z = p.z + (r() * 2 - 1) * (R.hh - 1) * T; if (this.free(x, z, .9)) return [x, z]; } return [p.x, p.z]; }
  free(x, z, r = .35) { return this.tile(x - r, z - r) && this.tile(x + r, z - r) && this.tile(x - r, z + r) && this.tile(x + r, z + r); }
  near(x, z) { const o = [], cx = Math.round(x / 4), cz = Math.round(z / 4); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = this.solids.get((cx + a) * 1000 + cz + b); if (l) o.push(...l); } return o; }
  key(x, z) { return Math.round(x / 4) * 1000 + Math.round(z / 4); }
  solid(x, z, r) { const k = this.key(x, z); if (!this.solids.has(k)) this.solids.set(k, []); this.solids.get(k).push({ x, z, r }); }
  move(o, dx, dz, r = .35) {
    if (this.free(o.x + dx, o.z, r)) o.x += dx;
    if (this.free(o.x, o.z + dz, r)) o.z += dz;
    const cx = Math.round(o.x / 4), cz = Math.round(o.z / 4);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const l = this.solids.get((cx + a) * 1000 + cz + b); if (!l) continue;
      for (const s of l) {
        const ex = o.x - s.x, ez = o.z - s.z, d = Math.hypot(ex, ez), m = s.r + r;
        if (d < m && d > .001) { const nx = s.x + ex / d * m, nz = s.z + ez / d * m; if (this.free(nx, nz, r)) { o.x = nx; o.z = nz; } }
      }
    }
  }
  // Pole przeplywu do gracza (BFS), z niego korzystaja wszystkie potwory
  updateFlow(px, pz) {
    const f = this.flow, q = this.queue; f.fill(-1);
    const s = idx(Math.round(px / T) + N / 2, Math.round(pz / T) + N / 2);
    if (!this.grid[s]) return;
    let a = 0, b = 0; q[b++] = s; f[s] = 0;
    while (a < b) { const i = q[a++]; if (f[i] > 22) break; for (const d of [1, -1, N, -N]) if (this.grid[i + d] && f[i + d] < 0) { f[i + d] = f[i] + 1; q[b++] = i + d; } }
  }
  dist(x, z) { return this.flow[idx(Math.round(x / T) + N / 2, Math.round(z / T) + N / 2)]; }
  steer(x, z) {
    const gx = Math.round(x / T) + N / 2, gz = Math.round(z / T) + N / 2;
    let best = this.flow[idx(gx, gz)], bx = 0, bz = 0; if (best < 0) return null;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if (!a && !b) continue;
      if (a && b && (!this.grid[idx(gx + a, gz)] || !this.grid[idx(gx, gz + b)])) continue;
      const v = this.flow[idx(gx + a, gz + b)]; if (v >= 0 && v < best) { best = v; bx = a; bz = b; }
    }
    const tx = (gx + bx - N / 2) * T - x, tz = (gz + bz - N / 2) * T - z, l = Math.hypot(tx, tz) || 1;
    return [tx / l, tz / l];
  }
  los(x0, z0, x1, z1) { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0)); for (let i = 1; i < n; i++) if (!this.tile(lerp(x0, x1, i / n), lerp(z0, z1, i / n))) return false; return true; }
  reveal(px, pz) {
    const gx = Math.round(px / T) + N / 2, gz = Math.round(pz / T) + N / 2;
    for (let a = -8; a <= 8; a++) for (let b = -8; b <= 8; b++) if (a * a + b * b < 66) this.seen[idx(gx + a, gz + b)] = 1;
  }
  build() {
    const { grid, r } = this, fl = new Build(), wl = new Build(), cl = new Build();
    const inst = { pillar: [], cap: [], brazier: [], coal: [], pipe: [], ring: [], bell: [], column: [] };
    const M = (x, y, z, s = 1, ry = 0, rx = 0, rz = 0, sy = s) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, sy, s));
    const at0 = (x, z) => grid[idx(x, z)];
    for (let gz = 2; gz < N - 2; gz++) for (let gx = 2; gx < N - 2; gx++) {
      if (!at0(gx, gz)) continue;
      const x = (gx - N / 2) * T, z = (gz - N / 2) * T, v = .85 + r() * .25;
      const ao = (a, b) => { const o = (at0(gx + a, gz) ? 0 : 1) * (a < 0 ? 1 : .45) + (at0(gx, gz + b) ? 0 : 1) * (b < 0 ? 1 : .45); return v * (1 - clamp(o * .5, 0, .72)); };
      const c = (a, b) => { const k = ao(a, b); return [k, k, k]; }, s = 1 / 8;
      fl.quad([x - 1, 0, z + 1], [x + 1, 0, z + 1], [x + 1, 0, z - 1], [x - 1, 0, z - 1], [0, 1, 0],
        [[(x - 1) * s, -(z + 1) * s], [(x + 1) * s, -(z + 1) * s], [(x + 1) * s, -(z - 1) * s], [(x - 1) * s, -(z - 1) * s]], [c(-1, 1), c(1, 1), c(1, -1), c(-1, -1)]);
      const top = [.3, .37, .37], bot = this.theme.cliff, D = -7, cc = [bot, bot, top, top];
      if (!at0(gx, gz + 1)) {
        cl.quad([x - 1, D, z + 1], [x + 1, D, z + 1], [x + 1, 0, z + 1], [x - 1, 0, z + 1], [0, 0, 1], [[x * .2, 0], [(x + 2) * .2, 0], [(x + 2) * .2, 1.4], [x * .2, 1.4]], cc);
        if (r() < .72) wl.box(x + (r() - .5) * .2, 0, z + .82, 1.5 + r() * .5, .25 + r() * .4, .36, .9);
      }
      if (!at0(gx + 1, gz)) {
        cl.quad([x + 1, D, z + 1], [x + 1, D, z - 1], [x + 1, 0, z - 1], [x + 1, 0, z + 1], [1, 0, 0], [[z * .2, 0], [(z + 2) * .2, 0], [(z + 2) * .2, 1.4], [z * .2, 1.4]], cc);
        if (r() < .72) wl.box(x + .82, 0, z + (r() - .5) * .2, .36, .25 + r() * .4, 1.5 + r() * .5, .9);
      }
      const wallAt = (wx, wz, alongX) => {
        const h = 3 + r() * .5, k = (alongX ? gx : gz) % 4;
        const broken = r() < .1, H = broken ? 1 + r() : h;
        wl.box(wx, -1, wz, alongX ? 2.02 : .8, H + 1, alongX ? .8 : 2.02, .95);
        wl.box(wx, 0, wz, alongX ? 2.02 : 1.08, .45, alongX ? 1.08 : 2.02, .8);
        if (!broken) wl.box(wx, h - .05, wz, alongX ? 2.02 : 1.05, .28, alongX ? 1.05 : 2.02, 1.1);
        const ox = alongX ? 0 : .62, oz = alongX ? .62 : 0;
        if (k === 0) { inst.pillar.push(M(wx + ox * .7, 0, wz + oz * .7)); inst.cap.push(M(wx + ox * .7, 3.7, wz + oz * .7)); }
        if (!broken) { inst.pipe.push(M(wx + ox * .95, 2.25, wz + oz * .95, 1, alongX ? Math.PI / 2 : 0)); if (k === 2) inst.ring.push(M(wx + ox * .95, 2.25, wz + oz * .95, 1, alongX ? Math.PI / 2 : 0)); }
        if (k === 2 && r() < .6) this.brazier(inst, M, wx + ox * 1.9, wz + oz * 1.9);
      };
      const gap = (a, b) => { for (let k = 2; k < 5; k++) if (at0(gx + a * k, gz + b * k)) return true; return false; }; // nad dziurami i przerwami nie stawiamy murow
      if (!at0(gx, gz - 1) && !gap(0, -1)) { this.tall[idx(gx, gz - 1)] = 1; wallAt(x, z - 1.4, true); }
      if (!at0(gx - 1, gz) && !gap(-1, 0)) { this.tall[idx(gx - 1, gz)] = 1; wallAt(x - 1.4, z, false); }
    }
    for (const R of this.rooms) {
      const p = this.pos(R), k = R.type === 'start' || R.type === 'side' ? 0 : 1 + Math.floor(r() * 3);
      if (R.type === 'arena') {
        for (const [x, z] of [[22, -8], [22, 6], [21, 19], [6, 20], [-8, 20], [-21, 19]]) this.brazier(inst, M, x, z);
        for (const [x, z, s, lie] of [[-14, 9, 1.8, 0], [13, -13, 2.1, 0], [13, 12, 1.4, 1], [-6, -8, 1.3, 1]]) { inst.bell.push(lie ? M(x, s * .55, z, s, 2.2, 1.75) : M(x, 0, z, s, x)); this.solid(x, z, s * .68); }
        continue;
      }
      if (R.type === 'boss') { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .39; this.brazier(inst, M, p.x + Math.cos(a) * 15.5, p.z + Math.sin(a) * 15.5); } continue; }
      for (let i = 0; i < k; i++) {
        const x = p.x + (r() < .5 ? -1 : 1) * (R.hw - 2.2) * T * (.6 + r() * .4), z = p.z + (r() < .5 ? -1 : 1) * (R.hh - 2.2) * T * (.6 + r() * .4);
        if (Math.abs(x - p.x) < 4.5 || Math.abs(z - p.z) < 4.5 || !this.free(x, z, 1)) continue;
        const s = 1.1 + r() * 1.1; inst.bell.push(r() < .5 ? M(x, 0, z, s, r() * TAU) : M(x, s * .55, z, s, r() * TAU, 1.75)); this.solid(x, z, s * .68);
      }
    }
    for (let i = 0; i < 46; i++) { // kolumny wyrastajace z metalu w otchlani
      const R = this.rooms[Math.floor(r() * this.rooms.length)], p = this.pos(R), x = p.x + (r() - .5) * 60, z = p.z + (r() - .5) * 60;
      let ok = true; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (this.tile(x + a * 2, z + b * 2)) ok = false;
      if (ok) inst.column.push(M(x, -8 + r() * 1.5, z, 1 + r() * 1.4, r() * 3, 0, 0, 1));
    }
    this.group.add(fl.mesh(mats.floor, false, true), wl.mesh(mats.wall, true, true), cl.mesh(mats.cliff, false, false));
    const bz = mergeGeometries([at(new THREE.CylinderGeometry(.42, .2, .34, 7, 1, true), 0, 1.02, 0), at(new THREE.CylinderGeometry(.09, .14, .9, 8), 0, .45, 0), at(new THREE.CylinderGeometry(.34, .4, .12, 10), 0, .06, 0), at(new THREE.TorusGeometry(.42, .04, 4, 8), 0, 1.19, 0, Math.PI / 2)]);
    const col = new THREE.CylinderGeometry(1, 1.5, 7, 6, 1);
    const G = {
      pillar: [at(new THREE.CylinderGeometry(.42, .5, 3.7, 6), 0, 1.85, 0), mats.verd], cap: [mergeGeometries([at(new THREE.CylinderGeometry(.62, .45, .3, 8), 0, 0, 0), at(new THREE.SphereGeometry(.3, 6, 4), 0, .35, 0)]), mats.bronze],
      brazier: [bz, mats.bronze], coal: [new THREE.IcosahedronGeometry(.34, 0), mats.coal], pipe: [at(new THREE.CylinderGeometry(.13, .13, 2.02, 5), 0, 0, 0, Math.PI / 2), mats.bronze],
      ring: [new THREE.TorusGeometry(.15, .06, 4, 7), mats.iron], bell: [bellGeo(), mats.verd], column: [col, mats.iron] };
    for (const k in inst) {
      if (!inst[k].length) continue;
      const m = new THREE.InstancedMesh(...G[k], inst[k].length); inst[k].forEach((q, i) => m.setMatrixAt(i, q));
      m.castShadow = k !== 'coal' && k !== 'column'; m.receiveShadow = true; m.frustumCulled = false; this.group.add(m);
    }
    this.lava = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), mats.lava); this.lava.rotation.x = -Math.PI / 2; this.lava.position.y = -8; this.group.add(this.lava);
  }
  brazier(inst, M, x, z) {
    if (!this.free(x, z, .4) || this.torches.some(t => Math.hypot(t.x - x, t.z - z) < 6)) return;
    inst.brazier.push(M(x, 0, z)); inst.coal.push(M(x, 1.12, z, 1, 0, 0, 0, .5)); this.solid(x, z, .45); this.torches.push({ x, z, s: Math.random() * 9 });
  }
  dispose() {
    this.scene.remove(this.group);
    this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); });
  }
}
