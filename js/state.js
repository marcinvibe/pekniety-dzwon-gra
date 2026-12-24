import { SKILLS, CLS, BOONS, GOALS, TRIALS, REWARDS, setLang } from './data.js';
import { starter, cleanGraph, UNODES } from './graph.js';
import { SLOTS, NAMED, cleanItem, setMods } from './items.js';
import { clamp } from './util.js';
// Wspolny kontekst gry; moduly dopisuja tu swoje funkcje
export const G = { time: 0, enemies: [], jobs: [], jam: {}, trial: k => !!G.level?.trials.includes(k), run: null, later(t, f) { G.jobs.push({ t, f }); } };
const KEY = 'pekniety-dzwon-zapisy', OLD = 'pekniety-dzwon-postac';
const fresh = cls => ({ cls, lvl: 1, xp: 0, graph: starter(cls), eq: {}, bag: [], stash: [], vault: [], found: [], nodes: {}, dust: 0, pts: 0, best: 0, run: null, at: 0 });
export const S = fresh('mage');
let slots = [null, null, null], cur = -1;
const int = (v, a, b) => Number.isFinite(v) ? Math.round(clamp(v, a, b)) : a;
export function clean(o) {
  if (!o || typeof o !== 'object' || !Number.isFinite(o.lvl)) return null;
  const c = fresh(CLS[o.cls] ? o.cls : 'mage'); c.lvl = int(o.lvl, 1, 999); c.xp = Math.max(0, +o.xp || 0); c.dust = int(o.dust, 0, 1e9); c.pts = int(o.pts, 0, 9999); c.best = int(o.best, 0, 9999); c.at = int(o.at, 0, 1e14);
  for (const k of UNODES) if (Number.isFinite(o.nodes?.[k]) && o.nodes[k] > 0) c.nodes[k] = int(o.nodes[k], 1, 99);
  c.graph = cleanGraph(o.graph, c.cls, c.nodes);
  for (const k in SLOTS) { const it = cleanItem(o.eq?.[k]); if (it && it.slot === k.replace('2', '')) c.eq[k] = it; }
  c.bag = (Array.isArray(o.bag) ? o.bag : []).map(cleanItem).filter(Boolean).slice(0, 30);
  c.stash = (Array.isArray(o.stash) ? o.stash : []).map(cleanItem).filter(Boolean).slice(0, 60);
  c.vault = (Array.isArray(o.vault) ? o.vault : []).map(cleanItem).filter((it, i, l) => it && it.rar > 2 && Object.hasOwn(NAMED, it.name) && l.findIndex(q => q?.name === it.name) === i); c.found = [...new Set(Array.isArray(o.found) ? o.found : [])].filter(n => typeof n === 'string' && Object.hasOwn(NAMED, n));
  if (o.run && Number.isFinite(o.run.wave)) c.run = { wave: int(o.run.wave, 1, 9999), seed: int(o.run.seed, 0, 4e9), kills: int(o.run.kills, 0, 1e9), time: Math.max(0, +o.run.time || 0), flask: int(o.run.flask, 0, 3), goal: Object.hasOwn(GOALS, o.run.goal || '') ? o.run.goal : 'przebij', trials: (Array.isArray(o.run.trials) ? o.run.trials : []).filter(k => Object.hasOwn(TRIALS, k)).slice(0, 4), reward: Object.hasOwn(REWARDS, o.run.reward || '') ? o.run.reward : null, gift: !!o.run.gift, done: !!o.run.done, boons: (Array.isArray(o.run.boons) ? o.run.boons : []).filter(n => BOONS.some(b => b[0] === n)) };
  return c;
}
try {
  const raw = localStorage.getItem(KEY); if (raw) slots = [0, 1, 2].map(i => clean(JSON.parse(raw).slots?.[i]));
  else slots[0] = clean(JSON.parse(localStorage.getItem(OLD))); // postac z poprzedniej wersji
} catch { /* brak zapisu */ }
const write = () => { try { localStorage.setItem(KEY, JSON.stringify({ v: 1, slots })); return true; } catch { return false; } };
export const allSlots = () => slots;
const scan = () => { for (const it of [...Object.values(S.eq), ...S.bag, ...S.stash, ...S.vault]) if (it?.rar > 2 && NAMED[it.name] && !S.found.includes(it.name)) S.found.push(it.name); };
export const save = () => { if (cur < 0) return false; scan(); S.at = Date.now(); slots[cur] = JSON.parse(JSON.stringify(S)); return write(); };
export function openSlot(i, cls) { cur = i; const c = slots[i] || fresh(cls); for (const k in S) delete S[k]; Object.assign(S, JSON.parse(JSON.stringify(c))); setLang(S.cls); G.vit = null; G.run = null; recalc(); save(); }
export const closeSlot = () => { save(); cur = -1; };
export const dropSlot = i => { slots[i] = null; write(); };
export const putSlot = (i, c) => { slots[i] = c; return write(); };
export const encode = o => btoa(Array.from(new TextEncoder().encode(JSON.stringify(o)), b => String.fromCharCode(b)).join(''));
export const decode = t => { try { return clean(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.trim()), c => c.charCodeAt(0))))); } catch { return null; } };

let M = {};
export const mod = k => M[k] || 0;
export const cls = () => CLS[S.cls];
export const points = () => S.lvl + S.pts - S.graph.nodes.reduce((a, n) => a + n.lv - 1, 0);
export function recalc() {
  M = {}; const add = (o, n = 1) => { for (const k in o) M[k] = (M[k] || 0) + o[k] * n; }, war = S.cls === 'war';
  if (war) add({ life: 45, armor: 20 });
  for (const k in S.eq) if (S.eq[k]) add(S.eq[k].mods);
  for (const b of setMods(S.eq)) add(b); for (const b of G.run?.boons || []) add(b[2]);
  const h = G.vit = G.vit || { life: 1, mana: 1, shield: 0, safe: 0, haste: 0, flask: 3, charge: 0 }, ol = h.maxLife, om = h.maxMana;
  h.maxLife = Math.max(20, 100 + S.lvl * (war ? 13 : 10) + mod('life')); h.maxMana = Math.max(30, (war ? 100 : 60 + S.lvl * 4) + mod('mana') * (war ? .5 : 1));
  h.life = clamp(ol ? h.life + Math.max(0, h.maxLife - ol) : h.maxLife, 0, h.maxLife); h.mana = clamp(om ? h.mana : war ? 0 : h.maxMana, 0, h.maxMana);
  G.gear?.(); G.compile?.();
}
export const need = () => Math.round(32 * S.lvl ** 1.4);
export const power = () => 10 + S.lvl * 1.4 + mod('flat');
export const speed = () => Math.max(.3, 1 + mod('cast') / 100);
export { SKILLS };
