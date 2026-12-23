import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp, damp, angDamp, rimMat, glow, blob, TAU } from './util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const wrap = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
const SCALE = 1.2, THIGH = .45, SHIN = .43;

// Sklada kilka bryl w jedna siatke z kolorami wierzcholkow
export function parts(list) {
  return mergeGeometries(list.map(([g, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx]) => {
    g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv');
    g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz)));
    const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); // kazda scianka ma troche inny odcien
    for (let i = 0; i < n; i += 3) { const q = .84 + (i * 7919 % 97) / 97 * .3; for (let j = 0; j < 9; j += 3) { a[i * 3 + j] = c.r * q; a[i * 3 + j + 1] = c.g * q; a[i * 3 + j + 2] = c.b * q; } }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
  }));
}
export const sph = (r, a = 8, b = 6) => new THREE.SphereGeometry(r, a, b);
export const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 2, 6);
export const cone = (a, b, h, o = false) => new THREE.CylinderGeometry(a, b, h, 7, 1, o);
export const tor = (r, t, arc = TAU) => new THREE.TorusGeometry(r, t, 4, 10, arc);
export const lathe = pts => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 9);
const IVORY = 0xd9d0bd, TEAL = 0x1f6a63, BRONZE = 0xb8794a, SKIN = 0xe0ab8c, HAIR = 0xa8371c, LEATHER = 0x3a2a28;

// Tkanina Verleta w przestrzeni swiata: siatka cols x rows, gorny rzad przypiety
class Cloth {
  constructor(cols, rows, w0, w1, len, mat) {
    Object.assign(this, { cols, rows });
    this.p = []; this.o = []; this.w = []; this.h = len / (rows - 1);
    for (let r = 0; r < rows; r++) { this.w.push(lerp(w0, w1, r / (rows - 1)) / (cols - 1)); for (let c = 0; c < cols; c++) { this.p.push(V()); this.o.push(V()); } }
    this.geo = new THREE.PlaneGeometry(1, 1, cols - 1, rows - 1);
    this.mesh = new THREE.Mesh(this.geo, mat); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.first = true;
  }
  step(dt, pins, body, back, t, wind) {
    const { p, o, cols, rows, h } = this;
    if (this.first) { this.first = false; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { p[r * cols + c].copy(pins[c]).y -= r * h; o[r * cols + c].copy(p[r * cols + c]); } }
    for (let i = cols; i < p.length; i++) {
      const a = p[i], b = o[i], k = Math.pow(.05, dt), x = a.x, y = a.y, z = a.z;
      const f = Math.sin(t * 3.1 + i * .7 + x) * wind;
      a.x += (x - b.x) * k + (back.x * .8 + f) * dt * dt; a.y += (y - b.y) * k - 13 * dt * dt; a.z += (z - b.z) * k + (back.z * .8 + f * .6) * dt * dt;
      b.set(x, y, z);
    }
    for (let c = 0; c < cols; c++) p[c].copy(pins[c]);
    const link = (a, b, l, fixA) => {
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-4, k = (d - l) / d, m = fixA ? 1 : .5;
      if (!fixA) { a.x += dx * k * .5; a.y += dy * k * .5; a.z += dz * k * .5; }
      b.x -= dx * k * m; b.y -= dy * k * m; b.z -= dz * k * m;
    };
    for (let it = 0; it < 5; it++) {
      for (let r = 1; r < rows; r++) for (let c = 0; c < cols; c++) {
        link(p[(r - 1) * cols + c], p[r * cols + c], h, r === 1);
        if (c) link(p[r * cols + c - 1], p[r * cols + c], this.w[r], false);
      }
      for (let i = cols; i < p.length; i++) { // nie wchodz w cialo ani w podloge
        const a = p[i], q = (a.x - body.x) * back.x + (a.z - body.z) * back.z, need = .2 + .1 * clamp((1.4 - a.y));
        if (q < need) { a.x += back.x * (need - q); a.z += back.z * (need - q); }
        if (a.y < .06) a.y = .06;
      }
    }
    const pos = this.geo.attributes.position; p.forEach((v, i) => pos.setXYZ(i, v.x, v.y, v.z));
    pos.needsUpdate = true; this.geo.computeVertexNormals();
  }
}

export class Hero {
  constructor(scene, war = false) {
    this.war = war; this.k = war ? 1.32 : SCALE; this.scene = scene; const IVORY = war ? 0x6b4a32 : 0xd9d0bd, TEAL = war ? 0x8a2f26 : 0x1f6a63;
    const cloth = rimMat({ vertexColors: true, roughness: .72, side: THREE.DoubleSide }, 0x8fe0d0, 3, .5);
    const metal = rimMat({ vertexColors: true, roughness: .3, metalness: .85 }, 0xffb080, 3, .5);
    const mesh = (list, m = cloth) => { const q = new THREE.Mesh(parts(list), m); q.castShadow = q.receiveShadow = true; return q; };
    const grp = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
    this.root = new THREE.Group(); this.root.scale.setScalar(this.k); scene.add(this.root); this.root.add(blob(.42));
    this.hips = grp(this.root, 0, .86, 0);
    this.legs = [-1, 1].map(s => {
      const hip = grp(this.root, s * .095, .86, 0), knee = grp(hip, 0, -THIGH, 0), foot = grp(knee, 0, -SHIN, 0);
      hip.add(mesh([[cap(.078, .32), LEATHER, 0, -.21, 0]]));
      knee.add(mesh([[cone(.075, .05, .4), LEATHER, 0, -.2, 0], [sph(.07), LEATHER]]), mesh([[sph(.062), BRONZE, 0, 0, .03, 0, 0, 0, 1, 1.2, .8], [tor(.066, .012), BRONZE, 0, -.1, 0, Math.PI / 2]], metal));
      foot.add(mesh([[cap(.045, .13), LEATHER, 0, -.02, .06, Math.PI / 2, 0, 0, 1.05, 1, .8]]));
      return { s, hip, knee, foot, z: 0, down: false };
    });
    // Spodnica plaszcza z rozcieciem z przodu
    const SEG = 16, RINGS = 4, sk = new THREE.PlaneGeometry(1, 1, SEG, RINGS); sk.deleteAttribute('uv');
    const col = new Float32Array(sk.attributes.position.count * 3), ci = new THREE.Color(IVORY), ct = new THREE.Color(BRONZE);
    for (let r = 0; r <= RINGS; r++) for (let i = 0; i <= SEG; i++) (r === RINGS || i === 0 || i === SEG ? ct : ci).toArray(col, (r * (SEG + 1) + i) * 3);
    sk.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.skirt = new THREE.Mesh(sk, cloth); this.skirt.castShadow = true; this.skirt.frustumCulled = false; this.hips.add(this.skirt); this.skDim = [SEG, RINGS]; this.sway = V();
    this.torso = grp(this.hips, 0, .06, 0);
    if (war) this.warBody(mesh, grp, metal); else {
    this.torso.add(mesh([
      [lathe([[.15, -.08], [.135, .02], [.118, .12], [.14, .24], [.168, .34], [.165, .42], [.11, .49], [.05, .52]]), IVORY, 0, 0, 0, 0, 0, 0, 1, 1, .78],
      [lathe([[.153, -.06], [.14, .02], [.124, .12], [.146, .24]]), TEAL, 0, 0, 0, 0, 0, 0, 1.03, 1, .82],
      [cone(.045, .055, .12), SKIN, 0, .54, 0], [cone(.15, .075, .16, true), TEAL, 0, .56, -.035, -.22]]),
      mesh([[tor(.15, .02), BRONZE, 0, -.05, 0, Math.PI / 2, 0, 0, 1, .8, 1], [sph(.04), BRONZE, 0, -.05, .13, 0, 0, 0, 1, 1, .5],
        [sph(.105), BRONZE, -.2, .43, 0, 0, 0, .5, 1.1, .7, 1], [sph(.09), BRONZE, -.235, .37, 0, 0, 0, .7, 1.05, .6, 1], [tor(.15, .012), BRONZE, 0, .44, 0, Math.PI / 2, 0, 0, 1, .75, 1]], metal));
    this.head = grp(this.torso, 0, .62, 0);
    this.head.add(mesh([[sph(.1), SKIN, 0, .07, .01, 0, 0, 0, .88, 1.12, .98], [sph(.018, 8, 6), SKIN, 0, .055, .105],
      [sph(.112), HAIR, 0, .1, -.022, 0, 0, 0, .98, 1.08, 1], [sph(.06), HAIR, .05, .15, .062, 0, 0, .7, 1.1, .5, .6], [sph(.045), HAIR, -.06, .13, .066, 0, 0, -.8, 1.1, .5, .6],
      [cap(.028, .12), HAIR, .085, .03, .035, 0, 0, .08], [cap(.028, .1), HAIR, -.085, .04, .035, 0, 0, -.08],
      [sph(.012, 8, 6), 0x16302e, .034, .075, .1], [sph(.012, 8, 6), 0x16302e, -.034, .075, .1]]), mesh([[tor(.105, .008), BRONZE, 0, .125, 0, Math.PI / 2 - .15]], metal));
    // Pekniety luk przewodnika za barkami - znak rozpoznawczy
    this.halo = grp(this.torso, 0, .5, -.24);
    this.halo.add(mesh([[tor(.36, .014, 4.2), BRONZE, 0, 0, 0, 0, 0, -.53]], metal));
    this.gems = [0, 1, 2, 3, 4].map(i => { const g = new THREE.Mesh(new THREE.OctahedronGeometry(.035), glow(0xff6a2a, 3.4)), a = -.35 + i * .96; g.position.set(Math.cos(a) * .36, Math.sin(a) * .36, 0); g.scale.y = 1.7; g.rotation.z = a - Math.PI / 2; this.halo.add(g); return g; });
    }
    this.arms = [-1, 1].map(s => {
      const sh = grp(this.torso, s * (war ? .27 : .185), .41, 0), el = grp(sh, 0, -.25, 0), hand = grp(el, 0, -.27, 0);
      if (war) { sh.add(mesh([[cap(.075, .17), SKIN, 0, -.12, 0]])); el.add(mesh([[cap(.062, .16), SKIN, 0, -.11, 0], [cone(.075, .09, .17), LEATHER, 0, -.16, 0, 0, 0, Math.PI], [tor(.085, .016), BRONZE, 0, -.09, 0, Math.PI / 2]])); hand.add(mesh([[sph(.065), LEATHER, 0, -.02, 0]])); return { s, sh, el, hand }; }
      sh.add(mesh([[cap(.05, .19), IVORY, 0, -.12, 0]]));
      el.add(mesh([[cone(.048, .095, .22, true), TEAL, 0, -.12, 0], [cap(.035, .17), IVORY, 0, -.12, 0]]), mesh([[tor(.094, .009), BRONZE, 0, -.23, 0, Math.PI / 2]], metal));
      hand.add(mesh([[sph(.042), SKIN, 0, -.02, 0, 0, 0, 0, .8, 1.3, .6]]));
      return { s, sh, el, hand };
    });
    this.orb = new THREE.Mesh(sph(.075, 12, 8), glow(0xff5a1e, 4)); this.arms[1].hand.add(this.orb); this.orb.position.y = -.1; this.orb.visible = !war;
    this.gear = [grp(this.arms[1].hand, 0, -.03, 0), grp(this.arms[0].el, -.06, -.2, .02)];
    const cm = rimMat({ color: TEAL, roughness: .8, side: THREE.DoubleSide }, 0x8fe0d0, 3, .4);
    this.cape = war ? new Cloth(5, 6, .52, .8, .95, cm) : new Cloth(5, 7, .42, .95, 1.25, cm); scene.add(this.cape.mesh);
    // Warkocz jako lancuch punktow
    this.braid = []; this.bo = []; for (let i = 0; i < 9; i++) { this.braid.push(V()); this.bo.push(V()); }
    this.braidMesh = new THREE.InstancedMesh(sph(.05, 6, 4), rimMat({ color: HAIR, roughness: .5 }, 0xffa070, 3, .4), 9); this.braidMesh.castShadow = true; this.braidMesh.frustumCulled = false; scene.add(this.braidMesh);
    this.x = this.z = this.vx = this.vz = this.yaw = this.phase = this.run = this.twist = this.look = this.lean = this.bank = this.turnStep = 0;
    this.cast = 9; this.dashT = 0; this.dashDir = [0, 1]; this.aim = 0; this.back = 1; this.t = 0; this.pins = Array.from({ length: 5 }, () => V()); this.combo = 1; this.spinT = 0; this.spinA = 0; this.over = false;
  }
  warBody(mesh, grp, metal) { // Dobrogost: barczysty kowal z siwa broda i jednym zelaznym naramiennikiem
    const GREY = 0xa8a49a, IRON = 0x606a70;
    this.torso.add(mesh([[lathe([[.19, -.1], [.2, .04], [.24, .22], [.27, .36], [.2, .47], [.09, .52]]), 0x7a5234, 0, 0, 0, 0, 0, 0, 1, 1, .74], [cone(.08, .1, .1), SKIN, 0, .53, 0], [new THREE.BoxGeometry(.26, .4, .04), LEATHER, 0, .16, .185, -.08], [new THREE.BoxGeometry(.05, .5, .42), LEATHER, .11, .25, 0, 0, 0, .25]]),
      mesh([[tor(.2, .03), BRONZE, 0, -.06, 0, Math.PI / 2, 0, 0, 1, .8, 1], [new THREE.BoxGeometry(.13, .11, .05), BRONZE, 0, -.06, .17], [sph(.155), IRON, -.29, .44, 0, 0, 0, .4, 1.15, .75, 1.1], [sph(.13), IRON, -.35, .35, 0, 0, 0, .6, 1.05, .6, 1.1], [cone(.01, .035, .12), BRONZE, -.36, .56, 0, 0, 0, .5], [sph(.1), 0x7a5234, .27, .43, 0, 0, 0, -.4, 1.1, .7, 1]], metal));
    this.head = grp(this.torso, 0, .6, 0);
    this.head.add(mesh([[sph(.115), SKIN, 0, .08, 0, 0, 0, 0, .95, 1.1, 1], [new THREE.BoxGeometry(.035, .05, .05), SKIN, 0, .07, .115], [cone(.095, .03, .2), GREY, 0, -.05, .075, -.15], [new THREE.BoxGeometry(.14, .035, .04), GREY, 0, .03, .11], [new THREE.BoxGeometry(.05, .02, .03), GREY, .045, .115, .1, 0, 0, -.2], [new THREE.BoxGeometry(.05, .02, .03), GREY, -.045, .115, .1, 0, 0, .2], [new THREE.BoxGeometry(.045, .07, .2), GREY, 0, .2, -.03], [new THREE.BoxGeometry(.02, .02, .02), 0x181818, .04, .09, .11], [new THREE.BoxGeometry(.02, .02, .02), 0x181818, -.04, .09, .11]]));
    this.halo = new THREE.Group();
  }
  equip(weapon, off) { [weapon, off].forEach((m, i) => { this.gear[i].clear(); if (m) this.gear[i].add(m); }); this.kind = weapon?.userData.kind; const o = off?.userData.kind; this.gear[1].rotation.set(0, -Math.PI / 2, 0); if (o === 'tome') this.gear[1].scale.setScalar(.6); else this.gear[1].scale.setScalar(.85); }
  show(v) { this.root.visible = this.cape.mesh.visible = v; this.braidMesh.visible = v && !this.war; }
  dispose() { this.scene.remove(this.root, this.cape.mesh, this.braidMesh); }
  get speed() { return Math.hypot(this.vx, this.vz); }
  castHand(out) { return this.orb.getWorldPosition(out); }

  // Fizyka: rozpedzanie, hamowanie i szybka zmiana kierunku
  dash(dx, dz, dist, land) { this.land = land; this.dashDir = [dx, dz]; this.dashT = this.dashLen = .17; this.dashV = dist / .17; this.yaw = Math.atan2(dx, dz); }
  physics(dt, wish, world, P) {
    if (this.dashT > 0) { // zryw: stala predkosc, a na koncu plynne wyjscie do biegu
      this.dashT -= dt; const [x, z] = this.dashDir; if (this.land) { this.x += x * this.dashV * dt; this.z += z * this.dashV * dt; if (this.dashT <= 0) [this.x, this.z] = this.land; } else world.move(this, x * this.dashV * dt, z * this.dashV * dt, .38);
      const k = wish.x || wish.z ? P.speed : P.speed * .5; this.vx = x * k; this.vz = z * k; return;
    }
    const max = P.speed * (this.casting ? P.castMove : 1) * (this.back < 0 ? .8 : 1);
    const tx = wish.x * max, tz = wish.z * max, dx = tx - this.vx, dz = tz - this.vz, d = Math.hypot(dx, dz);
    const moving = tx || tz, reverse = this.vx * tx + this.vz * tz < 0;
    const step = (moving ? P.accel * (reverse ? 1.6 : 1) : P.decel) * dt;
    if (d <= step) { this.vx = tx; this.vz = tz; } else { this.vx += dx / d * step; this.vz += dz / d * step; }
    const ox = this.x, oz = this.z;
    world.move(this, this.vx * dt, this.vz * dt, .38);
    const ax = (this.x - ox) / dt, az = (this.z - oz) / dt; // sciana zjada tylko skladowa prostopadla
    if (Math.hypot(ax, az) < this.speed - .01) { this.vx = ax; this.vz = az; }
  }
  get casting() { return this.cast < .42; }

  animate(dt, P, onStep) {
    this.t += dt; this.cast += dt;
    const sp = this.speed, n = clamp(sp / 6.4, 0, 1.25), moving = sp > .25, mv = Math.atan2(this.vx, this.vz);
    let want = this.yaw;
    if (moving) {
      const rel = Math.abs(wrap(this.aim - mv));
      if (this.casting) { if (rel > 1.95) this.back = -1; else if (rel < 1.5) this.back = 1; } else this.back = 1;
      want = this.back < 0 ? mv + Math.PI : mv;
    } else { this.back = 1; if (this.casting) want = this.aim; }
    // Wojownik jest zawsze przodem do kursora: nogi ida w strone ruchu, biodra skrecaja sie czesciowo, a tors to wyrownuje
    const face = this.war && this.dashT <= 0; let step = 0;
    if (face) {
      if (moving) { const d = wrap(mv - this.aim), a = Math.abs(d); if (a > 1.85) this.back = -1; else if (a < 1.3) this.back = 1; step = this.back < 0 ? wrap(d + Math.PI) : d; }
      want = this.aim + step * .4;
    }
    const old = this.yaw; this.yaw = angDamp(this.yaw, want, face ? Math.max(P.turn, 18) : P.turn, dt);
    this.stride = damp(this.stride || 0, face && moving ? clamp(wrap(mv + (this.back < 0 ? Math.PI : 0) - this.yaw), -1.6, 1.6) : 0, 20, dt);
    const w = wrap(this.yaw - old) / Math.max(dt, 1e-4);
    const rel = wrap(this.aim - this.yaw);
    this.twist = damp(this.twist, this.casting || face ? clamp(rel, -1.35, 1.35) : 0, face ? 24 : 16, dt);
    this.look = damp(this.look, Math.abs(rel) < 2.2 ? clamp(rel - this.twist, -.75, .75) : 0, 7, dt);
    this.run = damp(this.run, moving ? 1 : 0, moving ? 14 : 11, dt);
    this.turnStep = damp(this.turnStep, moving ? 0 : clamp(Math.abs(w) / 6), 10, dt);
    // Faza kroku wynika z przebytej drogi, wiec stopy nie slizgaja sie po podlodze
    const L = lerp(1.05, 2.3, clamp(n)), duty = lerp(.6, .36, clamp(n));
    this.phase += this.back * sp * dt / (L * this.k) + this.turnStep * dt * 2.2;
    const hipY = .845 - this.run * .055 * clamp(n) + Math.sin(this.t * 1.9) * .006 * (1 - this.run) + Math.cos(this.phase * TAU * 2 + .6) * .03 * this.run * clamp(n);
    for (const l of this.legs) {
      const q = (((this.phase + (l.s > 0 ? .5 : 0)) % 1) + 1) % 1, half = duty * L / 2;
      let z, y = 0, toe = 0; const stance = q < duty;
      if (stance) { z = lerp(half, -half, q / duty); toe = clamp((q / duty - .7) / .3) * .5 * clamp(n); }
      else { const u = (q - duty) / (1 - duty), e = u * u * (3 - 2 * u); z = lerp(-half, half, e); y = Math.sin(u * Math.PI) * lerp(.1, .3, clamp(n)) * (1 - u * .35); toe = lerp(.8, -.25, u) * clamp(n); }
      const amt = Math.max(this.run, 0), ty = this.turnStep * (stance ? 0 : .09);
      z = z * amt + (1 - amt) * l.s * .05; y = y * amt + ty; toe *= amt; l.z = z;
      if (stance && !l.down && sp > 1.5) onStep(this.x + Math.sin(this.yaw + this.stride) * z, this.z + Math.cos(this.yaw + this.stride) * z, n);
      l.down = stance;
      const dy = hipY - .075 - y - Math.max(0, toe) * .05, d = clamp(Math.hypot(z, dy), .3, THIGH + SHIN - .002), a = Math.atan2(z, dy);
      const b = Math.acos(clamp((THIGH ** 2 + d * d - SHIN ** 2) / (2 * THIGH * d), -1, 1)), k = Math.PI - Math.acos(clamp((THIGH ** 2 + SHIN ** 2 - d * d) / (2 * THIGH * SHIN), -1, 1));
      l.hip.position.y = hipY; l.hip.rotation.order = 'YXZ'; l.hip.rotation.y = this.stride; l.hip.rotation.x = -(a + b); l.knee.rotation.x = k; l.foot.rotation.x = a + b - k + toe;
      l.hip.rotation.z = l.s * .035 * (1 - this.run);
    }
    // Pochylenie wynika z przyspieszenia, przechyl ze skretu
    const f = Math.sin(this.yaw), g = Math.cos(this.yaw), acc = ((this.vx - (this.pvx || 0)) * f + (this.vz - (this.pvz || 0)) * g) / Math.max(dt, 1e-4);
    this.pvx = this.vx; this.pvz = this.vz;
    this.lean = damp(this.lean, clamp(acc * .006, -.24, .24) + this.back * Math.cos(this.stride) * .15 * this.run * clamp(n) + (this.dashT > 0 ? .5 : 0), this.dashT > 0 ? 40 : 9, dt);
    this.bank = damp(this.bank, clamp(-w * .022, -.2, .2) * this.run, 9, dt);
    const s = Math.sin(this.phase * TAU), c = this.cast, r = this.run * clamp(n);
    this.root.position.set(this.x, 0, this.z); this.spinT -= dt; this.spinA = this.spinT > 0 ? this.spinA + dt * 21 : 0; this.root.rotation.y = this.yaw + this.spinA;
    this.hips.position.y = hipY; this.hips.rotation.set(this.lean * .45, -s * .1 * r, this.bank * .6);
    this.torso.rotation.set(this.lean * .75 + Math.sin(this.t * 1.9) * .012, this.twist + s * .2 * r, this.bank * .5);
    this.head.rotation.set(-this.lean * .8, this.look - s * .1 * r, -this.bank * .6);
    // Rzut: zamach do .13 s, wyrzut, powrot
    const wind = c < .13 ? c / .13 : 0, thr = c >= .13 && c < .5 ? 1 - ((c - .13) / .37) ** 2 : 0, act = Math.max(wind, thr);
    const swing = c < .13 ? -c / .13 : c < .27 ? -1 + 2 * (1 - (1 - (c - .13) / .14) ** 3) : c < .46 ? 1 - (c - .27) / .19 : 0, sAct = c < .13 ? c / .13 : c < .27 ? 1 : Math.max(0, 1 - (c - .27) / .19), spin = this.spinT > 0;
    if (this.war && c < .46 && !spin) { if (this.over) this.torso.rotation.x += swing * .5; else this.torso.rotation.y -= swing * this.combo * .95; }
    for (const a of this.arms) {
      if (this.war) {
        const sw = -a.s * s * r, rt = a.s > 0, k = spin ? 1 : sAct, tx = spin ? -1.5 : this.over ? lerp(-2.9, -.7, (swing + 1) / 2) : rt ? -1.45 : -.5, tz = a.s * (spin ? 1.1 : this.over ? .1 : .35);
        a.sh.rotation.x = damp(a.sh.rotation.x, lerp(sw * .8 + .1 * r + Math.sin(this.t * 1.7 + a.s) * .03, rt || this.over || spin ? tx : -.6, k), 34, dt); a.sh.rotation.z = damp(a.sh.rotation.z, lerp(a.s * .2, tz, k), 28, dt); a.el.rotation.x = damp(a.el.rotation.x, lerp(-.5 - .6 * r, -.12, k), 30, dt); continue;
      }
      const sw = -a.s * s * r, rt = a.s > 0;
      const bx = sw * .85 + .2 * r + Math.sin(this.t * 1.9 + a.s) * .03, bz = a.s * (.17 + .1 * r), be = -.35 - .75 * r - Math.max(0, -sw) * .3;
      const cx = rt ? wind * .75 - thr * 1.65 : -wind * .7 + thr * .5, ce = rt ? -wind * 1.9 - thr * .12 : -.9;
      a.sh.rotation.x = damp(a.sh.rotation.x, lerp(bx, cx, act), 30, dt); a.sh.rotation.z = damp(a.sh.rotation.z, lerp(bz, a.s * .28, act), 22, dt); a.el.rotation.x = damp(a.el.rotation.x, lerp(be, ce, act), 30, dt);
    }
    { const act = this.war ? this.spinT > 0 ? 1 : sAct : Math.max(0, 1 - c / .45), w = this.gear[0]; w.rotation.x = damp(w.rotation.x, this.war ? lerp(1.9, 2.75, act) : this.kind === 'staff' ? lerp(.55, 1.5, act) : lerp(1.7, 2.3, act), 26, dt); }
    this.orb.scale.setScalar(damp(this.orb.scale.x, c < .13 ? 1.5 : .3 + Math.sin(this.t * 9) * .04, 22, dt));
    this.halo.rotation.z = Math.sin(this.t * .8) * .1; this.halo.position.y = .5 + Math.sin(this.t * 1.6) * .012;
    // Spodnica idzie za udami i zostaje w tyle przy przyspieszaniu
    const lz = this.vx * f + this.vz * g, lx = this.vx * g - this.vz * f;
    this.sway.x = damp(this.sway.x, clamp(lx * .035 + w * .012, -.22, .22), 8, dt); this.sway.z = damp(this.sway.z, clamp(lz * .035, -.25, .25), 8, dt);
    const [SEG, RINGS] = this.skDim, pos = this.skirt.geometry.attributes.position;
    for (let j = 0; j <= RINGS; j++) for (let i = 0; i <= SEG; i++) {
      const v = j / RINGS, open = .12 + v * .5, th = open + (TAU - 2 * open) * i / SEG, sx = Math.sin(th), cz = Math.cos(th);
      const R = (this.war ? .19 : .145) + (this.war ? .11 : .2) * v ** .8 + Math.sin(th * 11) * .016 * v, side = clamp(Math.abs(sx) * 1.6), leg = this.legs[sx < 0 ? 0 : 1].z * Math.cos(this.stride);
      const push = leg * v * .55 * side * (leg * cz > 0 ? 1 : .25);
      pos.setXYZ(j * (SEG + 1) + i, sx * R - this.sway.x * v * v + Math.sin(this.t * 2.3 + th * 3) * .008 * v, (this.war ? -.42 : -.64) * v + .02 + Math.abs(push) * .12, cz * R * .85 + push - this.sway.z * v * v);
    }
    pos.needsUpdate = true; this.skirt.geometry.computeVertexNormals();
    this.root.updateMatrixWorld(true);
    for (let i = 0; i < 5; i++) { const u = i / 4 - .5; this.torso.localToWorld(this.pins[i].set(-u * (this.war ? .5 : .4), .45 - Math.abs(u) * .06, (this.war ? -.17 : -.1) + Math.abs(u) * .1)); }
    const by = this.yaw + this.twist * .6, bk = { x: -Math.sin(by), z: -Math.cos(by) }, st = Math.min(dt, 1 / 40);
    this.cape.step(st, this.pins, { x: this.x + bk.x * (this.war ? -.08 : 0) * -1, z: this.z + bk.z * (this.war ? .08 : 0) }, bk, this.t, .8 + sp * .7);
    const B = this.braid, O = this.bo, k = Math.pow(.04, st), root = this.head.localToWorld(V(0, .07, -.12)), m = new THREE.Matrix4();
    for (let i = 0; i < 9; i++) {
      if (!i || !this.bInit) { B[i].copy(root); if (!this.bInit) { B[i].y -= i * .075; O[i].copy(B[i]); } continue; }
      const p = B[i], o = O[i], x = p.x, y = p.y, z = p.z; p.x += (x - o.x) * k; p.y += (y - o.y) * k - 14 * st * st; p.z += (z - o.z) * k; o.set(x, y, z);
    }
    this.bInit = true;
    for (let it = 0; it < 4; it++) for (let i = 1; i < 9; i++) {
      const a = B[i - 1], p = B[i], d = p.distanceTo(a) || 1e-4; p.lerp(a, 1 - .075 / d);
      const q = (p.x - this.x) * bk.x + (p.z - this.z) * bk.z, need = .27; if (i > 1 && q < need) { p.x += bk.x * (need - q); p.z += bk.z * (need - q); }
    }
    B.forEach((p, i) => { const q = 1.05 - i * .075; this.braidMesh.setMatrixAt(i, m.makeScale(q, q * 1.15, q).setPosition(p)); }); this.braidMesh.instanceMatrix.needsUpdate = true;
  }
}
