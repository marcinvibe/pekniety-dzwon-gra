import * as THREE from 'three';
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angDamp = (a, b, k, dt) => {
  const d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI;
  return a + d * (1 - Math.exp(-k * dt));
};
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = (arr, r = Math.random) => arr[Math.floor(r() * arr.length)];
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Kafelkowalny szum fbm
function noiseField(size, base, oct, seed) {
  const out = new Float32Array(size * size), r = rng(seed);
  let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    const n = base << o, g = new Float32Array(n * n).map(() => r());
    for (let y = 0; y < size; y++) {
      const fy = y / size * n, y0 = fy | 0, y1 = (y0 + 1) % n;
      let ty = fy - y0; ty = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < size; x++) {
        const fx = x / size * n, x0 = fx | 0, x1 = (x0 + 1) % n;
        let tx = fx - x0; tx = tx * tx * (3 - 2 * tx);
        const a = g[y0 * n + x0], b = g[y0 * n + x1], c = g[y1 * n + x0], d = g[y1 * n + x1];
        out[y * size + x] += amp * (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty);
      }
    }
    tot += amp; amp *= .5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}

// --- Styl PS1: wierzcholki skacza po siatce pikseli, tekstury sa male i bez wygladzania
export const GRID = { value: new THREE.Vector2(400, 225) }; // gestosc siatki, wspolna dla wszystkich materialow
THREE.Material.prototype.onBeforeCompile = s => { s.uniforms.psxG = GRID; }; THREE.ShaderChunk.common += '\nuniform vec2 psxG;\n';
const TEX = []; // Tekstury ostre jak na konsoli albo wygladzone
export function smoothTex(on) { for (const t of TEX) { t.magFilter = on ? THREE.LinearFilter : THREE.NearestFilter; t.minFilter = on ? THREE.LinearMipmapLinearFilter : THREE.NearestMipmapLinearFilter; t.needsUpdate = true; } }
THREE.ShaderChunk.project_vertex += '\n gl_Position.xy=floor(gl_Position.xy/gl_Position.w*psxG+.5)/psxG*gl_Position.w;\n';
export function stoneTex({ size = 256, seed = 1, rows = 5, dark, light }) {
  const big = noiseField(size, 4, 3, seed), fine = noiseField(size, 32, 2, seed + 9), r = rng(seed + 3), rowH = size / rows, u = size / 128, data = new Uint8Array(size * size * 4);
  for (let j = 0; j < rows; j++) {
    const cuts = []; let x = r() * rowH * .8; while (x < size - rowH * .5) { cuts.push(x); x += rowH * (.8 + r() * 1.1); }
    const tones = cuts.map(() => r());
    for (let y = Math.ceil(j * rowH); y < (j + 1) * rowH; y++) for (let px = 0; px < size; px++) {
      const i = y * size + px, X = px + (big[i] - .5) * 3 * u, Y = y - j * rowH; let k = cuts.length - 1; for (let c = 0; c < cuts.length; c++) if (X >= cuts[c]) k = c; if (X < cuts[0]) k = cuts.length - 1;
      const l = cuts[k], rr = k + 1 < cuts.length ? cuts[k + 1] : cuts[0] + size, xx = X < cuts[0] ? X + size : X, a = Math.min(xx - l, Y), b = Math.min(rr - xx, rowH - Y);
      const shade = a < 1.1 * u || b < 1.1 * u ? .38 : a < 2.3 * u ? 1.22 : b < 2.3 * u ? .78 : 1, t = clamp(big[i] * .7 + (fine[i] - .5) * .9 + tones[k] * .4 - .1);
      for (let c = 0; c < 3; c++) data[i * 4 + c] = Math.round(clamp(lerp(dark[c], light[c], t) * shade, 0, 255) / 12) * 12; data[i * 4 + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; TEX.push(t); return t;
}
const plain = ({ roughness, metalness, ...o }) => o;
export const lam = o => new THREE.MeshLambertMaterial({ flatShading: true, ...plain(o) });
// Teksturowanie afiniczne: bez korekcji perspektywy, jak na starej konsoli
export function affine(m) {
  m.onBeforeCompile = s => { s.uniforms.psxG = GRID;
    s.vertexShader = 'varying float vAff;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vAff=gl_Position.w; vMapUv*=vAff;');
    s.fragmentShader = 'varying float vAff;\n' + s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor*=texture2D(map,vMapUv/vAff);');
  }; m.customProgramCacheKey = () => 'affine'; return m;
}
// Material postaci; poswiata krawedzi sluzy tylko do wyroznienia elit
export function rimMat(opts, rim = 0, power = 2.2, strength = .12) {
  const m = lam(opts); m.userData.rim = { value: new THREE.Color(rim).multiplyScalar(strength) }; m.userData.pow = { value: power };
  m.onBeforeCompile = s => { s.uniforms.psxG = GRID; s.uniforms.rimC = m.userData.rim; s.uniforms.rimP = m.userData.pow; s.fragmentShader = 'uniform vec3 rimC;uniform float rimP;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += rimC*pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),rimP);'); };
  return m;
}
export const glow = (hex, k = 1, o = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(Math.min(k, 1.35)), ...o });
const blobGeo = new THREE.CircleGeometry(1, 9).rotateX(-Math.PI / 2), blobMat = new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .45, depthWrite: false });
export const blob = r => { const m = new THREE.Mesh(blobGeo, blobMat); m.scale.setScalar(r); m.position.y = .04; return m; };
