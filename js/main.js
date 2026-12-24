import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, damp, rnd, TAU, GRID, smoothTex } from './util.js';
import { initWorldMaterials } from './world.js';
import { buildArena } from './arena.js';
import { stageKill, buildStage, arenaStage, dropStage, updateStage, nearGate, bossOf } from './stage.js';
import { makeItem } from './items.js';
import { Hero } from './hero.js';
import { Fx } from './fx.js';
import { Sound } from './sound.js';
import { BOONS, GOALS, REWARDS, dustFor } from './data.js';
import { KEYS } from './graph.js';
import { G, S, save as saveHero, recalc, mod, need, cls, openSlot, closeSlot } from './state.js';
import { TYPES, spawn, updateMonsters, clearMonsters, danger, hurt } from './monsters.js';
import { cast, doDash, updateSkills, clearSkills, event, cds, dash, load } from './skills.js';
import { rollDrops, sweep, updateLoot, clearLoot, take, takeNear, drops, dropItem, BAG } from './loot.js';
import { itemModel } from './models.js';
import { dress } from './outfit.js';
import { root as auraRoot, wearAura, tickAura } from './aura.js';
import { editorKey } from './editor.js';
import { ui } from './ui.js';

const $ = id => document.getElementById(id);
// Parametry ruchu: domyslne wartosci, zakres suwaka, opis
const TUNE = {
  zoom: [16, 9, 32, .5, 'Oddalenie kamery'],
  speed: [6.4, 3, 11, .1, 'Prędkość biegu'], accel: [42, 8, 120, 1, 'Rozpędzanie'], decel: [50, 8, 140, 1, 'Hamowanie'], turn: [15, 4, 35, .5, 'Szybkość obrotu'],
  castMove: [.72, 0, 1, .02, 'Bieg podczas rzutu'], castRate: [.42, .18, .9, .02, 'Odstęp między rzutami'], ball: [17, 8, 32, .5, 'Prędkość kuli'],
  dash: [5.2, 2, 10, .1, 'Długość zrywu'], camLag: [7, 2, 25, .5, 'Sztywność kamery'], lead: [.17, 0, .5, .01, 'Wyprzedzanie kamery'], peek: [.09, 0, .25, .01, 'Kamera za kursorem'],
};
const KEY = 'pekniety-dzwon-ruch', P = {};
for (const k in TUNE) P[k] = TUNE[k][0];
try { const s = JSON.parse(localStorage.getItem(KEY)); for (const k in TUNE) if (Number.isFinite(s?.[k])) P[k] = clamp(s[k], TUNE[k][1], TUNE[k][2]); } catch { /* brak zapisu */ }

// Obraz: domyslny wybor, nazwa, opis, mozliwosci. Osobny klucz zapisu, zeby dawna niska rozdzielczosc nie wrocila
const GFX = {
  pix: [2, 'Pikseloza', 'Wielkość pikseli na ekranie.', [['Mocna', 240], ['Średnia', 360], ['Lekka', 540], ['Brak', 0]]],
  edge: [1, 'Wygładzanie krawędzi', 'Usuwa schodki z krawędzi postaci i kamieni.', [['Nie', 0], ['Tak', 4]]],
  tex: [0, 'Tekstury', 'Ostre jak na starej konsoli albo rozmyte.', [['Ostre', 0], ['Miękkie', 1]]],
  jit: [1, 'Drżenie krawędzi', 'Modele lekko drżą w ruchu, jak na PS1.', [['Brak', 4000], ['Lekkie', 400], ['Mocne', 240]]],
  dit: [1, 'Ziarno kolorów', 'Mniej barw i kropkowane przejścia.', [['Brak', 255], ['Lekkie', 40], ['Mocne', 22]]],
};
const GKEY = 'pekniety-dzwon-obraz', gfx = {}, opt = k => GFX[k][3][gfx[k]][1]; for (const k in GFX) gfx[k] = GFX[k][0];
try { const s = JSON.parse(localStorage.getItem(GKEY)); for (const k in GFX) if (GFX[k][3][s?.[k]]) gfx[k] = s[k]; } catch { /* brak zapisu */ }

const renderer = new THREE.WebGLRenderer({ canvas: $('view'), powerPreference: 'high-performance', antialias: false });
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x120f12); scene.fog = new THREE.Fog(0x120f12, 16, 44);
const camera = new THREE.PerspectiveCamera(36, 1, 1, 140);
const hemi = new THREE.HemisphereLight(0xb8ccd0, 0x8a4a2a, 1.7), flame = new THREE.Color(0xff8a3c); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe8d0, 2.6); sun.position.set(9, 16, 5); scene.add(sun);
const torchLights = Array.from({ length: 5 }, () => { const l = new THREE.PointLight(0xff8a40, 0, 13, 1.5); scene.add(l); return l; });
initWorldMaterials();
const first = buildArena(scene); arenaStage(first.world, first.stash, first.bells); const fx = new Fx(scene), snd = new Sound(); let hero = new Hero(scene); hero.z = 2;
// Obraz liczymy w obnizonej rozdzielczosci, z ograniczona paleta i ditheringiem 4x4
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }));
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, h: { value: 0 }, lv: { value: 40 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float h,lv;float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
  void main(){vec2 d=u-.5;float r=dot(d,d);vec3 c=texture2D(tDiffuse,u).rgb;c=mix(c*(1.-r*.6),vec3(.65,.04,.02),clamp(h*r*2.2,0.,.8));
  float m=b2(gl_FragCoord.xy*.5)*.25+b2(gl_FragCoord.xy);gl_FragColor=vec4(floor(c*lv+m*.9)/lv,1.);}` });
composer.addPass(new RenderPass(scene, camera)); composer.addPass(new OutputPass()); composer.addPass(grade);
function resize() { // piksel obrazu to zawsze cala liczba pikseli ekranu, wiec siatka jest rowna
  const w = innerWidth || 1, h = innerHeight || 1, dpr = Math.min(devicePixelRatio || 1, 2), k = opt('pix') ? Math.max(1, Math.round(h * dpr / opt('pix'))) : 1, H = Math.max(2, Math.round(h * dpr / k)), W = Math.max(2, Math.round(w * dpr / k)); renderer.setPixelRatio(1); renderer.setSize(W, H, false); composer.setPixelRatio(1); composer.setSize(W, H);
  camera.aspect = w / h; camera.fov = w < h ? 52 : 36; camera.updateProjectionMatrix(); fx.mat.uniforms.px.value = H / (2 * Math.tan(camera.fov * Math.PI / 360));
}
function applyGfx() {
  for (const t of [composer.renderTarget1, composer.renderTarget2]) if (t.samples !== opt('edge')) { t.samples = opt('edge'); t.dispose(); }
  smoothTex(!!opt('tex')); GRID.value.set(opt('jit'), opt('jit') * 9 / 16); grade.uniforms.lv.value = opt('dit'); resize();
}
addEventListener('resize', resize); applyGfx();

// Sterowanie
const keys = new Set(), mouse = new THREE.Vector2(0, .2), ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), aim = new THREE.Vector3();
let moveHeld = false, fireHeld = false, goal = null, zoomNow = P.zoom, shake = 0, dashWant = 0;
const point = e => mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
$('view').addEventListener('pointerdown', e => { snd.start(); if (ui.open) return; point(e); try { $('view').setPointerCapture(e.pointerId); } catch { /* nieaktywny wskaznik */ } if (e.button === 2) fireHeld = true; else if (e.button === 0) { moveHeld = true; updateAim(); fx.ring(aim.x, aim.z, .55, .4, 0x7fe0cc, 1); } });
addEventListener('pointermove', point);
addEventListener('pointerup', e => { if (e.button === 2) fireHeld = false; if (e.button === 0) moveHeld = false; });
const release = () => { keys.clear(); moveHeld = fireHeld = false; goal = null; };
addEventListener('pointercancel', release); addEventListener('blur', release);
addEventListener('contextmenu', e => { if (!e.target.matches?.('textarea,input')) e.preventDefault(); });
$('view').addEventListener('wheel', e => { P.zoom = clamp(P.zoom + Math.sign(e.deltaY) * 1.5, TUNE.zoom[1], TUNE.zoom[2]); show(); save(); e.preventDefault(); }, { passive: false });
addEventListener('keydown', e => {
  const c = e.code; if (e.target.matches?.('textarea')) return; if (ui.open === 'tree' && editorKey(e)) return;
  if (e.target.matches?.('input') && c !== 'Escape' || e.ctrlKey || e.metaKey || ui.open === 'menu') return; snd.start();
  if (c === 'Escape' && !e.repeat) { if (ui.open === 'boon' || ui.open === 'end') return; if (ui.open === 'opts') ui.back(); else ui.show(ui.open ? null : 'pause'); return; }
  if (ui.open === 'opts') return; if (ui.open) { const d = /^Digit([123])$/.exec(c); if (ui.open === 'boon' && d && !e.repeat) ui.pickBoon(d[1] - 1); if (c === 'KeyK' && !e.repeat) ui.toggle('tree'); if (c === 'KeyI' && !e.repeat) ui.toggle('inv'); return; }
  if (/^Arrow|Space/.test(c)) e.preventDefault(); if (e.repeat) return; keys.add(c);
  if (c === 'Space') dashWant = .14; if (c === 'Digit1') G.flask(); if (c === 'KeyF') { if (S.bag.length < BAG && drops.some(d => Math.hypot(d.tx - hero.x, d.tz - hero.z) < 4.5)) takeNear(); else if (Math.hypot(G.stash.x - hero.x, G.stash.z - hero.z) < 3) ui.show('chest'); } if (c === 'KeyG') G.next(); if (c === 'KeyK') ui.toggle('tree'); if (c === 'KeyI') ui.toggle('inv');
  if (c === 'KeyM') ui.say(snd.toggle() ? 'Dźwięk włączony' : 'Dźwięk wyłączony');
});
addEventListener('keyup', e => keys.delete(e.code));
function updateAim() { ray.setFromCamera(mouse, camera); ray.ray.intersectPlane(ground, aim); }

// Panel ustawien: obraz i ruch
const showGfx = () => { $('gfx').innerHTML = Object.entries(GFX).map(([k, [, n, d, l]]) => `<div class="opt" role="group" aria-label="${n}"><div><b>${n}</b><small>${d}</small></div><div class="seg">${l.map(([t], i) => `<button data-k="${k}" data-i="${i}" aria-pressed="${gfx[k] === i}">${t}</button>`).join('')}</div></div>`).join(''); };
$('gfx').onclick = e => { const b = e.target.closest('button'); if (!b) return; const { k, i } = b.dataset; gfx[k] = +i; try { localStorage.setItem(GKEY, JSON.stringify(gfx)); } catch { /* bez zapisu */ } applyGfx(); showGfx(); $('gfx').querySelector(`[data-k="${k}"][data-i="${i}"]`).focus(); };
$('greset').onclick = () => { for (const k in GFX) gfx[k] = GFX[k][0]; try { localStorage.removeItem(GKEY); } catch { /* bez zapisu */ } applyGfx(); showGfx(); }; showGfx();
const VKEY = 'pekniety-dzwon-dzwiek', vol = v => { snd.volume(v); $('vol').value = v; $('ovol').textContent = v + '%'; };
{ let v = null; try { v = JSON.parse(localStorage.getItem(VKEY)); } catch { /* brak zapisu */ } vol(Number.isFinite(v) ? clamp(v, 0, 100) : 60); }
$('vol').oninput = e => { snd.start(); vol(+e.target.value); try { localStorage.setItem(VKEY, String(snd.vol)); } catch { /* bez zapisu */ } }; $('vol').onchange = () => { snd.loot(2); };
for (const b of document.querySelectorAll('[data-tab]')) b.onclick = () => { for (const q of document.querySelectorAll('[data-tab]')) { q.setAttribute('aria-pressed', q === b); $(q.dataset.tab).hidden = q !== b; } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch { /* bez zapisu */ } };
$('rows').innerHTML = Object.entries(TUNE).map(([k, [, a, b, s, l]]) => `<label for="t-${k}">${l}<output id="o-${k}"></output><input id="t-${k}" type="range" min="${a}" max="${b}" step="${s}"></label>`).join('');
const show = () => { for (const k in TUNE) { $('t-' + k).value = P[k]; $('o-' + k).textContent = String(P[k]).replace('.', ','); } };
for (const k in TUNE) $('t-' + k).addEventListener('input', e => { P[k] = +e.target.value; show(); save(); });
$('reset').onclick = () => { for (const k in TUNE) P[k] = TUNE[k][0]; show(); save(); };
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(JSON.stringify(P, null, 2)); $('copy').textContent = 'Skopiowano'; } catch { $('copy').textContent = 'Nie udało się'; } setTimeout(() => $('copy').textContent = 'Kopiuj wartości', 1400); };
show();

const wish = { x: 0, z: 0 }, focus = new THREE.Vector3(0, 0, 0), R2 = Math.SQRT1_2, IDLE = () => ({ wave: 0, state: 'idle', queue: [], boons: [], kills: 0, time: 0, t: 0 });
Object.assign(G, { stash: first.stash, hero, fx, snd, scene, camera, P, aim, wish, ui, paused: false, shake: v => { shake = Math.max(shake, v); }, goal: g => { goal = g; }, press: s => { snd.start(); if (s === 'dash') dashWant = .14; else cast(s); } });
G.run = IDLE(); recalc();
// Caly ekwipunek jest widoczny na postaci
G.gear = () => { const w = S.cls === 'war', it = S.eq.wand || { kind: w ? 'sword' : 'wand', tier: 0, rar: 0 }, m = itemModel(it, w), o = S.eq.off && itemModel(S.eq.off, w); m.userData.kind = it.kind; if (o) o.userData.kind = S.eq.off.kind; G.hero.equip(m, o); dress(G.hero, S.eq); wearAura(ui.open === 'inv'); };
G.gear();
const store = () => { const r = G.run; S.run = r.wave ? { wave: r.wave, seed: r.seed, goal: r.goal, trials: r.trials, reward: r.reward, gift: r.gift, done: r.done, kills: r.kills, time: r.time, flask: G.vit.flask, boons: r.boons.map(b => b[0]) } : null; saveHero(); };
function wipe() { clearMonsters(); clearSkills(); clearLoot(); fx.clear(); G.jobs.length = 0; release(); dashWant = 0; }
function newHero() { hero.dispose(); hero = G.hero = new Hero(scene, S.cls === 'war'); hero.z = 2; G.gear(); }
G.start = (i, c) => { // nowa postac albo zapis z wybranego miejsca
  snd.start(); wipe(); openSlot(i, c); const s = S.run; G.run = IDLE(); if (s) Object.assign(G.run, { wave: s.wave, goal: s.goal, trials: s.trials, reward: s.reward, gift: s.gift, done: s.done, seed: s.seed, kills: s.kills, time: s.time, boons: s.boons.map(n => BOONS.find(b => b[0] === n)) }); G.vit = null; recalc(); if (s) G.vit.flask = s.flask; newHero(); ui.show(null); $('hint').classList.remove('gone'); setTimeout(() => $('hint').classList.add('gone'), 16000); if (s) { if (s.wave % 5 === 0) G.run.goal = 'boss'; else if (s.goal === 'boss') G.run.goal = 'przebij'; loadStage(s.done); } else startStage();
};
G.toMenu = () => { if (G.run.done) sweep(); closeSlot(); wipe(); G.run = IDLE(); G.vit.life = G.vit.maxLife; backdrop(); ui.show('menu'); };
// Nowa plansza: stara znika, bohater staje w sali startowej
function light(t) { scene.background.set(t.fog); scene.fog.color.set(t.fog); sun.color.set(t.sun); hemi.color.set(t.sky); hemi.groundColor.set(t.ground); for (const l of torchLights) l.color.set(t.fire); flame.set(t.fire); }
function place() { hero.x = 0; hero.z = 2; hero.vx = hero.vz = 0; hero.bInit = false; hero.cape.first = true; focus.set(0, 0, 0); ui.sweepLabels(); }
function loadStage(done) {
  dropStage(G.level); wipe(); const r = G.run, L = buildStage(scene, r.wave, r.seed, { goal: r.goal, trials: r.trials }, done); G.stash = L.stash; light(L.world.theme); place(); G.world.updateFlow(0, 2); G.world.reveal(0, 2); flowT = 0; r.state = done ? 'clear' : 'play'; G.vit.safe = 1.2;
  const boss = r.goal === 'boss'; ui.say(done ? 'Wybierz bramę' : boss ? TYPES[bossOf(r.wave)].n : `Plansza ${r.wave}: ${GOALS[r.goal].n}`, true); if (done) $('say').classList.add('low'); if (boss && !done) snd.bell(.4);
}
function backdrop() { dropStage(G.level); const a = buildArena(scene); arenaStage(a.world, a.stash, a.bells); G.stash = a.stash; light(a.world.theme); place(); }
function startStage(o = { goal: 'przebij', trials: [], reward: null }) {
  const r = G.run; sweep(); r.wave++; Object.assign(r, { goal: o.goal, trials: o.trials, reward: o.reward, seed: Math.floor(Math.random() * 4e9), done: false, gift: false }); G.vit.life = Math.min(G.vit.maxLife, G.vit.life + G.vit.maxLife * .25); store(); loadStage(false);
}
// Cel osiagniety albo stracony: nagroda i otwarte bramy
G.done = ok => {
  const r = G.run; r.state = 'clear'; r.done = true; S.best = Math.max(S.best, r.wave); snd.bell(.7); let t = ok ? r.goal === 'boss' ? 'Boss pokonany' : 'Cel osiągnięty' : r.goal === 'dzwon' ? 'Dzwon rozbity, nagroda przepadła' : r.goal === 'wozek' ? 'Wózek rozbity, nagroda przepadła' : 'Skarbnik uciekł, nagroda przepadła';
  if (ok && r.reward) {
    const n = r.trials.length, lvl = r.wave + Math.floor(S.lvl / 3); t += `: ${REWARDS[r.reward].toLowerCase()}`;
    if (r.reward === 'pyl') { const d = dustFor(r.wave, n); S.dust += d; t += ` +${d}`; snd.loot(1); } if (r.reward === 'wezel') { S.pts++; snd.level(); } if (r.reward === 'dar') { r.gift = true; t += ' przy bramie'; }
    if (r.reward === 'rzadki' || r.reward === 'unikat') { const it = makeItem(S.cls, lvl, mod('mf') + n * 60, 2, r.reward === 'rzadki' ? 2 : Math.random() < .55 ? 3 : 4); dropItem(hero.x, hero.z, it); snd.loot(it.rar); }
  }
  ui.say(t, true); $('say').classList.add('low'); store();
};
G.enter = g => { if (!g || ui.open || G.run.state !== 'clear') return; const r = G.run, add = b => { r.boons.push(b); recalc(); }, on = () => ui.boons(b => { add(b); startStage(g); }); if (r.gift) ui.boons(b => { add(b); r.gift = false; on(); }, true); else on(); };
G.next = () => { const g = nearGate(G.level); if (g) G.enter(g); };
G.restart = () => { ui.show(null); wipe(); G.run = IDLE(); recalc(); Object.assign(G.vit, { life: G.vit.maxLife, mana: S.cls === 'war' ? 0 : G.vit.maxMana, shield: 0, safe: 1, haste: 0, flask: 3, charge: 0 }); startStage(); };
G.killed = e => {
  const r = G.run, v = G.vit; r.kills++; snd.crush(e.T.boss || e.T.still || e.type === 'brute'); if (r.state === 'play' && G.trial('wybuch') && !e.T.boss && !e.T.still && e.type !== 'bomb' && e.type !== 'swarm' && G.jobs.length < 40) danger(e.x, e.z, 2, .95, 9 * 1.1 ** (r.wave - 1)); rollDrops(e); stageKill(e); event('kill', { x: e.x, z: e.z }); G.heal(mod('leech')); v.charge += e.T.boss ? 2 : e.elite ? .4 : e.type === 'swarm' ? .015 : .055; while (v.charge >= 1) { v.charge--; if (v.flask < 3) v.flask++; } if (v.flask >= 3) v.charge = 0;
  S.xp += e.xp * (1 + mod('xp') / 100); let up = false;
  while (S.xp >= need()) { S.xp -= need(); S.lvl++; up = true; } // punkt za kazdy poziom
  if (up) { recalc(); v.life = v.maxLife; if (S.cls !== 'war') v.mana = v.maxMana; snd.level(); fx.ring(hero.x, hero.z, 4, .8, 0xffd080); ui.say(`Poziom ${S.lvl}. Masz punkt na węzły (K)`); for (let i = 0; i < 70; i++) { const a = rnd(TAU); fx.emit(hero.x + Math.cos(a), .1, hero.z + Math.sin(a), 0, rnd(2, 8), 0, 2.4, 1.6, .5, rnd(.5, 1.1), rnd(.1, .3)); } saveHero(); }
};
G.heal = n => { if (n && G.vit.life > 0) G.vit.life = Math.min(G.vit.maxLife, G.vit.life + n); };
G.flask = () => { const v = G.vit; if (v.flask < 1 || v.life <= 0 || v.life >= v.maxLife || G.paused) return; v.flask--; G.heal(v.maxLife * .45); v.mana = Math.min(v.maxMana, v.mana + v.maxMana * .3); snd.drink(); fx.ring(hero.x, hero.z, 1.8, .5, 0xff5060); event('flask'); };
let hurtFx = 0;
G.hit = (dmg, by) => {
  const v = G.vit; if (v.life <= 0 || v.safe > 0) return false; dmg *= 100 / (100 + mod('armor')); const a = Math.min(v.shield, dmg); v.shield -= a; dmg -= a; v.life -= dmg; v.safe = .12; hurtFx = Math.min(1.6, hurtFx + .4 + dmg / v.maxLife * 3); G.shake(.2); snd.hurt(); if (by && mod('thorns')) hurt(by, mod('thorns') + S.lvl, { color: '#c8d8a0' }); if (v.life > 0) event('hurt'); ui.number(hero.x, 2.2, hero.z, Math.max(1, Math.round(dmg)), false, '#ff5a4a');
  if (v.life <= 0) { v.life = 0; const r = G.run; r.state = 'dead'; S.best = Math.max(S.best, r.wave); S.run = null; saveHero(); for (let i = 0; i < 4; i++) G.later(i * .12, () => fx.explode(hero.x, 1, hero.z, .7)); G.later(1.3, () => ui.end(r)); }
};
function runStep(dt) {
  const r = G.run, v = G.vit; v.mana = Math.min(v.maxMana, v.mana + ((S.cls === 'war' ? 0 : 7 + mod('regen')) + (v.surgeT > 0 ? v.surge : 0)) * dt); v.surgeT -= dt; if (S.cls === 'war' && !G.enemies.some(e => !e.asleep)) v.mana = Math.max(0, v.mana - 3 * dt); v.safe -= dt; v.haste -= dt; v.shield = Math.max(0, v.shield - dt * 2);
  if (r.state === 'play') r.time += dt; updateStage(G.level, dt);
}
function input() {
  // Osie ekranu obrocone o 45 stopni wzgledem swiata
  const r = (keys.has('KeyD') || keys.has('ArrowRight')) - (keys.has('KeyA') || keys.has('ArrowLeft')), u = (keys.has('KeyW') || keys.has('ArrowUp')) - (keys.has('KeyS') || keys.has('ArrowDown'));
  wish.x = wish.z = 0; if (G.vit.life <= 0 || ui.open === 'menu') return;
  if (r || u) { goal = null; const l = Math.hypot(r, u); wish.x = (r - u) * R2 / l; wish.z = (-r - u) * R2 / l; return; }
  if (moveHeld) goal = { x: aim.x, z: aim.z, t: 0, d: 1e9 };
  if (!goal) return;
  const dx = goal.x - hero.x, dz = goal.z - hero.z, d = Math.hypot(dx, dz);
  if (goal.drop && d < 1.3) { if (drops.includes(goal.drop)) take(goal.drop); goal = null; return; }
  if (goal.gate && d < 2.2) { const g = goal.gate; goal = null; G.enter(g); return; }
  if (goal.stash && d < 1.7) { goal = null; ui.show('chest'); return; }
  if (d < .12) { goal = null; return; }
  const k = Math.min(1, Math.sqrt(2 * P.decel * .8 * d) / P.speed); wish.x = dx / d * k; wish.z = dz / d * k; // wyhamuj dokladnie w punkcie
}
const Q = {}; let flowT = 0;
function update(dt) {
  updateAim(); hero.aim = Math.atan2(aim.x - hero.x, aim.z - hero.z); G.time += dt;
  Object.assign(Q, P); Q.speed = P.speed * (1 + (mod('ms') + (G.vit.haste > 0 ? mod('dash.haste') : 0)) / 100);
  input(); if (dashWant > 0) { dashWant -= dt; if (doDash()) dashWant = 0; }
  const n = Math.ceil(dt * 120); for (let i = 0; i < n; i++) { input(); hero.physics(dt / n, wish, G.world, Q); }
  if (goal && !moveHeld) { goal.t += dt; if (goal.t > .3) { const d = Math.hypot(goal.x - hero.x, goal.z - hero.z); if (d > goal.d - .15) goal = null; else { goal.t = 0; goal.d = d; } } }
  if (ui.open !== 'menu') { if (fireHeld) cast('ppm'); for (const k in KEYS) if (keys.has(k)) cast(k); }
  hero.animate(dt, P, (x, z, k) => { snd.step(k, hero.war); for (let i = 0; i < 4; i++) fx.emit(x, .06, z, rnd(-1, 1), rnd(.2, .9), rnd(-1, 1), .1, .12, .11, rnd(.25, .5), rnd(.2, .45), .4); });
  hero.show(G.vit.life > 0); if ((flowT -= dt) < 0) { flowT = .25; G.world.updateFlow(hero.x, hero.z); G.world.reveal(hero.x, hero.z); }
  tickAura(dt); updateSkills(dt); updateMonsters(dt); runStep(dt);
  const due = G.jobs.filter(j => (j.t -= dt) <= 0); if (due.length) { G.jobs = G.jobs.filter(j => j.t > 0); for (const j of due) j.f(); }
  const world = G.world; for (const b of G.bells) { b.vx += (-b.ax * 26 - b.vx * .9) * dt; b.vz += (-b.az * 26 - b.vz * .9) * dt; b.ax += b.vx * dt * .35; b.az += b.vz * dt * .35; b.sw.rotation.set(-(b.ax * R2 + b.az * R2), 0, b.ax * R2 - b.az * R2); }
  if (Math.random() < dt * 22) fx.emit(hero.x + rnd(-15, 15), rnd(-3, 1), hero.z + rnd(-15, 15), rnd(-.6, .6), rnd(.8, 2.4), rnd(-.6, .6), flame.r * 2, flame.g * 2, flame.b * 2, rnd(2, 4), rnd(.06, .14), .15);
  for (const t of world.torches) if (Math.random() < dt * 28) fx.emit(t.x + rnd(-.2, .2), 1.2, t.z + rnd(-.2, .2), rnd(-.2, .2), rnd(.8, 2), rnd(-.2, .2), flame.r * 1.5, flame.g * rnd(1.4, 2.2), flame.b * 1.5, rnd(.35, .8), rnd(.25, .6), 1);
  world.torches.sort((a, b) => Math.hypot(a.x - hero.x, a.z - hero.z) - Math.hypot(b.x - hero.x, b.z - hero.z));
  torchLights.forEach((l, i) => { const t = world.torches[i]; if (!t) return; l.position.set(t.x, 1.9, t.z); l.intensity = 26 + Math.sin(fx.t * 11 + t.s) * 4 + Math.sin(fx.t * 23 + t.s * 2) * 3; });
  fx.update(dt); world.lava.material.uniforms.t.value = fx.t; world.lava.position.set(focus.x, -8, focus.z);
  const ax = clamp(aim.x - hero.x, -14, 14), az = clamp(aim.z - hero.z, -14, 14);
  focus.x = damp(focus.x, hero.x + hero.vx * P.lead + ax * P.peek, P.camLag, dt); focus.z = damp(focus.z, hero.z + hero.vz * P.lead + az * P.peek, P.camLag, dt);
  zoomNow = damp(zoomNow, P.zoom, 9, dt); shake = damp(shake, 0, 9, dt);
  camera.position.set(focus.x + zoomNow * .42, zoomNow * .8 + .8, focus.z + zoomNow * .42); camera.lookAt(focus.x, .8, focus.z);
  camera.position.x += Math.sin(fx.t * 71) * shake * .5; camera.position.y += Math.sin(fx.t * 93) * shake * .5; camera.updateMatrixWorld();
  scene.fog.near = zoomNow + 3; scene.fog.far = zoomNow * 1.4 + 22; hurtFx = damp(hurtFx, 0, 4, dt); grade.uniforms.h.value = hurtFx + (G.vit.life < G.vit.maxLife * .3 ? .35 + Math.sin(fx.t * 5) * .12 : 0);
}
for (let i = 0; i < 150; i++) hero.animate(1 / 60, P, () => {}); // uloz tkaniny przed pierwsza klatka
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const real = (now - last) / 1000; last = now; if (real <= 0) return;
  const dt = Math.min(real, .05); if (!G.paused) update(dt); updateLoot(G.paused ? 0 : dt); const stash = G.stash; stash.a = damp(stash.a, ui.open === 'chest' ? 1.7 : 0, 9, dt); stash.lid.rotation.x = -stash.a; ui.hud(G.paused ? 0 : dt); if (ui.open === 'inv') tickAura(dt, true); ui.look(dt, auraRoot); composer.render();
}
requestAnimationFrame(frame);
window.gra = { get hero() { return hero; }, get world() { return G.world; }, composer, renderer, mouse, camera, P, G, S, keys, startStage, loadStage, update, spawn, hurt, cast, cds, dash, ui, drops, take, dropItem, recalc, fx, load, gfx, applyGfx };
ui.show('menu');
