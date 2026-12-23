// Dzwieki liczone raz przy starcie jako probki 22 kHz / 12 bitow, potem odtwarzane w wariantach przez poglos hali.
// Kazdy ma kilka warstw: uderzenie, korpus, wybrzmienie i drobiny.
export const SR = 22050; const TAU = Math.PI * 2, R = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), N = () => Math.random() * 2 - 1;
const buf = s => new Float32Array(Math.ceil(s * SR)), dec = k => u => Math.exp(-u * k), hump = p => u => Math.sin(Math.PI * Math.min(1, u) ** p) ** 2;
const val = (f, u, t) => typeof f === 'function' ? f(u, t) : f;
// Szum przez filtr ze zmiennym strojeniem: lp / bp / hp
function hiss(b, t0, len, amp, freq, q = .8, type = 'bp', mod) {
  let lo = 0, bd = 0; const s = Math.floor(t0 * SR), n = Math.min(b.length - s, Math.floor(len * SR));
  for (let i = 0; i < n; i++) { const u = i / (len * SR), t = i / SR, f = 2 * Math.sin(Math.PI * Math.min(.16, val(freq, u, t) / SR / 2)); let hp = 0; for (let k = 0; k < 2; k++) { hp = N() - lo - bd / q; bd += f * hp; lo += f * bd; } const e = Math.min(1, i / 40) * Math.min(1, (n - i) / 120); b[s + i] += (type === 'lp' ? lo * 1.6 : type === 'hp' ? hp * .5 : bd) * val(amp, u, t) * e * (mod ? mod(t) : 1); }
}
// Drgajace cialo: suma gasnacych, lekko rozstrojonych tonow [czestotliwosc, sila, zanik w s]
function ring(b, t0, modes, k = 1) {
  const s = Math.floor(t0 * SR); for (const [f, a, d] of modes) { if (f > SR * .45) continue; const w = TAU * f / SR, c = 2 * Math.cos(w), g = Math.exp(-1 / (d * SR)), ph = R(TAU); let y1 = Math.sin(ph - w), y2 = Math.sin(ph - 2 * w), e = a * k; const n = Math.min(b.length - s, Math.floor(d * 7 * SR)); for (let i = 0; i < n; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; b[s + i] += y * e * Math.min(1, i / 24); e *= g; } }
}
function thump(b, t0, len, amp, f0, f1, k = 5) { let p = 0; const s = Math.floor(t0 * SR), n = Math.min(b.length - s, Math.floor(len * SR)); for (let i = 0; i < n; i++) { const u = i / n; p += TAU * (f1 + (f0 - f1) * Math.exp(-u * 9)) / SR; b[s + i] += Math.sin(p) * amp * Math.exp(-u * k) * Math.min(1, i / 30) * Math.min(1, (n - i) / 200); } }
const grains = (b, n, t0, t1, f) => { for (let i = 0; i < n; i++) f(t0 + (t1 - t0) * Math.random() ** 1.7, i); };
const wob = (rate, depth) => { let a = 1, z = 1, n = 0; return () => { if (--n <= 0) { n = SR / rate * R(.5, 1.5); z = 1 - Math.random() * depth; } return a += (z - a) * .012; }; };
function finish(b, peak = .9, drive = 1.4) { // nasycenie, wyrownanie glosnosci, 12 bitow
  let m = 0, dc = 0; for (let i = 0; i < b.length; i++) { dc += (b[i] - dc) * .004; b[i] -= dc; m = Math.max(m, Math.abs(b[i])); } if (!m) return b; const d = Math.tanh(drive), n = b.length;
  for (let i = 0; i < n; i++) b[i] = Math.round(Math.tanh(b[i] / m * drive) / d * peak * Math.min(1, (n - i) / 400) * 2047) / 2047; return b;
}
const STEEL = [1, 1.51, 2.32, 2.93, 3.85, 5.12, 6.71, 8.3], BELL = [[.5, .5, 1.7], [1, .75, 1.25], [1.19, .6, .95], [1.5, .3, .7], [2, .9, .8], [2.52, .28, .45], [2.67, .25, .4], [3.01, .4, .35], [4.17, .3, .22], [5.43, .22, .14], [6.8, .15, .09]];
const steel = (b, t, f, a, d) => ring(b, t, STEEL.map((r, i) => [f * r * R(.985, 1.015), a * R(.5, 1) / (1 + i * .3), d / (1 + i * .55)]));
const bell = (b, t, f, a, d = 1) => ring(b, t, BELL.flatMap(([r, v, l]) => [[f * r * .9988, v * a * .6, l * d], [f * r * 1.0014, v * a * .5, l * d * .93]]));
const debris = (b, n, t0, t1, a) => grains(b, n, t0, t1, t => { hiss(b, t, R(.012, .05), a * R(.3, 1), R(500, 2600), 2.5); ring(b, t, [[R(260, 900), a * R(.1, .4), R(.008, .025)]]); });

// Przepisy: [ile wariantow, funkcja]
export const MAKE = {
  step: [5, () => { const b = buf(.22); thump(b, 0, .09, .55, R(95, 125), 55, 6); hiss(b, 0, .05, dec(5), R(700, 1100), .7, 'lp'); hiss(b, R(.035, .055), .09, u => .35 * Math.exp(-u * 4), R(1500, 2300), 1.2); grains(b, 9, .01, .16, t => hiss(b, t, .008, R(.1, .4), R(2200, 4200), 2)); return finish(b, .8, 1.2); }],
  fire: [4, () => { const b = buf(.85), w = wob(26, .75); hiss(b, 0, .8, u => 1.5 * Math.min(1, u * 14) * Math.exp(-u * 4.2), u => 260 + 1000 * Math.exp(-((u - .13) ** 2) / .012) + 260 * (1 - u), .9, 'bp', w); hiss(b, 0, .6, u => 1.3 * Math.exp(-u * 3.5), 420, .7, 'lp', w); thump(b, 0, .2, .55, 170, 60); grains(b, 26, .02, .75, t => hiss(b, t, R(.003, .012), R(.15, .6), R(1500, 4200), 3)); return finish(b); }],
  boom: [4, () => { const b = buf(1.5); hiss(b, 0, .025, 2, 4200, .7, 'lp'); thump(b, 0, .75, 1.7, R(125, 155), R(33, 40), 4.5); hiss(b, 0, .9, u => 1.8 * Math.exp(-u * 5.5), u => 130 + 1900 * Math.exp(-u * 9), .7, 'lp'); hiss(b, .05, 1.35, u => .7 * Math.exp(-u * 3.4), u => 330 - 200 * u, .7, 'lp', wob(18, .7)); debris(b, 24, .12, 1.25, .5); return finish(b, .95, 2.4); }],
  ice: [4, () => { const b = buf(1.1); hiss(b, 0, .02, 1.6, 5000, .7, 'hp'); hiss(b, 0, .12, dec(6), u => 3800 - 2200 * u, 1.3); thump(b, 0, .16, .7, 210, 85); grains(b, 30, 0, .75, t => { const f = R(1500, 4300), a = R(.12, .5) * (1 - t * .8); ring(b, t, [[f, a, R(.02, .1)], [f * 1.47, a * .6, R(.015, .06)], [f * 2.09, a * .4, .025]]); hiss(b, t, .006, a * 1.2, 5200, 1.5); }); hiss(b, .03, 1, u => .16 * Math.exp(-u * 3), 5200, .8, 'hp'); return finish(b); }],
  frost: [3, () => { const b = buf(.6); hiss(b, 0, .5, u => hump(.5)(u) * .7, u => 1700 + 2400 * u, 1.4, 'bp', wob(45, .6)); grains(b, 11, .02, .35, t => ring(b, t, [[R(2100, 5200), R(.12, .4), R(.02, .07)]])); hiss(b, 0, .25, u => .4 * Math.exp(-u * 5), 500, .8); return finish(b, .8, 1.2); }],
  zap: [4, () => { const b = buf(1.1); let g = 1, n = 0; const arc = () => { if (--n <= 0) { n = SR / R(55, 230); g = Math.random() < .3 ? .05 : R(.4, 1.3); } return g *= .9965; }; hiss(b, 0, .02, 2.4, 5200, .7, 'hp'); hiss(b, 0, .34, u => 2.1 * Math.exp(-u * 3.4), u => 2700 - 1500 * u, 1, 'bp', arc); hiss(b, 0, .3, u => 1.8 * Math.exp(-u * 4), 800, .9, 'bp', arc); thump(b, 0, .13, .8, 240, 60); hiss(b, .05, 1, u => .75 * Math.exp(-u * 4), u => 420 - 270 * u, .7, 'lp', wob(14, .7)); grains(b, 8, .2, .7, t => hiss(b, t, R(.004, .02), R(.2, .7), R(2600, 5000), 2)); return finish(b, .9, 1.9); }],
  swing: [4, () => { const b = buf(.36), p = R(.7, .9); hiss(b, 0, .34, u => 1.5 * hump(p)(u), u => 260 + 1050 * hump(p)(u), 1.7); hiss(b, .02, .3, u => .5 * hump(p)(u), u => 1500 + 1700 * hump(p)(u), 1.1); hiss(b, 0, .3, u => .7 * hump(p)(u), 170, .8, 'lp'); return finish(b, .75, 1.1); }],
  clang: [5, () => { const b = buf(.95), f = R(330, 470); hiss(b, 0, .012, 1.8, 4800, .7, 'hp'); hiss(b, 0, .07, dec(6), 1500, .9); thump(b, 0, .13, 1.1, 190, 75); steel(b, 0, f, .55, .2); steel(b, .004, f * 1.73, .25, .1); grains(b, 6, .02, .22, t => ring(b, t, [[R(1900, 4600), R(.05, .2), R(.01, .035)]])); return finish(b, .85, 1.8); }],
  dash: [3, () => { const b = buf(.5); let p = 0; const flap = () => { p += R(24, 36) / SR; return .35 + .65 * Math.abs(Math.sin(p * Math.PI)); }; hiss(b, 0, .42, u => 1.4 * Math.min(1, u * 16) * Math.exp(-u * 3.6), u => 1500 - 1050 * u, 1, 'bp', flap); hiss(b, 0, .4, u => Math.exp(-u * 4), 260, .8, 'lp'); hiss(b, .1, .3, u => .4 * hump(.6)(u), 2700, 1.4, 'bp', flap); return finish(b, .8, 1.2); }],
  hurt: [4, () => { const b = buf(.55); thump(b, 0, .2, 1.5, R(120, 150), 48, 5); hiss(b, 0, .06, u => 3 * Math.exp(-u * 4), 1300, .8, 'lp'); hiss(b, .005, .12, u => 1.8 * Math.exp(-u * 5), 480, 1.2); steel(b, .012, R(520, 760), .1, .05); grains(b, 6, .03, .26, t => ring(b, t, [[R(900, 2600), R(.04, .16), R(.008, .03)]])); hiss(b, .1, .4, u => .16 * hump(.5)(u), 1100, 1.6); return finish(b, .9, 2); }],
  crush: [5, () => { const b = buf(.8); thump(b, 0, .2, 1, R(100, 150), 50); hiss(b, 0, .1, u => 1.4 * Math.exp(-u * 4), R(900, 1500), .8, 'lp'); debris(b, 20, .01, .6, .8); steel(b, R(.02, .08), R(260, 420), .12, .09); return finish(b, .8, 1.7); }],
  drop: [4, () => { const b = buf(.8); let t = 0, gap = R(.12, .17), a = 1; const f = R(620, 980); for (let i = 0; i < 5; i++) { steel(b, t, f * R(.97, 1.03), .5 * a, .08); hiss(b, t, .012, a, 3200, 1); thump(b, t, .05, .5 * a, 210, 110); t += gap; gap *= .62; a *= .55; } return finish(b, .7, 1.2); }],
  tick: [3, () => { const b = buf(.12); hiss(b, 0, .008, 1, 3000, 1); steel(b, 0, R(700, 860), .4, .02); thump(b, 0, .04, .7, 240, 130); return finish(b, .6, 1.2); }],
  chime: [1, () => { const b = buf(2.2); bell(b, 0, 523, .5, .5); hiss(b, 0, .02, .2, 4200, 1); return finish(b, .6, 1); }],
  bell: [2, () => { const b = buf(5.5); hiss(b, 0, .03, 1, 2600, .8); hiss(b, 0, .16, u => .7 * Math.exp(-u * 5), 420, 1); thump(b, 0, .2, .8, 150, 70); bell(b, .002, 196, .8, 1); return finish(b, .9, 1.5); }],
  drink: [2, () => { const b = buf(.9); hiss(b, 0, .02, .8, 2600, 2); for (let i = 0, t = .06; i < 6; i++, t += R(.08, .13)) { let p = 0; const s = Math.floor(t * SR), n = Math.floor(R(.05, .08) * SR), f = R(230, 330); for (let j = 0; j < n; j++) { const u = j / n; p += TAU * f * (1 + 1.3 * u * u) / SR; b[s + j] += Math.sin(p) * Math.sin(Math.PI * u) ** 1.5 * .7; } hiss(b, t, .05, .22, 800, 2); } ring(b, .02, [[1850, .12, .1], [2930, .08, .07]]); return finish(b, .7, 1.2); }],
  swell: [1, () => { const b = buf(2.4); hiss(b, 0, 2.3, u => 1.1 * Math.sin(Math.PI * u ** .45) ** 2, u => 300 + 2600 * u ** .5, 1.3, 'bp', wob(9, .4)); for (const f of [98, 147, 196, 294]) ring(b, .05, [[f * .997, .3, .7], [f * 1.004, .3, .75]]); return finish(b, .7, 1.2); }],
  lava: [1, () => { // petla: koniec przechodzi plynnie w poczatek
    const L = 9, X = 1.5, b = buf(L + X); hiss(b, 0, L + X, .9, (u, t) => 95 + 35 * Math.sin(t * .9), .8, 'lp'); hiss(b, 0, L + X, .16, (u, t) => 340 + 130 * Math.sin(t * .63 + 1), .9, 'bp', wob(5, .8)); grains(b, 26, .1, L + X - .4, () => { const t = R(.1, L + X - .4); thump(b, t, R(.06, .16), R(.1, .35), R(90, 190), R(45, 80), 3); hiss(b, t, .03, R(.05, .15), R(500, 1100), 2); });
    const n = Math.floor(L * SR), x = Math.floor(X * SR), o = b.slice(0, n); for (let i = 0; i < x; i++) { const u = i / x; o[i] = b[i] * Math.sqrt(u) + b[n + i] * Math.sqrt(1 - u); } let m = 0; for (const v of o) m = Math.max(m, Math.abs(v)); for (let i = 0; i < n; i++) o[i] = Math.round(o[i] / m * .8 * 2047) / 2047; return o; }],
};
const VOL = { tick: .4, step: .36, fire: .6, boom: .8, ice: .5, frost: .42, zap: .75, swing: .5, clang: .9, dash: .5, hurt: .85, crush: .45, drop: .4, chime: .32, bell: .62, drink: .5, swell: .4 }, GAP = { boom: .06, zap: .055, ice: .06, clang: .045, crush: .05, fire: .05 }, WET = { step: .12, bell: .6, boom: .45, chime: .6, swell: .5, drink: .12 };

export class Sound {
  constructor() { this.on = true; this.vol = 60; this.raw = {}; this.b = {}; this.last = {}; this.v = 0; this.todo = Object.keys(MAKE).flatMap(k => Array.from({ length: MAKE[k][0] }, () => k)); setTimeout(() => this.bake(), 200); }
  bake() { // po kawalku, zeby nie przyciac gry
    const t = performance.now(); while (this.todo.length && performance.now() - t < 6) { const k = this.todo.shift(); (this.raw[k] = this.raw[k] || []).push(MAKE[k][1]()); if (this.c) this.load(k); } if (this.todo.length) setTimeout(() => this.bake(), 12);
  }
  load(k) { const l = this.b[k] = this.b[k] || []; for (let i = l.length; i < this.raw[k].length; i++) { const d = this.raw[k][i], a = this.c.createBuffer(1, d.length, SR); a.copyToChannel(d, 0); l.push(a); } if (k === 'lava' && !this.amb) { const s = this.amb = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = l[0]; s.loop = true; g.gain.value = 0; g.gain.linearRampToValueAtTime(.26, this.c.currentTime + 3); s.connect(g).connect(this.out); s.start(); } }
  start(ctx) {
    if (this.c) { if (this.c.state === 'suspended') this.c.resume(); return; }
    try {
      const c = this.c = ctx || new AudioContext(), z = c.createDynamicsCompressor(), h = c.createConvolver(), f = c.createBiquadFilter(), n = Math.floor(1.9 * c.sampleRate), ir = c.createBuffer(2, n, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate; lp += (N() - lp) * (.55 * Math.exp(-t * 2) + .08); d[i] = t < .018 ? 0 : lp * Math.exp(-t * 3.4); } for (const [t, a] of [[.021, .9], [.034, .7], [.053, .55], [.079, .4]]) d[Math.floor((t + ch * .004) * c.sampleRate)] += a; }
      h.buffer = ir; f.type = 'lowpass'; f.frequency.value = 4200; z.threshold.value = -16; z.ratio.value = 5; z.attack.value = .004; z.release.value = .18;
      this.out = c.createGain(); this.out.gain.value = this.gain; this.wet = c.createGain(); this.wet.gain.value = .8; this.wet.connect(h).connect(f).connect(z); this.mix = c.createGain(); this.mix.connect(z); z.connect(this.out).connect(c.destination); for (const k in this.raw) this.load(k);
    } catch { this.c = null; }
  }
  get gain() { return this.on ? 1.2 * (this.vol / 100) ** 2 : 0; } // kwadrat, bo tak slyszy ucho
  volume(v) { this.vol = v; this.on = true; if (this.c) this.out.gain.value = this.gain; }
  toggle() { this.on = !this.on; if (this.c) this.out.gain.value = this.gain; return this.on; }
  play(k, vol = 1, rate = 1, at = 0) {
    const c = this.c, l = this.b[k]; if (!c || !l?.length) return; const t = c.currentTime + at; if (!at && (t - (this.last[k] ?? -1) < (GAP[k] || .03) || this.v > 26)) return; if (!at) this.last[k] = t;
    const s = c.createBufferSource(), g = c.createGain(), w = c.createGain(), p = c.createStereoPanner(); let i = Math.floor(R(l.length)); if (l.length > 1 && i === this['i' + k]) i = (i + 1) % l.length; this['i' + k] = i;
    s.buffer = l[i]; s.playbackRate.value = rate * (k === 'bell' || k === 'chime' ? 1 : R(.94, 1.06)); g.gain.value = VOL[k] * vol * R(.88, 1); w.gain.value = WET[k] ?? .3; p.pan.value = k === 'bell' || k === 'swell' ? 0 : R(-.22, .22); s.connect(g).connect(p); p.connect(this.mix); p.connect(w).connect(this.wet); this.v++; s.onended = () => this.v--; s.start(t);
  }
  step(n = 1, heavy) { this.play('step', (.55 + n * .4) * (heavy ? 1.35 : 1), heavy ? .8 : 1.08); }
  fire() { this.play('fire'); }
  boom() { this.play('boom'); }
  ice() { this.play('ice'); }
  frost() { this.play('frost'); }
  zap() { this.play('zap'); }
  swing(k = 1) { this.play('swing', 1, .55 + k * .45); }
  clang(k = 1) { this.play('clang', 1, .45 + k * .55); }
  dash() { this.play('dash'); }
  hurt() { this.play('hurt'); }
  crush(big) { this.play('crush', big ? 1.5 : 1, big ? .6 : 1); }
  tick() { this.play('tick'); }
  drink() { this.play('drink'); }
  cast(el) { el === 'zimno' ? this.frost() : el === 'burza' ? this.zap() : el === 'fizyczne' ? this.swing(.8) : this.fire(); }
  loot(r) { this.play('drop', 1, [1, 1.05, 1, .85, .92][r] || 1); if (r) [[7], [0, 7], [0, 7, 12, 16], [0, 4, 9, 14]][Math.min(r, 4) - 1].forEach((n, i) => this.play('chime', .5 + r * .12, 2 ** (n / 12), .06 + i * .1)); }
  level() { this.play('swell'); this.play('bell', .4, 1.5, .02); [0, 5, 9, 12].forEach((n, i) => this.play('chime', .9, .75 * 2 ** (n / 12), .1 + i * .13)); }
  bell(p = 1) { this.play('bell', p < .6 ? 1.25 : 1, p); }
}
