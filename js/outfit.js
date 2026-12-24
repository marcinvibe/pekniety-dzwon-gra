import * as THREE from 'three';
import { parts, sph, cap, cone, tor, lathe } from './hero.js';
import { palette, hash } from './models.js';
import { rimMat, glow, TAU } from './util.js';
// Wyglad postaci sklada sie z zalozonych przedmiotow. Pusty slot = wlasny, podstawowy stroj bohatera
const PI = Math.PI, box = (x, y, z) => new THREE.BoxGeometry(x, y, z), oct = r => new THREE.OctahedronGeometry(r), dome = (r, k = .52) => new THREE.SphereGeometry(r, 8, 4, 0, TAU, 0, PI * k);
const SKIN = 0xe0ab8c, HAIR = 0xa8371c, LEATHER = 0x3a2a28, BRONZE = 0xb8794a, GREY = 0xa8a49a, IRON = 0x606a70, W = 0xffffff;
const CAPE = [0x5c4028, 0x7d8a8c, 0xd9d0bd, 0x7a2f4a], solid = rimMat({ vertexColors: true, side: THREE.DoubleSide }, 0x8fe0d0, 3, .5), glows = {};
const SLOTS = ['helm', 'robe', 'gloves', 'belt', 'boots', 'amulet', 'ring', 'ring2'];
// Ozdoby najlepszych przedmiotow: ksztalt zalezy od nazwy
const crown = (v, c, r, y) => [
  [-1, 1].flatMap(s => [[cone(.012, .034, .15), c.g, s * (r + .035), y + .03, 0, 0, 0, -s * 1.05], [cone(.002, .015, .1), c.g, s * (r + .1), y + .11, 0, 0, 0, -s * .15]]),
  [[box(.028, .1, r * 2.1), c.l, 0, y + r * .95, -.02], [box(.034, .03, r * 1.7), c.g, 0, y + r * .8, -.02]],
  [-1, 1].flatMap(s => [0, 1, 2].map(i => [box(.012, .05, .15 - i * .03), c.g, s * (r + .015 + i * .012), y + .02 + i * .05, -.06, .5, 0, 0])),
  [0, 1, 2, 3, 4].map(i => { const a = i / 5 * TAU + PI / 2; return [cone(.002, .02, .12), c.g, Math.cos(a) * r * .85, y + .1, Math.sin(a) * r * .85, Math.sin(a) * .25, 0, -Math.cos(a) * .25]; }),
][v];
const pad = (s, x, y, r, c, t, v) => [[sph(r, 7, 5), c.m, s * x, y, 0, 0, 0, -s * .45, 1.15, .72, 1.1], [sph(r * .85, 7, 5), c.m, s * (x + r * .4), y - r * .6, 0, 0, 0, -s * .6, 1.05, .55, 1.1], [tor(r * .95, .012), c.g, s * x, y - .01, 0, PI / 2, -s * .45, 0],
  ...(t < 3 ? [] : v % 2 ? [[cone(.002, .03, .17), c.g, s * (x + .05), y + r * .95, 0, 0, 0, -s * .5], [cone(.002, .024, .12), c.g, s * (x + r), y + r * .4, 0, 0, 0, -s * 1]] : [[box(.03, r * 1.3, r * 1.7), c.g, s * (x + r * .2), y + r * .75, 0, 0, 0, -s * .3]])];

function build(eq, war) {
  const out = [], put = (to, a, b, col) => out.push([to, a, b, col]), P = {}, T = {}, V = {}; for (const k of SLOTS) if (eq[k]) { P[k] = palette(eq[k]); T[k] = eq[k].tier; V[k] = hash(eq[k].name) % 4; }
  const F = war ? .74 : .78, chest = war ? .2 : .13;

  // Glowa
  const h = P.helm, ht = T.helm, H = [], HG = [];
  if (war) {
    H.push([sph(.115), SKIN, 0, .08, 0, 0, 0, 0, .95, 1.1, 1], [box(.035, .05, .05), SKIN, 0, .07, .115], [cone(.095, .03, .2), GREY, 0, -.05, .075, -.15], [box(.14, .035, .04), GREY, 0, .03, .11], [box(.05, .02, .03), GREY, .045, .115, .1, 0, 0, -.2], [box(.05, .02, .03), GREY, -.045, .115, .1, 0, 0, .2], [box(.02, .02, .02), 0x181818, .04, .09, .11], [box(.02, .02, .02), 0x181818, -.04, .09, .11]);
    if (!h) H.push([box(.045, .07, .2), GREY, 0, .2, -.03]);
    else if (ht === 0) H.push([dome(.135, .55), h.l, 0, .1, -.012, -.25], [cone(.12, .16, .14, true), h.l, 0, -.01, -.035]);
    else if (ht === 1) H.push([dome(.137), h.m, 0, .11, 0, 0, 0, 0, 1, 1.15, 1.05], [tor(.135, .014), h.g, 0, .115, 0, PI / 2], [box(.026, .11, .022), h.g, 0, .08, .142], [cone(.13, .15, .1, true), h.w, 0, .02, -.025]);
    else { H.push([cone(.137, .132, .19), h.m, 0, .075, 0], [dome(.137), h.m, 0, .168, 0, 0, 0, 0, 1, .75, 1], [tor(.137, .013), h.g, 0, .165, 0, PI / 2], [box(.024, .19, .02), h.g, 0, .075, .134]); HG.push([box(.075, .018, .02), W, .056, .1, .122, 0, .42], [box(.075, .018, .02), W, -.056, .1, .122, 0, -.42]); }
    if (ht === 3) H.push(...crown(V.helm, h, .137, .17));
  } else {
    H.push([sph(.1), SKIN, 0, .07, .01, 0, 0, 0, .88, 1.12, .98], [sph(.018, 8, 6), SKIN, 0, .055, .105], [sph(.112), HAIR, 0, .1, -.022, 0, 0, 0, .98, 1.08, 1], [sph(.06), HAIR, .05, .15, .062, 0, 0, .7, 1.1, .5, .6], [sph(.045), HAIR, -.06, .13, .066, 0, 0, -.8, 1.1, .5, .6], [cap(.028, .12), HAIR, .085, .03, .035, 0, 0, .08], [cap(.028, .1), HAIR, -.085, .04, .035, 0, 0, -.08], [sph(.012, 8, 6), 0x16302e, .034, .075, .1], [sph(.012, 8, 6), 0x16302e, -.034, .075, .1]);
    if (!h) H.push([tor(.105, .008), BRONZE, 0, .125, 0, PI / 2 - .15]);
    else if (/^Gogle/.test(eq.helm.name)) { H.push([tor(.112, .014), h.w, 0, .15, 0, PI / 2 - .1], ...[-1, 1].map(s => [cone(.036, .036, .04), h.m, s * .042, .155, .108, PI / 2])); HG.push(...[-1, 1].map(s => [cone(.026, .026, .046), W, s * .042, .155, .11, PI / 2])); }
    else if (ht === 0) H.push([dome(.128, .5), h.l, 0, .1, -.015, -.2, 0, 0, 1, 1.1, 1], [tor(.122, .013), h.w, 0, .105, -.012, PI / 2 - .2]);
    else if (ht === 1) { H.push([box(.15, .13, .03), h.m, 0, .06, .112], [cone(.03, .012, .07), h.g, 0, .015, .135, PI / 2], [tor(.112, .014), h.w, 0, .1, 0, PI / 2]); HG.push([box(.04, .02, .012), W, .036, .083, .128], [box(.04, .02, .012), W, -.036, .083, .128]); }
    else { H.push([tor(.112, .015), h.m, 0, .135, 0, PI / 2 - .15], ...[-1, 0, 1].map(i => [cone(.003, .02, i ? .1 : .15), h.g, i * .058, .19 + (i ? 0 : .025), .092 - Math.abs(i) * .02])); HG.push([oct(.026), W, 0, .15, .118, 0, 0, 0, 1, 1.4, .7]); if (ht === 3) H.push(...crown(V.helm, h, .115, .14)); }
  }
  put('head', H, HG, h?.gem);

  // Tulow, naramienniki i rekawy
  const r = P.robe, rt = T.robe ?? -1, B = [], BG = [], belt = P.belt;
  const main = r ? war ? rt === 1 ? 0x7d8486 : rt > 1 ? r.m : r.w : r.l : war ? 0x7a5234 : 0xd9d0bd, trim = r ? r.g : BRONZE, second = r ? war ? r.l : r.w : war ? LEATHER : 0x1f6a63;
  if (war) {
    B.push([lathe([[.19, -.1], [.2, .04], [.24, .22], [.27, .36], [.2, .47], [.09, .52]]), main, 0, 0, 0, 0, 0, 0, 1, 1, F], [cone(.08, .1, .1), SKIN, 0, .53, 0]);
    if (rt < 1) B.push([box(.26, .4, .04), second, 0, .16, .185, -.08], [box(.05, .5, .42), LEATHER, .11, .25, 0, 0, 0, .25]);
    if (rt === 1) B.push(...[0, 1, 2, 3].map(i => [tor(.205 + i * .021, .009), i % 2 ? 0x9aa2a4 : 0x59605f, 0, .02 + i * .085, 0, PI / 2, 0, 0, 1, F * 1.03, 1]), [box(.05, .5, .43), r.l, .11, .25, 0, 0, 0, .25]);
    if (rt > 1) B.push([box(.19, .17, .06), r.m, .1, .31, .175, -.1, .22], [box(.19, .17, .06), r.m, -.1, .31, .175, -.1, -.22], [box(.03, .4, .05), r.g, 0, .2, .195, -.08], [tor(.215, .014), r.g, 0, .1, 0, PI / 2, 0, 0, 1, F * 1.05, 1], [cone(.13, .1, .07, true), r.g, 0, .53, 0]);
    if (rt > 1) B.push(...pad(-1, .29, .44, .155, r, rt, V.robe), ...pad(1, .29, .44, .155, r, rt, V.robe));
    else B.push([sph(.155), r && rt ? r.m : IRON, -.29, .44, 0, 0, 0, .4, 1.15, .75, 1.1], [sph(.13), r && rt ? r.m : IRON, -.35, .35, 0, 0, 0, .6, 1.05, .6, 1.1], [cone(.01, .035, .12), trim, -.36, .56, 0, 0, 0, .5], [sph(.1), main, .27, .43, 0, 0, 0, -.4, 1.1, .7, 1]);
  } else {
    B.push([lathe([[.15, -.08], [.135, .02], [.118, .12], [.14, .24], [.168, .34], [.165, .42], [.11, .49], [.05, .52]]), main, 0, 0, 0, 0, 0, 0, 1, 1, F], [lathe([[.153, -.06], [.14, .02], [.124, .12], [.146, .24]]), second, 0, 0, 0, 0, 0, 0, 1.03, 1, .82], [cone(.045, .055, .12), SKIN, 0, .54, 0], [tor(.15, .012), trim, 0, .44, 0, PI / 2, 0, 0, 1, .75, 1]);
    if (rt !== 0) B.push([cone(rt > 0 ? .165 : .15, .075, rt > 0 ? .13 : .16, true), second, 0, rt > 0 ? .535 : .56, -.035, -.25]); else B.push([box(.17, .34, .025), 0xb0a080, 0, .12, .125, -.05], [box(.03, .2, .03), r.l, .06, .36, .125], [box(.03, .2, .03), r.l, -.06, .36, .125]);
    if (rt > 1) B.push(...pad(-1, .2, .43, .1, r, rt, V.robe), ...pad(1, .2, .43, .1, r, rt, V.robe)); else B.push([sph(.105), r ? r.m : BRONZE, -.2, .43, 0, 0, 0, .5, 1.1, .7, 1], [sph(.09), r ? r.m : BRONZE, -.235, .37, 0, 0, 0, .7, 1.05, .6, 1]);
  }
  if (rt === 3) BG.push([oct(.04), W, 0, war ? .3 : .26, chest + .03, 0, 0, 0, 1, 1.5, .6]);
  put('torso', B, BG, r?.gem);

  // Pas i amulet
  const R = war ? .2 : .15, D = [], bt = T.belt ?? -1, z = R * .8 + .02, y = war ? -.06 : -.05;
  if (!belt) D.push([tor(R, war ? .03 : .02), trim, 0, y, 0, PI / 2, 0, 0, 1, .8, 1], war ? [box(.13, .11, .05), trim, 0, y, .17] : [sph(.04), trim, 0, y, .13, 0, 0, 0, 1, 1, .5]);
  else D.push([new THREE.CylinderGeometry(R + .022, R + .026, bt ? .09 : .045, 9, 1, true), belt.l, 0, y, 0, 0, 0, 0, 1, 1, .84], [box(.07 + bt * .02, .07 + bt * .012, .035), belt.m, 0, y, z + .01], ...(bt > 0 ? [-1, 1].map(s => [box(.065, .1, .06), belt.w, s * R * .8, y - .045, R * .55, 0, s * .6]) : [[box(.025, .16, .02), belt.l, .05, y - .09, z]]), ...(bt > 1 ? [[tor(R + .028, .01), belt.g, 0, y + .042, 0, PI / 2, 0, 0, 1, .84, 1], [tor(R + .03, .01), belt.g, 0, y - .042, 0, PI / 2, 0, 0, 1, .84, 1]] : []));
  put('torso', D, bt > 1 ? [[oct(.026), W, 0, y, z + .035]] : [], belt?.gem);
  if (P.amulet) { const a = P.amulet, t = T.amulet, q = chest + (rt > 1 && war ? .05 : .02); put('torso', [[tor(war ? .13 : .095, .009), a.g, 0, .45, q * .42, 1.05], [t > 1 ? tor(.045, .014) : cone(.035, .035, .02), a.m, 0, .37, q, t > 1 ? 0 : PI / 2]], [[oct(.022 + t * .005), W, 0, .37, q + .02, 0, 0, 0, 1, 1.3, .7]], a.gem); }

  // Rece
  const g = P.gloves, gt = T.gloves ?? -1;
  for (const s of [-1, 1]) {
    const n = s > 0 ? 1 : 0;
    if (war) {
      put('sh' + n, rt > 0 ? [[cap(.08, .16), rt === 1 ? main : r.w, 0, -.12, 0]] : [[cap(.075, .17), SKIN, 0, -.12, 0]]);
      put('el' + n, [[cap(.062, .16), SKIN, 0, -.11, 0], ...(g ? [[cone(.075, .1, .2), gt ? g.m : g.l, 0, -.15, 0, 0, 0, PI], [tor(.1, .014), g.g, 0, -.055, 0, PI / 2], ...(gt === 3 ? [0, 1].map(i => [cone(.002, .022, .09), g.g, s * .09, -.1 - i * .08, 0, 0, 0, -s * 1.3]) : [])] : [[cone(.075, .09, .17), LEATHER, 0, -.16, 0, 0, 0, PI], [tor(.085, .016), BRONZE, 0, -.09, 0, PI / 2]])]);
      put('hand' + n, [[sph(g ? .074 : .065), g ? g.l : LEATHER, 0, -.02, 0], ...(gt > 0 ? [[box(.05, .07, .11), g.m, s * .055, -.02, 0]] : [])], gt > 1 ? [[oct(.022), W, s * .085, -.02, 0]] : [], g?.gem);
    } else {
      put('sh' + n, [[cap(.05, .19), main, 0, -.12, 0]]);
      put('el' + n, [[cap(.035, .17), main, 0, -.12, 0], ...(g ? [[cone(.05, .078, .2), g.l, 0, -.15, 0, 0, 0, PI], [tor(.076, .011), gt ? g.m : g.w, 0, -.055, 0, PI / 2], ...(gt > 0 ? [[box(.05, .14, .03), g.m, 0, -.14, .06]] : []), ...(gt === 3 ? [[cone(.002, .02, .1), g.g, s * .08, -.03, 0, 0, 0, -s * .5]] : [])] : [[cone(.048, .095, .22, true), second, 0, -.12, 0], [tor(.094, .009), trim, 0, -.23, 0, PI / 2]])]);
      put('hand' + n, [[sph(g ? .05 : .042), g ? g.l : SKIN, 0, -.02, 0, 0, 0, 0, .8, 1.3, .7]], gt > 1 ? [[oct(.018), W, s * .042, -.01, 0]] : [], g?.gem);
    }
    const q = P[s > 0 ? 'ring' : 'ring2']; if (q) put('hand' + n, [[tor(war ? .08 : .052, .011), q.m, 0, -.045, 0, PI / 2]], [[oct(.024), W, 0, -.045, war ? .088 : .06]], q.gem);
  }

  // Nogi
  const b = P.boots, k = T.boots ?? -1, knee = rt > 0 && war || rt > 1 ? r.m : BRONZE;
  for (const n of [0, 1]) {
    const s = n ? 1 : -1; put('hip' + n, [[cap(.078, .32), rt > 1 && war ? r.w : LEATHER, 0, -.21, 0], ...(rt > 1 && war ? [[box(.12, .24, .05), r.m, 0, -.2, .07]] : [])]);
    put('knee' + n, [[cone(.075, .05, .4), b ? b.w : LEATHER, 0, -.2, 0], [sph(.07), LEATHER], [sph(.062), knee, 0, 0, .03, 0, 0, 0, 1, 1.2, .8], ...(b ? [[cone(.094, .066, .3), b.l, 0, -.27, 0], [tor(.094, .014), b.g, 0, -.13, 0, PI / 2], ...(k > 0 ? [[box(.07, .22, .03), b.m, 0, -.26, .078, .08]] : []), ...(k === 3 ? [0, 1].map(i => [box(.012, .05, .15 - i * .04), b.g, s * .09, -.17 - i * .06, -.07, .55]) : [])] : [[tor(.066, .012), BRONZE, 0, -.1, 0, PI / 2]])]);
    put('foot' + n, b ? [[cap(.053, .13), b.l, 0, -.02, .06, PI / 2, 0, 0, 1.05, 1, .8], [box(.115, .022, .26), b.w, 0, -.058, .055], ...(k > 0 ? [[sph(.056), b.m, 0, -.02, .13, 0, 0, 0, 1.05, .8, .9]] : [])] : [[cap(.045, .13), LEATHER, 0, -.02, .06, PI / 2, 0, 0, 1.05, 1, .8]], k > 1 ? [[oct(.022), W, 0, .01, .13]] : [], b?.gem);
  }
  return { out, skirt: [war && !r ? 0x6b4a32 : war && rt > 0 ? r.l : main, trim], cape: r ? r.rar > 2 ? r.l : CAPE[rt] : war ? 0x8a2f26 : 0x1f6a63 };
}
export function dress(hero, eq) {
  const key = SLOTS.map(k => { const i = eq[k]; return i ? [i.kind, i.tier, i.rar, i.rar > 2 ? i.name : ''].join() : '-'; }).join('|'); if (hero.look_ === key) return; hero.look_ = key;
  for (const m of hero.worn || []) { m.removeFromParent(); m.geometry.dispose(); } hero.worn = [];
  const at = { head: hero.head, torso: hero.torso }; hero.arms.forEach((a, i) => { at['sh' + i] = a.sh; at['el' + i] = a.el; at['hand' + i] = a.hand; }); hero.legs.forEach((l, i) => { at['hip' + i] = l.hip; at['knee' + i] = l.knee; at['foot' + i] = l.foot; });
  const { out, skirt, cape } = build(eq, hero.war), add = (to, list, mat) => { const m = new THREE.Mesh(parts(list), mat); at[to].add(m); hero.worn.push(m); };
  for (const [to, a, b, col] of out) { if (a.length) add(to, a, solid); if (b?.length) add(to, b, glows[col] = glows[col] || glow(col, 1.2)); }
  hero.paint(...skirt, cape);
}
// Podglad w ekwipunku: ta sama postac, sfotografowana od przodu
let R, cam;
export function portrait(canvas, hero, scene, dt, turn, near, extra) {
  if (!R) { R = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); R.setSize(canvas.width, canvas.height, false); cam = new THREE.PerspectiveCamera(24, canvas.width / canvas.height, .1, 30); cam.layers.set(1); }
  const was = [hero.vx, hero.vz, hero.spinT, hero.aim, hero.cast]; hero.vx = hero.vz = hero.spinT = 0; hero.aim = hero.yaw; hero.animate(dt, { turn: 15 }, () => {}); [hero.vx, hero.vz, hero.spinT, hero.aim, hero.cast] = was; // pauza zatrzymuje gre, ale postac oddycha
  const keep = [scene.background, scene.fog], set = o => o.layers.enable(1); hero.root.traverse(set); extra?.traverse(set); hero.cape.mesh.traverse(set); hero.braidMesh.traverse(set); scene.traverse(o => { if (o.isHemisphereLight || o.isDirectionalLight) set(o); });
  const top = hero.war ? 1 : 0, a = hero.yaw + turn, d = 6.6 + top * .5 - near * 3.8, y = 1.24 + top * .1 + near * .55; cam.position.set(hero.x + Math.sin(a) * d, y + .5, hero.z + Math.cos(a) * d); cam.lookAt(hero.x, y, hero.z); scene.background = scene.fog = null; R.render(scene, cam); [scene.background, scene.fog] = keep;
}
