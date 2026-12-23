// Race simulation: rigid-body cars on Rapier with tyre and suspension forces, crashes and damage, bots, skills, laps.
// No rendering, so it runs headless in tests. Every player simulates only their own car (the host also runs bots).
import { makeSky } from './weather.js';
import { createStage } from './trackEvents.js';
import RAPIER from '@dimforge/rapier3d-compat';
import { angDiff, N } from './track.js';
import { CARS, DRIVERS, SKILLS, PICKUPS, COOLDOWN } from './roster.js';
import { VOICES, spin } from './voices.js';
import { think } from './bots.js';
import { thinkField } from './fieldBots.js';
import { createRiot } from './riot.js';
import { RIOT } from './riotProfiles.js';
import { Mode } from './modes/index.js';

export const LAPS = 3, MAX = 6, H = 1 / 120, G = 11.5;
export const init = () => RAPIER.init();
const { sin, cos, atan, atan2, abs, min, max, hypot, sqrt, exp, sign, PI } = Math, rnd = Math.random;
const cl = (v, a, b) => v < a ? a : v > b ? b : v;
const HW = .84, FZ = 1.42, SAG = .115, SK = G / SAG, SD = 13; // wheel offsets; suspension per unit mass
const GROUND = 1, CAR = 2, PROP = 4, mask = (a, b) => a << 16 | b, DRIVE = mask(CAR, GROUND | CAR | PROP), PHASE = mask(CAR, GROUND);
const TIMERS = ['boost', 'shield', 'ghost', 'rail', 'titan', 'slick', 'emp', 'hook', 'well', 'blaze', 'hitCd', 'noise', 'slam', 'slamCd', 'byT', 'safe'];
const IDLE = { steer: 0, gas: 0, brake: 0, drift: false, nitro: false };
const rot = (q, x, y, z) => { const tx = 2 * (q.y * z - q.z * y), ty = 2 * (q.z * x - q.x * z), tz = 2 * (q.x * y - q.y * x); return [x + q.w * tx + q.y * tz - q.z * ty, y + q.w * ty + q.z * tx - q.x * tz, z + q.w * tz + q.x * ty - q.y * tx]; };
const unrot = (q, x, y, z) => rot({ x: -q.x, y: -q.y, z: -q.z, w: q.w }, x, y, z);
const yaw = h => ({ x: 0, y: sin(h / 2), z: 0, w: cos(h / 2) });
export const speed = c => hypot(c.vx, c.vz);
/** What a game mode may change about a car. Always put back to this when the mode lets go of it. */
export const PLAIN = Object.freeze({ top: 1, acc: 1, grip: 1, armor: 1, dmg: 1, mass: 1, grav: 1, cool: 1, draft: 1, heal: 1, size: 1 });

export function newCar(id, cfg, slot, local, bot) {
  const st = CARS[cfg.body] || CARS[0], pk = { top: 1, acc: 1, tough: 1, drift: 1, calm: 1, cold: 0, ...DRIVERS[cfg.driver]?.perk }, c = { pk, id, mod: PLAIN, gone: false, team: '', cfg, slot, local, bot, st, top: (56 + st.sp * .28) * pk.top, acc: (7 + st.ac * .055) * pk.acc, pow: (330 + st.ac * 2.6) * pk.acc, mu: 1.42 + st.gr * .0072, V: VOICES[cfg.body] || VOICES[0], eng: {}, shift: null, gasK: 0, brakeK: 0, m0: 850 + st.ma * 9, tough: (1.35 - st.ma * .006) * pk.tough * .75 /* every car lasts a third longer than its hits alone would let it */ };
  Object.assign(c, { x: 0, y: 0, z: 0, q: yaw(0), h: 0, vx: 0, vy: 0, vz: 0, steer: 0, air: 0, drifting: false, nitro: false, tank: .4, hp: 100, out: 0, cool: 6, item: null, offer: null, finish: 0, prog: 0, s: 0, draft: 0, stuck: 0, flip: 0,
    susp: [0, 0, 0, 0], slip: 0, off: false, ai: { lat: 0, t: 0, wob: 0, skill: .94 + rnd() * .06, use: 2 }, net: null, vis: { x: 0, y: 0, z: 0, q: yaw(0) } });
  for (const k of TIMERS) c[k] = 0; return c;
}

const ZONE = { sand: [.68, 3.4], water: [.62, 2.2], ice: [.4, 0], snow: [.6, 2.6], mud: [.56, 3] }; // grip multiplier, extra drag
export class Race {
  /** emit(type, car, data) drives effects; send(event) shares an event with other players. */
  constructor(track, cars, { emit = () => {}, send = () => {}, laps = LAPS, props = [], mode = null, rules = {}, sky = {}, turn = 0 } = {}) {
    Object.assign(this, { track, cars, emit, send, laps, rules: { riot: true, ff: false, pick: 1, skill: 1, ...rules }, drops: [], t: 0, live: false, H, G, acc: 0, resets: [], next: 0, missiles: [], hazards: [], orbs: track.orbs.map(o => ({ ...o, off: 0 })), cans: track.cans.map(o => ({ ...o, off: 0 })), sky: makeSky(track.def.id, sky, turn) });
    const w = this.world = new RAPIER.World({ x: 0, y: -G, z: 0 }), W = track.wall, F = RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES; w.timestep = H;
    const mesh = (prof, fr) => w.createCollider(RAPIER.ColliderDesc.trimesh(...track.strip(prof, 2), F).setFriction(fr).setRestitution(.12).setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min).setCollisionGroups(mask(GROUND, CAR | PROP)));
    const slab = (x, y, z, hx, hy, hz, ry = 0, fr = .12) => w.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation(yaw(ry)).setFriction(fr).setRestitution(.12).setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min).setCollisionGroups(mask(GROUND, CAR | PROP)));
    if (track.open) {
      const { HX, HZ } = track; slab(0, -1, 0, HX + 9, 1, HZ + 9, 0, .5); for (const q of [1, -1]) { slab(q * (HX + 2), 30, 0, 2, 31, HZ + 4); slab(0, 30, q * (HZ + 2), HX + 4, 31, 2); }
      for (const b of track.solids) if (b.lo === undefined) slab(b.x, (b.y0 + b.y1) / 2, b.z, b.w / 2, (b.y1 - b.y0) / 2, b.l / 2, b.ry); else { const X = b.w / 2, Z = b.l / 2, v = [-X, 0, -Z, X, 0, -Z, -X, 0, Z, X, 0, Z, -X, b.y1, Z, X, b.y1, Z]; w.createCollider(RAPIER.ColliderDesc.convexHull(new Float32Array(v)).setTranslation(b.x, 0, b.z).setRotation(yaw(b.ry)).setFriction(.3).setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min).setCollisionGroups(mask(GROUND, CAR | PROP))); }
    } else mesh([[-W - 8, 0], [-track.half, 0], [track.half, 0], [W + 8, 0]], .5), mesh([[-W, 60], [-W, -1]], .12), mesh([[W, -1], [W, 60]], .12); // far taller than any jump, so nobody leaves the arena
    for (const c of cars) {
      const p = track.open ? track.grid(c.slot) : track.at(track.L - 9 - c.slot * 7, c.slot % 2 ? 3.6 : -3.6), b = c.body = w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setCcdEnabled(true).setCanSleep(false).setGravityScale(c.local ? 1 : 0)); this.mass(c);
      c.col = w.createCollider(RAPIER.ColliderDesc.roundCuboid(.85, .26, 2.1, .1).setTranslation(0, .62, 0).setDensity(0).setFriction(.3).setRestitution(.18).setCollisionGroups(DRIVE), b);
      c.loc = p; this.put(c, p, p.h, 0); c.prog = track.open ? 0 : p.s - track.L; c.vis = { x: c.x, y: c.y, z: c.z, q: c.q };
    }
    this.riot = createRiot(this); this.props = props.map(p => { const b = w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x, p.y + p.h / 2 + .02, p.z).setSleeping(true)); w.createCollider(RAPIER.ColliderDesc.cylinder(p.h / 2, p.r).setMass(p.m).setFriction(.7).setRestitution(.3).setCollisionGroups(mask(PROP, GROUND | CAR | PROP)), b); return { ...p, body: b }; }); this.crates = this.props.filter(p => p.k === 'crate'); this.mode = mode ? new Mode(this, mode) : null;
    this.stage = createStage(this, (x, y, z, hx, hy, hz, ry) => slab(x, y, z, hx, hy, hz, ry), turn, !!this.rules.events);
  }
  free() { this.world?.free(); this.world = null; }
  mass(c) { const k = c.titan > 0 ? 3 : c.riot > 0 ? c.arch.mass : 1; c.m = c.m0 * k * c.mod.mass; c.body.setAdditionalMassProperties(c.m, { x: 0, y: .36, z: 0 }, { x: c.m * 1.55, y: c.m * 1.75, z: c.m * .42 }, { x: 0, y: 0, z: 0, w: 1 }, true); }
  put(c, p, h, v) {
    const b = c.body, q = yaw(h); b.setTranslation({ x: p.x, y: p.y + .02, z: p.z }, true); b.setRotation(q, true); b.setLinvel({ x: p.tx * v, y: 0, z: p.tz * v }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true);
    Object.assign(c, { x: p.x, y: p.y, z: p.z, q, h, vx: p.tx * v, vy: 0, vz: p.tz * v, loc: p, s: p.s, prev: null });
  }
  /** A pose some metres ahead of a car (behind it when negative) and to its right, wherever it is racing. */
  spot(c, ahead, side = 0) { const T = this.track; if (!T.open) return T.at(c.s + ahead, c.loc.lat + side); const s = sin(c.h), k = cos(c.h), g = sign(ahead); let x = c.x, y = c.y, z = c.z; for (let d = 1; d <= abs(ahead); d++) { const X = c.x + s * d * g, Z = c.z + k * d * g, h = T.surface(X, Z, y)[0]; if (T.blocked(X, Z, h, 1.8)) break; x = X; y = h; z = Z; } if (side && !T.blocked(x - k * side, z + s * side, y, 1)) { x -= k * side; z += s * side; } return T.pose(x, z, c.h, y); }
  heal(c, n) { const was = c.hp; c.hp = min(100, c.hp + n * c.mod.heal); if (c.hp > was) this.emit('healed', c, c.hp - was); }
  /** why: flipped, stuck, outside, below, above, destroyed, manual or invalid. Kept in `resets` for tools/resets.mjs. */
  reset(c, why = 'manual') {
    const v = speed(c), near = { zone: c.zone || null, hazards: this.hazards.filter(h => hypot(h.x - c.x, h.z - c.z) < 12).length, cars: this.cars.filter(o => o !== c && hypot(o.x - c.x, o.z - c.z) < 12).length, ramp: this.track.ramps.some(r => { const d = this.track.wrap(c.s - r.s); return d > -5 && d < r.len + 60; }) };
    if (this.resets.length < 200) this.resets.push({ why, track: this.track.def.id, t: +this.t.toFixed(2), s: Math.round(c.s), lat: +c.loc.lat.toFixed(1), dy: +(c.y - c.loc.y).toFixed(1), v: +v.toFixed(1), car: c.id, type: c.st.name, hits: [...(c.hits || [])], near });
    if (this.track.open) { const away = this.cars.filter(o => o !== c && !o.out), p = this.mode?.spawn?.(c) || this.track.safe(away, why === 'destroyed' ? null : c); c.resetAt = this.t; this.put(c, p, p.h, 4); c.ghost = max(c.ghost, 1.8); c.guard = RIOT.guard; c.stuck = c.flip = 0; return this.emit('reset', c, { why }); }
    // Whoever fell into the hole or stopped short of it goes back for a run-up: 110 m is enough to clear it from standing, and a reset never beats the jump.
    const g = this.track.gap, again = this.t - (c.resetAt ?? -9) < 4 && !!c.resetAt; let s = c.s; if (g && s > g.s - 45 && s < g.end + 2) s = g.s - 110; else if (again) s -= 10; // twice in a row: try a different spot, never further ahead
    const lats = again ? [0, 3.5, -3.5] : [cl(c.loc.lat, -4, 4), 0, 3.5, -3.5], free = l => { const p = this.track.at(s, l); return !this.cars.some(o => o !== c && !o.out && hypot(o.x - p.x, o.z - p.z) < 5); };
    c.prog += s - c.s; c.resetAt = this.t; const p = this.track.at(s, lats.find(free) ?? lats[0]); this.put(c, p, p.h, s === c.s ? 9 : 4); c.ghost = max(c.ghost, 1.8); c.guard = RIOT.guard; c.stuck = c.flip = 0; this.emit('reset', c, { why });
  }
  /** Side wind right now, 0..1: comes and goes so you can time it. */
  gust() { return max(0, sin(this.t * .62) + sin(this.t * .27 + 1)) / 2; }
  get(id) { return this.cars.find(c => c.id === id); }
  rank() { if (this.mode?.def.rank) return this.mode.rank(); return [...this.cars].sort((a, b) => a.finish && b.finish ? a.finish - b.finish || b.prog - a.prog || a.id - b.id : a.finish ? -1 : b.finish ? 1 : b.prog - a.prog); }

  /* ---------- skills ---------- */
  pick(c, i) { if (!c.offer?.[i]) return; c.item = c.offer[i]; c.offer = null; this.emit('pick', c); }
  use(c) { if (!c.item || c.out || c.finish || !this.live) return; const k = c.item; c.item = null; this.cast(c, k); }
  ability(c) { if (c.cool > 0 || c.out || c.finish || !this.live) return; c.cool = COOLDOWN[c.st.ab] * c.mod.cool * this.rules.skill; this.cast(c, c.st.ab, 1); }
  /** Closest rival within reach of a slam. */
  prey(c, r = 8) { let b = null; for (const o of this.cars) if (o !== c && !o.out && !o.finish && !o.ghost && !this.mates(c, o)) { const d = hypot(o.x - c.x, o.y - c.y, o.z - c.z); if (d < r) { r = d; b = o; } } return b; }
  /** Attack with the car itself: spend nitro to lunge into the nearest rival. Returns false when it cannot. */
  slam(c) {
    if (!this.live || c.slamCd > 0 || c.out || c.finish || c.ghost > 0 || c.air > .2 || c.tank < .2) return false; const o = this.prey(c); if (!o) return false;
    c.tank -= .2; c.slamCd = 4; const e = { k: 'slam', id: c.id, to: o.id }; this.event(e); this.send(e); return true;
  }
  /** The rival a missile or a grapple would go for now, or null. */
  aim(c, k) {
    if (this.track.open) { const far = k === 'missile' ? 110 : 60, l = this.cars.filter(o => o !== c && !o.out && !o.finish && !this.mates(c, o)).map(o => { const X = o.x - c.x, Z = o.z - c.z, d = hypot(X, Z); return [o, d * (1.6 - (X * sin(c.h) + Z * cos(c.h)) / (d || 1)), d]; }).filter(a => a[2] < far && a[1] < a[2] * 1.5).sort((a, b) => a[1] - b[1])[0]; return l ? l[0] : null; }
    const t = this.cars.filter(o => o !== c && !o.finish && o.prog > c.prog).sort((a, b) => a.prog - b.prog)[0]; return t && t.prog - c.prog < (k === 'missile' ? 320 : 130) ? t : null;
  }
  /** Everyone a shockwave or an EMP would reach now. */
  reach(c, k) { return this.cars.filter(o => o !== c && !o.out && !this.mates(c, o) && (k === 'shock' ? hypot(o.x - c.x, o.z - c.z) < 26 : this.track.open ? hypot(o.x - c.x, o.z - c.z) < 45 : o.prog > c.prog && o.prog - c.prog < 190)); }
  cast(c, k, sig = 0) {
    const e = { k, id: c.id, sig, n: `${c.id}-${++this.next}` };
    if (k === 'missile' || k === 'grapple') e.to = this.aim(c, k)?.id ?? -1;
    this.event(e); this.send(e);
  }
  /** Applies a skill event, local or received. Timers run everywhere for visuals; forces and damage only touch local cars. */
  event(e) {
    const c = this.get(e.id); if (!c || typeof e.k !== 'string') return; const T = this.track, others = this.cars.filter(o => o !== c && !o.out && !this.mates(c, o)), near = r => others.filter(o => hypot(o.x - c.x, o.z - c.z) < r);
    if (e.k === 'drop') { const b = this.drops.find(b => b.n === e.n && !b.off); if (b && !c.local) this.grab(c, b); return; }
    if (e.k === 'riot') return this.riot.heard(c, e);
    if (e.k === 'hit') { if (!c.local && Array.isArray(e.d) && e.d.length === 3 && e.d.every(Number.isFinite) && e.a > 0 && e.n > c.hitN) c.hitN = e.n, this.riot.hit(c, min(40, e.a), e.by), this.emit('crash', c, { a: min(40, e.a), d: e.d.map(v => cl(v, -1, 1)) }); return; }
    if (e.k === 'slam') { c.slam = c.local ? .7 : 1; c.slamTo = this.get(e.to) || null; this.emit('slam', c); return; } // friends get a little longer to cover network delay
    if (e.k === 'bash') { const o = this.get(e.to); if (!o || !o.local || o === c || c.local || !(c.slam > 0) || o.out) return; const X = o.x - c.x, Z = o.z - c.z, l = hypot(X, Z) || 1; if (l > 16) return; c.slam = 0; this.emit('slammed', o, c); this.shove(o, X / l, Z / l); this.strike(o, 0, .5, 0, 12, c.id, 'slam'); return; }
    if (e.k === 'down') { if (!c.local) this.riot.down(e); return; }
    if (!Object.hasOwn(SKILLS, e.k)) return;
    let up = 0; const S = {
      surge: () => { c.boost = 3.1; }, shield: () => { c.shield = 8; c.boost = max(c.boost, .6); }, ghost: () => { c.ghost = 5; c.boost = max(c.boost, .8); }, rail: () => { c.rail = 6; c.boost = max(c.boost, .8); }, titan: () => { c.titan = 6; c.boost = max(c.boost, 2); this.mass(c); }, blaze: () => { c.blaze = 3.2; c.boost = max(c.boost, 1.2); }, well: () => { c.well = 3; c.boost = max(c.boost, 1.6); },
      repair: () => { const was = c.hp; if (c.local) this.heal(c, 100); up = c.hp - was; c.boost = max(c.boost, .7); }, leap: () => { if (c.local) this.kick(c, sin(c.h) * 8, 5.5, cos(c.h) * 8); c.boost = max(c.boost, 1.6); },
      missile: () => { if (this.missiles.length < 24) this.missiles.push({ n: String(e.n), own: c.id, to: Number.isInteger(e.to) ? e.to : -1, s: c.s + 4, lat: c.loc.lat, x: c.x, y: c.y + .9, z: c.z, h: c.h, t: 0, v: 55 + speed(c) }); },
      grapple: () => { c.hookTo = this.get(e.to) || null; if (c.hookTo) c.hook = 1.7; else c.boost = 1.2; },
      shock: () => { for (const o of this.reach(c, 'shock')) { const dx = o.x - c.x, dz = o.z - c.z, d = hypot(dx, dz) || 1, p = 6 + 11 * (1 - d / 26); this.strike(o, dx / d * p, 4, dz / d * p, 10, c.id, 'skill'); } },
      emp: () => { for (const o of this.reach(c, 'emp')) if (!this.blocked(o, c.id)) { o.emp = 2.3; this.riot.gain(c, RIOT.skill, 'skill', o); this.emit('zapped', o, c); } },
      oil: () => { for (const d of [5, 12, 19]) { const p = this.spot(c, -d, d === 12 ? 2 : -1); this.hazard({ k: 'oil', own: c.id, x: p.x, y: p.y, z: p.z, r: 2.6, life: 14 }); } },
      warp: () => { this.emit('warp', c); if (c.local && T.open) { const p = this.spot(c, 26); this.put(c, p, p.h, max(16, speed(c))); } else if (c.local) { const g = T.gap, far = g && c.s + 32 > g.s - 30 && c.s < g.end ? g.end + 6 - c.s : 32, v = max(30, speed(c)); this.put(c, T.at(c.s + far, cl(c.loc.lat, -5, 5)), T.at(c.s + far).h, v); c.prog += far; } c.ghost = max(c.ghost, 1.2); },
    };
    S[e.k](); if (e.sig && e.k === c.st.ab) for (const [k, v] of Object.entries(c.st.tw)) if (k === 'tank') c.tank = min(1, c.tank + v); else if (k === 'hp') { if (c.local) this.heal(c, v); } else c[k] = max(c[k], v);
    this.emit('skill', c, { k: e.k, sig: !!e.sig, ...'to' in e && { to: e.to }, up });
  }
  hazard(o) { if (this.hazards.length < 220) this.hazards.push({ ...o, t: 0, n: ++this.next }); }
  kick(c, x, y, z) { c.body.applyImpulse({ x: x * c.m, y: y * c.m, z: z * c.m }, true); c.noise = .05; }
  /** True (and uses up the shield) when a car is protected. */
  blocked(c, by) { if (c.ghost > 0) return true; if (c.shield > 0) { c.shield = 0; this.emit('blocked', c, by); return true; } return false; }
  /** Same side, and friendly fire is off. */
  mates(a, b) { return !!a.team && a.team === b?.team && !this.rules.ff; }
  strike(c, x, y, z, dmg, by, kind = 'skill') { const o = this.get(by); if (o && o !== c && this.mates(c, o) || this.blocked(c, by)) return; if (o && o !== c && kind === 'skill') this.riot.gain(o, RIOT.skill, 'skill', c); if (!c.local) return; this.blame(c, by, kind); dmg *= c.pk.calm; const k = (c.titan ? .3 : 1) * c.pk.calm; this.kick(c, x * k, y * k, z * k); c.body.applyTorqueImpulse({ x: 0, y: (rnd() - .5) * 7 * c.m * k, z: (rnd() - .5) * 1.5 * c.m * k }, true); this.hurt(c, dmg, unrot(c.q, -x, -y, -z), by); }
  /** A slam throws the rival sideways and leaves their tyres sliding for a moment. */
  shove(o, x, z) { if (o.ghost > 0 || o.shield > 0) return; const p = (o.titan ? 1.5 : 6) / (o.riot > 0 ? o.arch.mass : 1) * o.pk.calm; this.kick(o, x * p, 0, z * p); if (!o.titan) o.slick = max(o.slick, .28 * o.pk.calm); }
  /** Remember who hit a car last, so a wreck within 4 s counts as their takedown. */
  blame(c, by, kind = 'ram') { if (by !== undefined && by !== c.id) { c.by = by; c.byT = RIOT.blame; c.kind = kind; } }
  /** Damage from direction d (car space, pointing at the side that was hit), dealt by another car or by the road (by undefined). Riot Mode changes both what is dealt and what is taken. */
  hurt(c, a, d, by) {
    if (c.out || !c.local) return; const o = this.get(by); if (o?.riot > 0) a *= RIOT.hurt * (['ram', 'slam'].includes(c.kind) ? o.arch.ram : 1); if (c.riot > 0) a *= c.arch.armor; if (this.mode?.S.over || o && o !== c && this.mates(c, o)) return; a *= c.mod.armor * (o && o !== c ? o.mod.dmg : 1); if (!(a > 0)) return;
    const l = hypot(...d) || 1, e = { k: 'hit', id: c.id, n: ++c.hitN, a: +a.toFixed(1), by: o ? o.id : -1, d: d.map(v => +(v / l).toFixed(2)) }; if (!c.finish) c.hp -= a * c.tough * (c.titan ? .3 : 1); this.riot.hit(c, e.a, by); this.emit('crash', c, e); this.send(e); (c.hits ??= []).push({ t: +this.t.toFixed(1), a: e.a, by: c.byT > 3.9 ? c.by : null }); if (c.hits.length > 4) c.hits.shift();
    if (c.hp <= 0) { c.hp = 0; c.out = 2.6; c.offer = null; this.kick(c, 0, 5, 0); c.body.applyTorqueImpulse({ x: (rnd() - .5) * 5 * c.m, y: 0, z: (rnd() - .5) * 4 * c.m }, true); this.emit('wreck', c); this.riot.died(c); }
  }

  /* ---------- stepping ---------- */
  tick(dt, inputs = {}) {
    if (!this.world) return; this.acc += min(dt, 1.6);
    while (this.acc >= H) { this.acc -= H; this.sub(inputs); } this.smash();
    const f = this.acc / H;
    for (const c of this.cars) { const a = c.prev || c, v = c.vis, n = {}; for (const k of 'xyz') v[k] = a[k] + (c[k] - a[k]) * f; const s = a.q.x * c.q.x + a.q.y * c.q.y + a.q.z * c.q.z + a.q.w * c.q.w < 0 ? -1 : 1; let l = 0; for (const k of 'xyzw') { n[k] = a.q[k] + (c.q[k] * s - a.q[k]) * f; l += n[k] ** 2; } l = sqrt(l); for (const k of 'xyzw') n[k] /= l; v.q = n; }
  }
  /** Wooden crates burst when a car hits them hard. Every machine does this for itself: a crate weighs too little to decide a race. */
  smash() { for (const p of this.crates) if (!p.gone) { const t = p.body.translation(); for (const c of this.cars) if (!c.out && abs(t.y - c.y) < 2.2 && hypot(t.x - c.x, t.z - c.z) < 2.7 && hypot(c.vx, c.vz) > 8) { p.gone = true; Object.assign(p, { x: t.x, y: t.y, z: t.z }); p.body.setEnabled(false); this.emit('smash', c, p); break; } } }
  sub(inputs) {
    const { cars, emit, track: T, world } = this, dt = H; if (this.live) { this.t += dt; this.stage.tick(); } const windy = (T.def.wind || this.sky.at(this.t).wind > .5) && this.live && this.gust() > .3; if (windy && !this.windy) for (const c of cars) if (c.local && !c.bot) emit('gust', c); this.windy = windy;
    const lead = max(...cars.filter(c => !c.bot).map(c => c.prog), -1e9);
    for (const c of cars) {
      if (c.hitCd <= 0) c.hitMax = 0; const ti = c.titan; for (const k of TIMERS) if (c[k] > 0) c[k] = max(0, c[k] - dt); if (ti > 0 && !c.titan) this.mass(c); if (c.gone) { this.park(c); continue; }
      c.cool = this.live ? max(0, c.cool - dt) : c.cool; const phased = c.ghost > 0 || !!c.finish || !!c.phased && cars.some(o => o !== c && hypot(o.x - c.x, o.y - c.y, o.z - c.z) < 4.6); /* finished cars drive through the rest; nobody turns solid inside another car */ if (phased !== c.phased) { c.phased = phased; c.col.setCollisionGroups(phased ? PHASE : DRIVE); }
      if (c.local) {
        let inp = !this.live ? { ...IDLE, brake: 1 } : !c.bot && !c.finish ? { ...IDLE, ...inputs[c.id] } : this.think(c, lead > -1e8 ? lead : c.prog);
        if (c.finish) inp = { ...inp, nitro: false, top: .6 }; if (c.out > 0) { inp = IDLE; if ((c.out -= dt) <= 0) if (this.mode && !this.mode.back(c)) c.out = .1; else { c.out = 0; c.hp = 100; this.reset(c, 'destroyed'); emit('fixed', c); } }
        this.drive(c, inp);
      } else this.follow(c);
    }
    if (this.live) { this.riot.step(dt); this.mode?.step(dt); } world.step();
    for (const c of cars) if (c.gone) continue; else if (c.local) this.settle(c); else this.read(c);
    if (this.live) { this.pickups(); this.hunt(); }
  }

  /** Out for the rest of the match: nothing to hit, nothing to steer. */
  park(c) { c.out = 1; const b = c.body; if (c.col.isEnabled()) { c.col.setEnabled(false); b.setGravityScale(0, true); } b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true); c.vx = c.vy = c.vz = 0; c.prev = null; c.gasK = c.brakeK = c.slip = 0; c.nitro = c.drifting = c.boosting = false; }
  /** Suspension, tyres, engine, aero and driving assists: everything becomes impulses on the rigid body. */
  drive(c, inp) {
    const T = this.track, b = c.body, q = c.q, dt = H, m = c.m, w = b.angvel(), v = speed(c), F = [0, 0, 0], M = [0, 0, 0];
    const up = rot(q, 0, 1, 0), fw = rot(q, 0, 0, 1), com = [c.x + up[0] * .36, c.y + up[1] * .36, c.z + up[2] * .36], fl = hypot(fw[0], fw[2]) || 1, fx = fw[0] / fl, fz = fw[2] / fl;
    const push = (f, p) => { const r = [p[0] - com[0], p[1] - com[1], p[2] - com[2]]; F[0] += f[0]; F[1] += f[1]; F[2] += f[2]; M[0] += r[1] * f[2] - r[2] * f[1]; M[1] += r[2] * f[0] - r[0] * f[2]; M[2] += r[0] * f[1] - r[1] * f[0]; };
    const vf = c.vx * fx + c.vz * fz, vl = c.vx * fz - c.vz * fx, beta = v > 4 ? atan2(vl, abs(vf)) : 0; // vl and beta: + = sliding to the left
    const lane = T.lane(c.loc.i, c.loc.lat), verge = !lane && abs(c.loc.lat) > T.half + .6, frost = T.def.id === 'frost'; c.off = (verge || lane) && c.air < .05;
    const sky = this.sky.at(this.t), roof = T.inTunnel(c.loc.i); const zn = c.air < .05 && !c.titan ? T.zone(c.s, c.loc.lat) || this.stage.zone(c.s, c.loc.lat) : null, [zm, zd] = zn ? ZONE[zn.k] : [1, 0]; if (zn?.k !== c.zone) { c.zone = zn?.k; if (zn) this.emit('zone', c, zn.k); }
    const cold = k => k + (1 - k) * c.pk.cold; let mu = c.mu * cold(zn?.k === 'water' && v < 22 ? .9 : zm) * (lane ? .88 : verge ? frost ? cold(.5) : .62 : frost ? cold(.93) : 1) * (roof ? 1 : cold(sky.grip)) * (c.rail ? 1.55 : 1) * (c.slick ? .28 : 1) * (c.slam > .05 ? .45 : 1) * (c.riot > 0 ? c.arch.grip : 1) * c.mod.grip, N0 = m * G / 4 + m * .0022 * v * v / 4;
    c.drifting = inp.drift && v > 11 && c.air < .1 && !c.out && (abs(c.steer) > .2 || c.drifting && abs(beta) > .08);
    // Hands and feet take time: the wheel turns slower at speed and springs back quicker, pedals travel.
    const back = inp.steer * c.steer <= 0 || abs(inp.steer) < abs(c.steer), rate = (back ? 9 : 4.2 + 3.4 * exp(-v / 22)) * dt * (c.riot > 0 ? c.arch.steer : 1); c.steer += cl(inp.steer - c.steer, -rate, rate);
    c.gasK += cl((inp.gas || 0) - c.gasK, -dt * 9, dt * 5); c.brakeK += cl((inp.brake || 0) - c.brakeK, -dt * 14, dt * 11); const lim = min(.56, 2.84 * mu * G / max(30, v * v) + .1), st = cl(-c.steer * lim * (c.drifting ? 1.25 : 1) + beta * (c.drifting ? .75 : .3), -.62, .62); c.wheel = st; // + = left
    c.nitro = !!inp.nitro && c.tank > 0 && !c.emp && !c.out; if (c.nitro) c.tank = max(0, c.tank - dt * .3);
    const hot = c.nitro || c.boost > 0, R = c.riot > 0 && !c.finish ? c.arch : null, ctop = c.top * (T.def.vmax || 1) * c.mod.top, top = ctop * (inp.top ?? 1) * min(RIOT.capTop, (c.draft > .3 ? 1.05 : 1) * (R ? R.top : 1)), pow = c.pow * c.mod.acc * min(RIOT.capPow, (hot ? 2.1 : 1) * (R ? R.acc : 1)) * (inp.top ?? 1); let a = 0;
    // Engine and gearbox: pull follows the rev range, drops while changing gear, and the engine slows the car when you lift off.
    const E = c.eng, geared = c.V.gears > 1, ev = spin(E, c.V, abs(vf) * (1 + (c.spun || 0) * .25), ctop * 1.02, c.gasK > .1, dt, false); if (ev) c.shift = ev;
    const pull = (geared ? 1.1 - 2.2 * (E.rev - .78) ** 2 : 1) * (E.wait > 0 && geared ? hot ? .6 : .25 : 1);
    if (c.gasK > 0) a = min(c.acc * c.mod.acc * min(RIOT.capAcc, (hot ? 1.55 : 1) * (R ? R.acc : 1)), pow / max(6, abs(vf))) * pull * c.gasK * (c.emp ? .12 : 1);
    if (!inp.brake && vf > 1) a -= (1 - c.gasK) * (.5 + 2.4 * E.rev * (geared ? 1 : .7));
    const engine = !(inp.brake);
    if (inp.brake) a = vf > 1 ? -(23 + v * .16) * c.brakeK * (roof ? 1 : cold(sky.grip)) : this.live ? (vf > -14 ? -9 * c.brakeK : 0) : -cl(vf * 20, -15, 15);
    let ground = 0, slip = 0, need = 0, have = 0; const wv = [];
    for (let i = 0; i < 4; i++) {
      const front = i < 2, o = rot(q, i % 2 ? -HW : HW, 0, front ? FZ : -FZ), p = [c.x + o[0], c.y + o[1], c.z + o[2]], rd = T.locate(p[0], p[2], c.loc.i, p[1]);
      const nl = hypot(rd.slope, 1), n = [-(rd.slope * rd.tx) / nl, 1 / nl, -(rd.slope * rd.tz) / nl]; n[0] += rd.tz * rd.bank; n[2] -= rd.tx * rd.bank; // road normal from slope and banking
      const d = (p[1] - rd.y) * n[1], comp = SAG - d; wv[i] = d; if (comp <= 0 || up[1] < .3) continue; ground++;
      const r = [p[0] - com[0], p[1] - com[1], p[2] - com[2]], vp = [c.vx + w.y * r[2] - w.z * r[1], c.vy + w.z * r[0] - w.x * r[2], c.vz + w.x * r[1] - w.y * r[0]], vn = vp[0] * n[0] + vp[1] * n[1] + vp[2] * n[2];
      const load = max(0, m / 4 * (SK * comp + (comp > .22 ? (comp - .22) * 900 : 0) - SD * vn)), Nf = min(load, m * G * 1.6) * .85 + N0 * .15; // weight really moves between the tyres
      const s = front ? st : 0, sx = fx * cos(s) + fz * sin(s), sz = fz * cos(s) - fx * sin(s), lx = sz, lz = -sx; // wheel forward, and its left
      const long = vp[0] * sx + vp[2] * sz, side = vp[0] * lx + vp[2] * lz, al = atan2(side, max(3, abs(long)));
      const grip = mu * (front ? 1 : c.drifting ? .62 : 1.1) * Nf * cl(1.1 - .1 * Nf / N0, .8, 1.08), share = engine ? (front ? 1 - c.st.drive : c.st.drive) / 2 : front ? .32 : .18; // a loaded tyre gains a little less than it carries
      if (engine && a > 0 && share) { need += a * m * share; have += grip; }
      const stop = inp.brake && vf > 1, fxl = cl(a * m * share, -grip * (stop ? 1.25 : .95), grip * (c.drifting ? .75 : .8)); let fy = -grip * sin(1.42 * atan(12 * al)) * (stop ? 1 : max(.45, sqrt(max(0, 1 - (fxl / grip) ** 2)))); fy = cl(fy, -abs(side) * m / dt * .12, abs(side) * m / dt * .12);
      if (!front) slip = max(slip, abs(side), stop && v > 16 ? c.brakeK * 3.6 : 0); const pt = [p[0] + up[0] * .06, p[1] + up[1] * .06, p[2] + up[2] * .06]; // tyres pull at the road, below the centre of mass: the body rolls, dives and squats by itself
      push([n[0] * load + sx * fxl + lx * fy, n[1] * load, n[2] * load + sz * fxl + lz * fy], pt);
    }
    c.spun = have ? cl(need / have - 1, 0, 1) : 0; c.susp = wv; c.slip = ground > 1 ? max(slip, c.spun > .04 && v < 30 ? 3 + c.spun * 4 : 0) : 0; const on = ground / 4;
    const cd = c.pow * (R ? R.acc : 1) / (ctop * (R ? R.top : 1)) ** 3 * (c.draft > .3 ? .72 : 1), dr = v * v * cd + (roof ? 0 : sky.drag) + (verge && on ? 1.6 + v * .035 : .12) + (v > top ? (v - top) * .5 * (hot ? .55 : 1) : 0) + (c.emp ? 3 : 0) + (c.dragT ? c.dragT : 0) + (v > 14 ? zd : 0); c.dragT = 0;
    if (v > .3) { F[0] -= c.vx / v * dr * m; F[2] -= c.vz / v * dr * m; }
    if (on) { // Steering help: ask for a sensible yaw rate, hold drifts below about 50 degrees.
      // beta follows the stick in a drift; otherwise the car is eased back in line with where it is going.
      const line = mu * (G + .0022 * v * v) / max(9, v), turnIn = inp.brake && vf > 9 ? 1.22 : 1, want = c.drifting ? -c.steer * line * .85 + 4.5 * (beta - c.steer * .62) : -c.steer * min(1.7, line * .95 * turnIn) * cl(vf / 5, -1, 1) + (abs(beta) > .12 ? 3.2 * (beta - sign(beta) * .12) : 0);
      if (!c.out) M[1] += m * 1.75 * (cl(want, -2.8, 2.8) - w.y) * (c.drifting ? 8 : 3 + 5 * min(1, abs(beta) / .28)) * on * (c.slick ? .2 : 1);
      // Anti-roll: normal body roll is free, but past about 6 degrees a sideways landing is held down instead of tipping the car over on its own grip.
      const roll = up[0] * fz - up[2] * fx - c.loc.bank, tip = abs(roll) > .1 && up[1] > 0 && !c.out ? roll - sign(roll) * .1 : 0; if (tip) { const r = m * .42 * (tip * 60 - (w.x * fw[0] + w.y * fw[1] + w.z * fw[2]) * 7); for (let i = 0; i < 3; i++) M[i] += fw[i] * r; }
      F[1] -= m * .0022 * v * v * on; M[0] -= m * w.x * 1.2; M[2] -= m * w.z * 1.2;
      if (c.drifting && v > 14) { c.tank = min(1, c.tank + dt * .017 * c.pk.drift * min(10, abs(vl))); if (inp.gas) { const p = min(6, abs(sin(beta)) * 8.5) * c.pk.drift, q = -c.steer * 7; F[0] += (c.vx * p + c.vz * q) / v * m; F[2] += (c.vz * p - c.vx * q) / v * m; } }
      // Against a wall the car is eased off it and its nose turned along the road, instead of grinding there with the gas down.
      const { tx, tz, lat } = c.loc, out = sign(lat), gap = this.stage.wall(c.loc.i, lat) - 1.15 - abs(lat), nose = angDiff(atan2(tx, tz), c.h); if (!c.out && gap < .7 && v > 5) { const into = (c.vz * tx - c.vx * tz) * out, f = (into > -2.5 ? 15 : 0) * m * out; F[0] += tz * f; F[2] -= tx * f; if (nose * out > -.06 && abs(nose) < 1.3) M[1] += m * 1.75 * (nose * 16 + out * 1.6 - w.y * 3); }
    } else if (!c.out) { // In the air: settle level instead of tumbling, with a little steering.
      F[1] += (1 - c.mod.grav) * G * m;
      M[0] += m * (up[2] * -9 - w.x * 3.2) * 1.4; M[2] += m * (up[0] * 9 - w.z * 3.2) * .5; M[1] += m * (-c.steer * .7 - w.y) * 1.2; c.tank = min(1, c.tank + dt * .16);
      // Flights follow the road: drifting towards the edge is pushed back before the wall, and the nose turns to where you are heading.
      const { tx, tz, lat } = c.loc, side = c.vz * tx - c.vx * tz, over = lat + side * .3, edge = T.half - 2.5;
      if (abs(over) > edge) { const a = cl((over - sign(over) * edge) * -30 - side * (side * over > 0 ? 7 : 2), -110, 110) * m; F[0] -= tz * a; F[2] += tx * a; }
      if (v > 8) M[1] += m * cl(angDiff(atan2(c.vx, c.vz), c.h), -.6, .6) * 7;
    }
    const blow = (T.def.wind || 0) + sky.wind; if (blow && v > 12 && !roof) { const g = this.gust() * blow * m; F[0] += g * .92; F[2] += g * .39; }
    if (c.hook && c.hookTo) { const o = c.hookTo, dx = o.x - c.x, dz = o.z - c.z, d = hypot(dx, dz) || 1; if (d < 7 || c.hookTo.finish) c.hook = 0; else { F[0] += dx / d * 24 * m; F[2] += dz / d * 24 * m; } }
    if (c.slam > .05 && c.slamTo && c.air < .3) { const o = c.slamTo, dx = o.x - c.x, dz = o.z - c.z, d = hypot(dx, dz) || 1; if (d < 12) { F[0] += dx / d * 52 * m; F[2] += dz / d * 52 * m; } }
    for (const o of this.cars) if (o !== c) { if (o.hook > 0 && o.hookTo === c) { c.dragT += 7; } if (o.well > 0 && c.ghost <= 0) { const dx = o.x - c.x, dz = o.z - c.z, d = hypot(dx, dz); if (d < 42 && d > 4) { c.dragT += 9; F[0] += dx / d * 9 * m; F[2] += dz / d * 9 * m; } } }
    c.boosting = hot; c.air = ground ? 0 : c.air + dt; c.pre = [c.vx + F[0] / m * dt, c.vy + (F[1] / m - G) * dt, c.vz + F[2] / m * dt];
    b.applyImpulse({ x: F[0] * dt, y: F[1] * dt, z: F[2] * dt }, true); b.applyTorqueImpulse({ x: M[0] * dt, y: M[1] * dt, z: M[2] * dt }, true);
  }
  read(c) { c.prev = { x: c.x, y: c.y, z: c.z, q: c.q }; const p = c.body.translation(), r = c.body.rotation(), v = c.body.linvel(); c.x = p.x; c.y = p.y; c.z = p.z; c.q = { x: r.x, y: r.y, z: r.z, w: r.w }; c.vx = v.x; c.vy = v.y; c.vz = v.z; const f = rot(r, 0, 0, 1); if (hypot(f[0], f[2]) > .2) c.h = atan2(f[0], f[2]); }
  /** After the physics step: spot crashes, count progress, rescue cars that are stuck, upside down or lost. */
  settle(c) {
    const T = this.track, was = c.air0 || 0; this.read(c); if (!Number.isFinite(c.x + c.y + c.z + c.vx + c.vy + c.vz + c.q.x + c.q.w)) { c.loc = T.at(c.s); c.vx = c.vz = 0; return this.reset(c, 'invalid'); } const dx = c.vx - c.pre[0], dy = c.vy - c.pre[1], dz = c.vz - c.pre[2], fl = hypot(dx, dz), hit = fl + max(0, abs(dy) - 6);
    const foe = hit > .8 && this.prey(c, 5.4), slammed = foe && foe.local && foe.slam > 0 && !c.slam; if (foe && c.slam > .05) { c.slam = .05; c.safe = .7; const { tx, tz } = T.open ? { tx: sin(c.h), tz: cos(c.h) } : c.loc, on = c.pre[0] * tx + c.pre[2] * tz, side = (c.vz * tx - c.vx * tz) * .3; c.body.setLinvel({ x: tx * on - tz * side, y: min(c.vy, 1), z: tz * on + tx * side }, true); this.read(c); /* the attacker drives through the hit */ if (!foe.local) { this.riot.gain(c, RIOT.slam, 'slam', foe); this.emit('slammed', foe, c); this.send({ k: 'bash', id: c.id, to: foe.id }); } } // the attacker's game decides; the friend's game applies it
    if (c.noise <= 0 && hit > (slammed ? .8 : 2.6) && hit > c.hitMax * 1.4 && !c.out && this.live) { const a = cl((hit - 1.8) * 1.9, .5, 45), d = unrot(c.q, -dx, -dy * .3, -dz); c.hitCd = .22; c.hitMax = hit; if (c.shield > 0) { c.shield = max(0, c.shield - 2.5); this.emit('blocked', c); } else {
        // Car against car: whoever drove into the other comes off better, and a slam much better.
        let k = 1; if (foe) {
          const X = foe.x - c.x, Z = foe.z - c.z, l = hypot(X, Z) || 1, mine = c.pre[0] * X + c.pre[2] * Z, his = -(foe.vx * X + foe.vz * Z); this.blame(c, foe.id, slammed ? 'slam' : 'ram'); k = slammed ? max(1.5, 12 / a) * c.pk.calm : c.slam || c.safe ? 0 : mine > his ? .75 : 1.1;
          if (slammed) { this.riot.gain(foe, RIOT.slam, 'slam', c); this.emit('slammed', c, foe); this.shove(c, -X / l, -Z / l); }
        } else if (c.byT > 2.4) { k = .45; if (c.kind === 'slam') { this.emit('perfect', this.get(c.by), c); c.kind = 'wall'; } } // thrown into the wall by a rival: the hit itself was the punishment
        if (k) this.hurt(c, a * k * (this.track.open && !foe ? .45 : 1) /* walls everywhere: they cost less than rivals do */, d, foe ? foe.id : c.byT > 2.4 ? c.by : undefined);
      } }
    c.loc = T.locate(c.x, c.z, c.loc.i, c.y); if (abs(T.wrap(c.loc.s - c.s)) > 40) c.loc = T.locate(c.x, c.z); const ds = T.wrap(c.loc.s - c.s); c.prog += ds; c.s = c.loc.s;
    if (was > .5 && !c.air) { this.emit('land', c, { t: was }); if (was > .7 && abs(angDiff(atan2(c.vx, c.vz), c.h)) < .7) this.riot.gain(c, RIOT.air, 'air'); } c.air0 = c.air;
    if (!this.live || c.out) return;
    const up = 1 - 2 * (c.q.x ** 2 + c.q.z ** 2); c.flip = up < .35 && c.air < 9 ? c.flip + H : 0; if (c.bot || c.finish) c.stuck = speed(c) < 3 ? c.stuck + H : 0; if (c.bot && this.live && !c.finish) { if (!c.camp || hypot(c.x - c.camp.x, c.z - c.camp.z) > 6) c.camp = { x: c.x, z: c.z, t: this.t }; else if (this.t - c.camp.t > 9) { c.stuck = 3; c.camp = null; } } // rocking to and fro on one spot is stuck too
    const why = c.flip > 1.3 ? 'flipped' : c.stuck > 2.4 ? 'stuck' : abs(c.loc.lat) > T.wallAt(c.loc.i, c.loc.lat) + .4 ? 'outside' : c.y < c.loc.y - 4 || T.gap && c.s > T.gap.s && c.s < T.gap.end && c.y < c.loc.cy - 1.3 ? 'below' : c.y > c.loc.y + 40 ? 'above' : ''; if (why) this.reset(c, why);
    if (!c.finish && c.prog >= this.laps * T.L) { c.finish = this.t; this.emit('finish', c); this.send({ k: 'fin', id: c.id, t: this.t }); }
    let dft = false; const v = speed(c); if (v > 25 && !T.open) for (const o of this.cars) if (o !== c && !o.out) { const g = o.prog - c.prog; if (g > 4 && g < 26 * c.mod.draft && abs(o.loc.lat - c.loc.lat) < 2.2 * c.mod.draft) dft = true; } c.draft = cl(c.draft + (dft ? H : -H * 2), 0, 1); if (dft) c.tank = min(1, c.tank + H * .07 * c.mod.draft ** 2);
  }
  /** Remote car: steer its body onto the last packet, but leave the solver free to bounce it off local cars. */
  follow(c) {
    const T = this.track, n = c.net, b = c.body; if (n) {
      const t = min(.45, n.age += H), k = 9, x = n.x + n.vx * t, y = n.y + n.vy * t, z = n.z + n.vz * t, far = hypot(x - c.x, z - c.z) > 18; if (far) b.setTranslation({ x, y, z }, true);
      b.setLinvel(far ? { x: n.vx, y: 0, z: n.vz } : { x: n.vx + (x - c.x) * k, y: n.vy + (y - c.y) * k, z: n.vz + (z - c.z) * k }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true);
      const e = 1 - exp(-14 * H), q = c.q, s = q.x * n.q.x + q.y * n.q.y + q.z * n.q.z + q.w * n.q.w < 0 ? -1 : 1, r = {}; let l = 0; for (const i of 'xyzw') { r[i] = q[i] + (n.q[i] * s - q[i]) * e; l += r[i] ** 2; } l = sqrt(l); for (const i of 'xyzw') r[i] /= l; b.setRotation(r, true);
      c.steer = n.steer; c.wheel = -n.steer * .3; c.prog = n.prog + (n.vx * c.loc.tx + n.vz * c.loc.tz) * t; c.boosting = c.nitro || c.boost > 0; c.slip = c.drifting ? 6 : 0;
    }
    c.loc = T.locate(c.x, c.z, n && hypot(n.x - c.x, n.z - c.z) < 18 ? c.loc.i : -1, c.y); c.s = c.loc.s; const d = c.y - c.loc.y; c.susp = [d, d, d, d].map(v => cl(v, -.05, .3)); c.air = d > .35 ? c.air + H : 0;
  }
  pickups() {
    const T = this.track;
    const rare = 6 / this.rules.pick; for (const l of [this.orbs, this.cans, this.drops]) for (const b of l) if (b.off) b.off = max(0, b.off - H);
    for (const c of this.cars) {
      if (c.blaze > 0 && (c.fire = (c.fire || 0) + H) > .09) { c.fire = 0; const x = c.x - sin(c.h) * 2.6, z = c.z - cos(c.h) * 2.6; this.hazard({ k: 'fire', own: c.id, x, y: T.locate(x, z, c.loc.i, c.y).y, z, r: 1.7, life: 4.5 }); }
      if (!c.local || c.out) continue;
      for (const b of this.orbs) if (!b.off && abs(c.x - b.x) < 2.3 && hypot(b.x - c.x, b.z - c.z) < 2.3 && abs(c.y - b.y) < 3) {
        b.off = rare; this.emit('orb', c, b); if (c.finish) continue;
        if (c.item || c.offer) { const was = c.tank; c.tank = min(1, c.tank + .35); this.emit('spare', c, c.tank - was); } else { c.offer = this.roll(c); c.offerT = 4; if (c.bot) this.pick(c, Math.floor(rnd() * 3)); }
      }
      for (const b of this.cans) if (!b.off && abs(c.x - b.x) < 2.2 && hypot(b.x - c.x, b.z - c.z) < 2.2 && abs(c.y - b.y) < 3) { b.off = rare; c.tank = min(1, c.tank + .4); this.emit('can', c, b); }
      for (const b of this.drops) if (!b.off && abs(c.x - b.x) < 2.6 && hypot(b.x - c.x, b.z - c.z) < 2.6 && abs(c.y - b.y) < 3) { this.grab(c, b); this.send({ k: 'drop', id: c.id, n: b.n }); }
      if (c.offer && (c.offerT -= H) <= 0) this.pick(c, 0);
      if (!c.air) for (const p of T.pads) if ((T.open ? hypot(c.x - p.x, c.z - p.z) < 2.8 : abs(T.wrap(c.s - p.s)) < 3 && abs(c.loc.lat - p.lat) < 2.2) && c.boost < .8) { c.boost = 1.1; c.tank = min(1, c.tank + .12); this.emit('pad', c); }
      for (const h of this.hazards) if ((h.own !== c.id || h.t > 1.5) && hypot(h.x - c.x, h.z - c.z) < h.r && abs(c.y - h.y) < 1 && c.ghost <= 0 && !this.mates(c, this.get(h.own))) { if (h.k === 'oil') { if (!c.slick) { this.emit('slip', c, h.own); this.blame(c, h.own, 'oil'); this.riot.gain(this.get(h.own) || {}, RIOT.skill, 'skill', c); } c.slick = .9; } else { c.dragT = 5; if (!c.burn || this.t - c.burn > .5) { c.burn = this.t; if (c.shield <= 0) this.blame(c, h.own, 'fire'), this.riot.gain(this.get(h.own) || {}, RIOT.skill, 'skill', c), this.hurt(c, 5, [0, -1, 0], h.own); } } }
    }
    for (const h of this.hazards) h.t += H; if (this.hazards.length) this.hazards = this.hazards.filter(h => h.t < h.life);
  }
  /** A mode pickup is taken: gone for everyone, good for whoever took it. */
  grab(c, b) { b.off = 1e9; if (c.local) { if (b.k === 'repair') this.heal(c, 45); else if (b.k === 'nitro') c.tank = 1; else if (b.k === 'armor') c.shield = max(c.shield, 12); else this.riot.gain(c, 35); } this.emit('drop', c, b); }
  roll(c) { // Leaders get defence, chasers get attack.
    const f = this.rank().indexOf(c) / max(1, this.cars.length - 1), w = { surge: 1 + f, missile: f * 2.2, shield: 1.4 - f * .6, shock: 1, oil: 1.8 - f * 1.5, grapple: f * 2, ghost: .9, repair: (110 - c.hp) / 40, leap: .7, emp: f * 1.6 }, o = [];
    while (o.length < 3) { const pool = PICKUPS.filter(k => !o.includes(k) && w[k] > .05); let r = rnd() * pool.reduce((s, k) => s + w[k], 0); o.push(pool.find(k => (r -= w[k]) <= 0) || pool[0]); } return o;
  }
  hunt() {
    const T = this.track; for (const m of this.missiles) {
      m.t += H; if (T.open) { this.seek(m); continue; } m.v = min(112, m.v + 40 * H); m.s += m.v * H; const o = m.to >= 0 && this.get(m.to); if (o) { m.lat += cl(o.loc.lat - m.lat, -9 * H, 9 * H); const g = T.wrap(o.s - m.s); if (g < 2.5 && g > -14) { m.t = 99; this.emit('boom', o, m.own); this.strike(o, sin(o.h) * -6, 5.5, cos(o.h) * -6, 24, m.own, 'skill'); } }
      const p = T.at(m.s, m.lat); m.x = p.x; m.y = p.y + .9; m.z = p.z; m.h = p.h; if (o?.out || o?.finish || m.t > (o ? 9 : 2.5)) m.t = 99;
    } if (this.missiles.length) this.missiles = this.missiles.filter(m => m.t < 99);
  }

  /** A missile in an open arena flies itself: turns towards its rival, ends at the first wall. */
  seek(m) {
    const T = this.track, o = m.to >= 0 && this.get(m.to); m.v = min(58, m.v + 30 * H); if (o) { m.h += cl(angDiff(atan2(o.x - m.x, o.z - m.z), m.h), -2.4 * H, 2.4 * H); m.y += cl(o.y + .7 - m.y, -7 * H, 7 * H); } m.x += sin(m.h) * m.v * H; m.z += cos(m.h) * m.v * H;
    if (o && hypot(o.x - m.x, o.z - m.z) < 2.6 && abs(o.y - m.y) < 3) { m.t = 99; this.emit('boom', o, m.own); this.strike(o, sin(m.h) * 6, 5, cos(m.h) * 6, 24, m.own, 'skill'); } else if (o?.out || m.t > (o ? 5 : 2) || T.blocked(m.x, m.z, m.y - .4, 0)) m.t = 99;
  }

  /* ---------- bots ---------- */
  think(c, target) { const t = this.probe && performance.now(), r = this.track.open ? thinkField(this, c) : think(this, c, target); if (t) this.probe('ai', performance.now() - t); return r; }

  /* ---------- network packets ---------- */
  pack(c) { const r = (v, d = 100) => Math.round(v * d) / d; return [c.id, r(c.x), r(c.y), r(c.z), r(c.q.x, 1e3), r(c.q.y, 1e3), r(c.q.z, 1e3), r(c.q.w, 1e3), r(c.vx), r(c.vy), r(c.vz), r(c.steer), c.drifting | c.nitro << 1 | (c.out > 0) << 2 | c.off << 3, r(c.prog), r(c.hp, 1), Math.floor(c.energy), r(c.riot, 10)]; }
  unpack(a) {
    if (!Array.isArray(a) || a.length !== 17 || !a.every(Number.isFinite)) return; const c = this.get(a[0]); if (!c || c.local || c.gone) return;
    const [, x, y, z, qx, qy, qz, qw, vx, vy, vz, steer, f, prog, hp, en, ri] = a, l = hypot(qx, qy, qz, qw); if (l < .5 || max(abs(x), abs(y), abs(z)) > 5000 || hypot(vx, vy, vz) > 250) return;
    c.net = { x, y, z, q: { x: qx / l, y: qy / l, z: qz / l, w: qw / l }, vx, vy, vz, steer: cl(steer, -1, 1), prog, age: .04 }; c.drifting = !!(f & 1); c.nitro = !!(f & 2); const out = f & 4 ? 1 : 0; if (out && !c.out) this.emit('wreck', c); if (!out && c.out) this.emit('fixed', c); c.out = out; c.off = !!(f & 8); c.hp = cl(hp, 0, 100); this.riot.sync(c, cl(en, 0, 100), cl(ri, 0, RIOT.time));
  }
  /** A friend is back (or somebody else runs the bots now): this car follows packets again. bot = who sits in it. */
  release(c, bot = false) { c.local = false; c.bot = bot; c.cover = false; c.net = null; c.body.setGravityScale(0, true); }
  /** The race as it stands, for somebody who joins late or comes back. */
  snapshot() { return { t: this.t, cars: this.cars.map(c => [this.pack(c), c.finish, Math.round(c.tank * 100) / 100]) }; }
  /** The host's clock. Small differences are left alone; after a pause or a hidden tab this brings weather, events and roads back in step. */
  sync(t) { if (this.live && Number.isFinite(t) && t >= 0 && t < 7200 && abs(t - this.t) > .5) this.t = t; }
  /** Take over a snapshot: your own car goes where the bot has brought it, the others follow. */
  restore(s) {
    if (!s || !Number.isFinite(s.t) || s.t < 0 || !Array.isArray(s.cars)) return false; this.t = s.t;
    for (const row of s.cars.slice(0, this.cars.length)) { const a = row?.[0], c = Array.isArray(a) && a.length === 17 && a.every(Number.isFinite) && this.get(a[0]); if (!c || max(abs(a[1]), abs(a[2]), abs(a[3])) > 5000) continue; if (Number.isFinite(row[1]) && row[1] > 0 && !c.finish) c.finish = row[1]; if (!c.local) { this.unpack(a); continue; }
      const T = this.track, l = hypot(a[4], a[5], a[6], a[7]) || 1, h = Math.atan2(2 * (a[4] * a[6] + a[7] * a[5]) / l / l, 1 - 2 * (a[4] ** 2 + a[5] ** 2) / l / l), v = min(90, hypot(a[8], a[10])), q = T.open ? null : T.locate(a[1], a[3], -1, a[2]), p = T.open ? T.pose(a[1], a[3], h, a[2]) : T.at(q.s, cl(q.lat, -T.wall + 1.5, T.wall - 1.5)); this.put(c, p, T.open ? h : p.h, v); c.prog = a[13]; c.hp = max(20, cl(a[14], 0, 100)); c.out = 0; c.energy = cl(a[15], 0, 100); c.tank = Number.isFinite(row[2]) ? cl(row[2], 0, 1) : c.tank; c.ghost = max(c.ghost, 1.8); }
    return true;
  }
  /** A friend disconnected: the bots take over their car. */
  adopt(c) { c.cover = !c.bot; if (c.gone) { c.local = c.bot = true; return; } const was = c.out > 0 || !(c.hp > 0); c.local = c.bot = true; this.riot.adopt(c); c.out = 0; c.body.setGravityScale(1, true); if (was) { c.hp = 100; if (this.mode?.back(c) ?? true) this.reset(c, 'destroyed'); else c.out = .1; } }
}
