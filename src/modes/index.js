// Runs a game mode inside a race. One machine decides (the host, or the only player); everybody else applies what it says.
// All a mode knows is plain data in S, so the whole of it fits in one small message: a late, lost or doubled one can do no harm.
import { PLAIN } from '../race.js';
import hotPotato from './hotPotato.js';
import lastEngine from './lastEngine.js';
import infection from './infection.js';
import juggernaut from './juggernaut.js';
import elimination from './elimination.js';
import chaosRoulette from './chaosRoulette.js';
import grandPrix from './grandPrix.js';
import copsAndRunners from './copsAndRunners.js';
import { classic } from './classic.js';

export const MODES = [classic, hotPotato, lastEngine, infection, juggernaut, elimination, chaosRoulette, grandPrix, copsAndRunners];
export const modeOf = id => MODES.find(m => m.id === id) || classic;
const { hypot, abs, sin, cos, max, min } = Math, int = Number.isInteger;

export class Mode {
  /** o = { id, host, match, opt: { time, turn, ... } } */
  constructor(race, o) {
    this.race = race; this.def = modeOf(o.id); this.host = o.host !== false; this.match = o.match || 0; this.opt = { time: 1, turn: 0, ...o.opt };
    this.S = { t: 0, dead: [], over: null, n: {} }; this.seq = 0; this.pairs = new Map(); this.sendT = 0; this.rand = o.rand || Math.random;
    for (const c of race.cars) this.S.n[c.id] = { ...this.def.stats }; this.def.init?.(this); this.refresh();
  }
  get(id) { return this.race.get(id); }
  get alive() { return this.race.cars.filter(c => !this.S.dead.includes(c.id)); }
  pick(l) { return l[Math.floor(this.rand() * l.length)]; }
  dist(a, b) { return hypot(a.x - b.x, a.z - b.z); }
  closest(c, l) { let b = null, d = 1e9; for (const o of l) { const q = this.dist(c, o); if (o !== c && q < d) { d = q; b = o; } } return b; }
  /** Decide something: do it here and tell the others. Only the host ever gets past the first line. */
  act(k, d = {}) { if (!this.host || this.S.over && k !== 'end') return; this.apply(k, d); this.race.send({ k: 'md', id: 0, m: this.match, n: ++this.seq, a: k, d }); }
  apply(k, d) {
    if (k === 'end') { if (this.S.over) return; this.S.over = { win: d.win, why: d.why, team: d.team || '', at: this.S.t }; } else if (k === 'dead') { if (this.S.dead.includes(d.id)) return; this.S.dead.push(d.id); this.def.does?.dead?.(this, d); } else if (Object.hasOwn(this.def.does || {}, k)) this.def.does[k](this, d); else return;
    this.refresh(); this.race.emit('mode', this.get(d.id) || this.race.cars[0], { k, ...d });
  }
  /** A message from the host. Old, doubled or foreign ones (another match) are dropped. */
  heard(e) {
    if (this.host || !e || e.m !== this.match || !int(e.n) || e.n <= this.seq) return false; this.seq = e.n; if (e.s) { this.sync(e.s); return true; } if (typeof e.a === 'string' && e.d && typeof e.d === 'object') this.apply(e.a, e.d); return true;
  }
  sync(s) { if (!Number.isFinite(s.t) || !Array.isArray(s.dead)) return; const t = this.S.t, was = this.S.over; this.S = { ...this.S, ...s, t: abs(s.t - t) > .2 ? s.t : t }; this.refresh(); if (!was && this.S.over) this.race.emit('mode', this.race.cars[0], { k: 'end', ...this.S.over }); }
  /** Put on every car what the state says about it. */
  refresh() { for (const c of this.race.cars) { const m = this.S.over ? PLAIN : { ...PLAIN, ...this.def.mods?.(this, c) }, heavy = m.mass !== c.mod.mass; c.mod = m; c.team = this.def.team?.(this, c) || ''; c.gone = this.S.dead.includes(c.id) && this.def.leaves !== false; if (heavy) this.race.mass(c); } }
  step(dt) {
    const S = this.S; S.t += dt; if (this.host && !S.over) { this.touches(dt); this.def.step?.(this, dt); if (this.def.time && !S.over && S.t >= this.limit) this.def.timeUp(this); }
    this.def.tick?.(this, dt); if (this.host && (this.sendT -= dt) <= 0) { this.sendT = .5; this.race.send({ k: 'md', id: 0, m: this.match, n: ++this.seq, s: S }); }
  }
  /** The room has changed hands: this machine decides from now on, or no longer. Everything it needs is in S, which every machine has. */
  hand(on) { if (this.host === on) return; this.host = on; this.seq = on ? this.seq + 1e4 : 0; this.sendT = 0; this.pairs.clear(); }
  get limit() { return this.def.time * this.opt.time; }
  /** Cars that ran into each other since the last step: one report per meeting, in the same order on every run, with how hard they closed in. */
  touches(dt) {
    if (!this.def.contact) return; const L = this.race.cars;
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j], k = i * 8 + j, X = b.x - a.x, Z = b.z - a.z, d = hypot(X, Z); if (d > 12) { this.pairs.delete(k); continue; }
      const p = this.pairs.get(k) || { v: 0, on: false, t: 0 }; this.pairs.set(k, p); p.v = max(p.v - 14 * dt, -((b.vx - a.vx) * X + (b.vz - a.vz) * Z) / (d || 1)); p.t -= dt;
      const hit = d < 5.4 && abs(a.y - b.y) < 1.8 && !a.out && !b.out && !a.ghost && !b.ghost && !a.finish && !b.finish && meet(a, b); if (hit && !p.on && p.t <= 0) { p.on = true; p.t = .5; this.def.contact(this, a, b, p.v); } else if (!hit && d > 3) p.on = false;
    }
  }
  /** Someone was destroyed; by = the rival who did it, if any. */
  wreck(c, by) { if (this.host && !this.S.over && !this.S.dead.includes(c.id)) this.def.wreck?.(this, c, by); }
  /** May a destroyed car come back? */
  back(c) { return !this.S.over && !this.S.dead.includes(c.id) && (this.def.back ? this.def.back(this, c) : true); }
  spawn(c) { return this.def.spawn?.(this, c) || null; }
  goal(c) { return this.S.over ? null : this.def.goal?.(this, c) || null; }
  rank() { return this.def.rank(this); }
  hud(c) { return this.def.hud?.(this, c) || null; }
  awards() { return (this.def.awards?.(this) || []).filter(a => a && a.id !== undefined); }
  /** Who has most of something, if anybody has any. */
  most(k, name, unit = '') { const [id, n] = Object.entries(this.S.n).map(([id, n]) => [+id, n[k] || 0]).sort((a, b) => b[1] - a[1])[0] || []; return n > 0 ? { id, name, text: `${Math.round(n * 10) / 10}${unit}` } : null; }
  add(id, k, n = 1) { const s = this.S.n[id]; if (s) s[k] = (s[k] || 0) + n; }
}
/** Do two car boxes overlap (a hand's width added, for friends' positions that lag a little)? */
function meet(a, b) {
  const X = b.x - a.x, Z = b.z - a.z, W = 1.02, L = 2.32, d = b.h - a.h, s = abs(sin(d)), k = abs(cos(d));
  return [a, b].every(o => { const f = sin(o.h), g = cos(o.h); return abs(X * f + Z * g) < L + L * k + W * s && abs(X * g - Z * f) < W + W * k + L * s; });
}
/** The last ones out rank highest; whoever is still in ranks above them all. */
export const byLasting = (M, score = () => 0) => [...M.race.cars].sort((a, b) => { const A = M.S.dead.indexOf(a.id), B = M.S.dead.indexOf(b.id); return A < 0 && B < 0 ? score(b) - score(a) || a.id - b.id : A < 0 ? -1 : B < 0 ? 1 : B - A; });
