// Race simulation: rigid-body cars on Rapier with tyre and suspension forces, crashes and damage, bots, skills, laps.
// No rendering, so it runs headless in tests. Every player simulates only their own car (the host also runs bots).
import RAPIER from '@dimforge/rapier3d-compat';
import { angDiff, N } from './track.js';
import { CARS, DRIVERS, SKILLS, PICKUPS, COOLDOWN } from './roster.js';
import { VOICES, spin } from './voices.js';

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

export function newCar(id, cfg, slot, local, bot) {
  const st = CARS[cfg.body] || CARS[0], pk = { top: 1, acc: 1, tough: 1, drift: 1, calm: 1, cold: 0, ...DRIVERS[cfg.driver]?.perk }, c = { pk, id, cfg, slot, local, bot, st, top: (56 + st.sp * .28) * pk.top, acc: (7 + st.ac * .055) * pk.acc, pow: (330 + st.ac * 2.6) * pk.acc, mu: 1.42 + st.gr * .0072, V: VOICES[cfg.body] || VOICES[0], eng: {}, shift: null, gasK: 0, brakeK: 0, m0: 850 + st.ma * 9, tough: (1.35 - st.ma * .006) * pk.tough };
  Object.assign(c, { x: 0, y: 0, z: 0, q: yaw(0), h: 0, vx: 0, vy: 0, vz: 0, steer: 0, air: 0, drifting: false, nitro: false, tank: .4, hp: 100, out: 0, cool: 6, item: null, offer: null, finish: 0, prog: 0, s: 0, draft: 0, stuck: 0, flip: 0,
    susp: [0, 0, 0, 0], slip: 0, off: false, ai: { lat: 0, t: 0, wob: 0, skill: .94 + rnd() * .06, use: 2 }, net: null, vis: { x: 0, y: 0, z: 0, q: yaw(0) } });
  for (const k of TIMERS) c[k] = 0; return c;
}

const ZONE = { sand: [.68, 3.4], water: [.62, 2.2], ice: [.4, 0] }; // grip multiplier, extra drag
export class Race {
  /** emit(type, car, data) drives effects; send(event) shares an event with other players. */
  constructor(track, cars, { emit = () => {}, send = () => {}, laps = LAPS, props = [] } = {}) {
    Object.assign(this, { track, cars, emit, send, laps, t: 0, live: false, acc: 0, resets: [], next: 0, missiles: [], hazards: [], orbs: track.orbs.map(o => ({ ...o, off: 0 })), cans: track.cans.map(o => ({ ...o, off: 0 })) });
    const w = this.world = new RAPIER.World({ x: 0, y: -G, z: 0 }), W = track.wall, F = RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES; w.timestep = H;
    const mesh = (prof, fr) => w.createCollider(RAPIER.ColliderDesc.trimesh(...track.strip(prof, 2), F).setFriction(fr).setRestitution(.12).setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min).setCollisionGroups(mask(GROUND, CAR | PROP)));
    mesh([[-W - 8, 0], [-track.half, 0], [track.half, 0], [W + 8, 0]], .5); mesh([[-W, 60], [-W, -1]], .12); mesh([[W, -1], [W, 60]], .12); // far taller than any jump, so nobody leaves the arena
    for (const c of cars) {
      const p = track.at(track.L - 9 - c.slot * 7, c.slot % 2 ? 3.6 : -3.6), b = c.body = w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setCcdEnabled(true).setCanSleep(false).setGravityScale(c.local ? 1 : 0)); this.mass(c, 1);
      c.col = w.createCollider(RAPIER.ColliderDesc.roundCuboid(.85, .26, 2.1, .1).setTranslation(0, .62, 0).setDensity(0).setFriction(.3).setRestitution(.18).setCollisionGroups(DRIVE), b);
      c.loc = p; this.put(c, p, p.h, 0); c.prog = p.s - track.L; c.vis = { x: c.x, y: c.y, z: c.z, q: c.q };
    }
    this.props = props.map(p => { const b = w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x, p.y + p.h / 2 + .02, p.z).setSleeping(true)); w.createCollider(RAPIER.ColliderDesc.cylinder(p.h / 2, p.r).setMass(p.m).setFriction(.7).setRestitution(.3).setCollisionGroups(mask(PROP, GROUND | CAR | PROP)), b); return { ...p, body: b }; });
  }
  free() { this.world?.free(); this.world = null; }
  mass(c, k) { c.m = c.m0 * k; c.body.setAdditionalMassProperties(c.m, { x: 0, y: .36, z: 0 }, { x: c.m * 1.55, y: c.m * 1.75, z: c.m * .42 }, { x: 0, y: 0, z: 0, w: 1 }, true); }
  put(c, p, h, v) {
    const b = c.body, q = yaw(h); b.setTranslation({ x: p.x, y: p.y + .02, z: p.z }, true); b.setRotation(q, true); b.setLinvel({ x: p.tx * v, y: 0, z: p.tz * v }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true);
    Object.assign(c, { x: p.x, y: p.y, z: p.z, q, h, vx: p.tx * v, vy: 0, vz: p.tz * v, loc: p, s: p.s, prev: null });
  }
  /** why: flipped, stuck, outside, below, above, destroyed, manual or invalid. Kept in `resets` for tools/resets.mjs. */
  reset(c, why = 'manual') {
    const v = speed(c), near = { zone: c.zone || null, hazards: this.hazards.filter(h => hypot(h.x - c.x, h.z - c.z) < 12).length, cars: this.cars.filter(o => o !== c && hypot(o.x - c.x, o.z - c.z) < 12).length, ramp: this.track.ramps.some(r => { const d = this.track.wrap(c.s - r.s); return d > -5 && d < r.len + 60; }) };
    if (this.resets.length < 200) this.resets.push({ why, track: this.track.def.id, t: +this.t.toFixed(2), s: Math.round(c.s), lat: +c.loc.lat.toFixed(1), dy: +(c.y - c.loc.y).toFixed(1), v: +v.toFixed(1), car: c.id, type: c.st.name, hits: [...(c.hits || [])], near });
    // Never into the hole. Whoever fell in goes on from the far side; whoever stopped short of it goes back for a run-up, so a reset never beats the jump.
    const g = this.track.gap, again = this.t - (c.resetAt ?? -9) < 4 && !!c.resetAt; let s = c.s; if (g && s > g.s - 45 && s < g.end + 2) s = s > g.s || why === 'below' ? g.end + 8 : g.s - 110; else if (again) s -= 10; // twice in a row: try a different spot, never further ahead
    const lats = again ? [0, 3.5, -3.5] : [cl(c.loc.lat, -4, 4), 0, 3.5, -3.5], free = l => { const p = this.track.at(s, l); return !this.cars.some(o => o !== c && !o.out && hypot(o.x - p.x, o.z - p.z) < 5); };
    c.prog += s - c.s; c.resetAt = this.t; const p = this.track.at(s, lats.find(free) ?? lats[0]); this.put(c, p, p.h, s === c.s ? 9 : 4); c.ghost = max(c.ghost, 1.8); c.stuck = c.flip = 0; this.emit('reset', c, { why });
  }
  /** Side wind right now, 0..1: comes and goes so you can time it. */
  gust() { return max(0, sin(this.t * .62) + sin(this.t * .27 + 1)) / 2; }
  get(id) { return this.cars.find(c => c.id === id); }
  rank() { return [...this.cars].sort((a, b) => a.finish && b.finish ? a.finish - b.finish || b.prog - a.prog || a.id - b.id : a.finish ? -1 : b.finish ? 1 : b.prog - a.prog); }

  /* ---------- skills ---------- */
  pick(c, i) { if (!c.offer?.[i]) return; c.item = c.offer[i]; c.offer = null; this.emit('pick', c); }
  use(c) { if (!c.item || c.out || c.finish || !this.live) return; const k = c.item; c.item = null; this.cast(c, k); }
  ability(c) { if (c.cool > 0 || c.out || c.finish || !this.live) return; c.cool = COOLDOWN[c.st.ab]; this.cast(c, c.st.ab, 1); }
  /** Closest rival within reach of a slam. */
  prey(c, r = 8) { let b = null; for (const o of this.cars) if (o !== c && !o.out && !o.finish && !o.ghost) { const d = hypot(o.x - c.x, o.y - c.y, o.z - c.z); if (d < r) { r = d; b = o; } } return b; }
  /** Attack with the car itself: spend nitro to lunge into the nearest rival. Returns false when it cannot. */
  slam(c) {
    if (!this.live || c.slamCd > 0 || c.out || c.finish || c.ghost > 0 || c.air > .2 || c.tank < .2) return false; const o = this.prey(c); if (!o) return false;
    c.tank -= .2; c.slamCd = 4; const e = { k: 'slam', id: c.id, to: o.id }; this.event(e); this.send(e); return true;
  }
  cast(c, k, sig = 0) {
    const e = { k, id: c.id, sig, n: `${c.id}-${++this.next}` };
    if (k === 'missile' || k === 'grapple') { const t = this.cars.filter(o => o !== c && !o.finish && o.prog > c.prog).sort((a, b) => a.prog - b.prog)[0]; e.to = t && t.prog - c.prog < (k === 'missile' ? 320 : 130) ? t.id : -1; }
    this.event(e); this.send(e);
  }
  /** Applies a skill event, local or received. Timers run everywhere for visuals; forces and damage only touch local cars. */
  event(e) {
    const c = this.get(e.id); if (!c || typeof e.k !== 'string') return; const T = this.track, others = this.cars.filter(o => o !== c && !o.out), near = r => others.filter(o => hypot(o.x - c.x, o.z - c.z) < r);
    if (e.k === 'hit') { if (!c.local && Array.isArray(e.d) && e.d.length === 3 && e.d.every(Number.isFinite) && e.a > 0) this.emit('crash', c, { a: min(40, e.a), d: e.d.map(v => cl(v, -1, 1)) }); return; }
    if (e.k === 'slam') { c.slam = c.local ? .7 : 1; c.slamTo = this.get(e.to) || null; this.emit('slam', c); return; } // friends get a little longer to cover network delay
    if (e.k === 'bash') { const o = this.get(e.to); if (!o || !o.local || o === c || c.local || !(c.slam > 0) || o.out) return; const X = o.x - c.x, Z = o.z - c.z, l = hypot(X, Z) || 1; if (l > 16) return; c.slam = 0; this.emit('slammed', o, c); this.shove(o, X / l, Z / l); this.strike(o, 0, .5, 0, 12, c.id); return; }
    if (e.k === 'down') { const a = this.get(e.by); if (a && a !== c) { if (a.local && !a.out) { a.tank = 1; a.hp = min(100, a.hp + 30); } this.emit('down', a, c); } return; }
    if (!Object.hasOwn(SKILLS, e.k)) return;
    const S = {
      surge: () => { c.boost = 3.1; }, shield: () => { c.shield = 8; c.boost = max(c.boost, .6); }, ghost: () => { c.ghost = 5; c.boost = max(c.boost, .8); }, rail: () => { c.rail = 6; c.boost = max(c.boost, .8); }, titan: () => { c.titan = 6; c.boost = max(c.boost, 2); this.mass(c, 3); }, blaze: () => { c.blaze = 3.2; c.boost = max(c.boost, 1.2); }, well: () => { c.well = 3; c.boost = max(c.boost, 1.6); },
      repair: () => { if (c.local) c.hp = 100; c.boost = max(c.boost, .7); }, leap: () => { if (c.local) this.kick(c, sin(c.h) * 8, 5.5, cos(c.h) * 8); c.boost = max(c.boost, 1.6); },
      missile: () => { if (this.missiles.length < 24) this.missiles.push({ n: String(e.n), own: c.id, to: Number.isInteger(e.to) ? e.to : -1, s: c.s + 4, lat: c.loc.lat, t: 0, v: 55 + speed(c) }); },
      grapple: () => { c.hookTo = this.get(e.to) || null; if (c.hookTo) c.hook = 1.7; else c.boost = 1.2; },
      shock: () => { for (const o of near(26)) { const dx = o.x - c.x, dz = o.z - c.z, d = hypot(dx, dz) || 1, p = 6 + 11 * (1 - d / 26); this.strike(o, dx / d * p, 4, dz / d * p, 10, c.id); } },
      emp: () => { for (const o of others) if (o.prog > c.prog && o.prog - c.prog < 190 && !this.blocked(o)) { o.emp = 2.3; this.emit('zapped', o, c); } },
      oil: () => { for (const d of [5, 12, 19]) { const p = T.at(c.s - d, c.loc.lat + (d === 12 ? 2 : -1)); this.hazard({ k: 'oil', own: c.id, x: p.x, y: p.y, z: p.z, r: 2.6, life: 14 }); } },
      warp: () => { this.emit('warp', c); if (c.local) { const g = T.gap, far = g && c.s + 32 > g.s - 30 && c.s < g.end ? g.end + 6 - c.s : 32, v = max(30, speed(c)); this.put(c, T.at(c.s + far, cl(c.loc.lat, -5, 5)), T.at(c.s + far).h, v); c.prog += far; } c.ghost = max(c.ghost, 1.2); },
    };
    S[e.k](); if (e.sig && e.k === c.st.ab) for (const [k, v] of Object.entries(c.st.tw)) if (k === 'tank') c.tank = min(1, c.tank + v); else if (k === 'hp') { if (c.local) c.hp = min(100, c.hp + v); } else c[k] = max(c[k], v);
    this.emit('skill', c, { k: e.k, sig: !!e.sig });
  }
  hazard(o) { if (this.hazards.length < 220) this.hazards.push({ ...o, t: 0, n: ++this.next }); }
  kick(c, x, y, z) { c.body.applyImpulse({ x: x * c.m, y: y * c.m, z: z * c.m }, true); c.noise = .05; }
  /** True (and uses up the shield) when a car is protected. */
  blocked(c) { if (c.ghost > 0) return true; if (c.shield > 0) { c.shield = 0; this.emit('blocked', c); return true; } return false; }
  strike(c, x, y, z, dmg, by) { if (this.blocked(c) || !c.local) return; this.blame(c, by); dmg *= c.pk.calm; const k = (c.titan ? .3 : 1) * c.pk.calm; this.kick(c, x * k, y * k, z * k); c.body.applyTorqueImpulse({ x: 0, y: (rnd() - .5) * 7 * c.m * k, z: (rnd() - .5) * 1.5 * c.m * k }, true); this.hurt(c, dmg, unrot(c.q, -x, -y, -z)); }
  /** A slam throws the rival sideways and leaves their tyres sliding for a moment. */
  shove(o, x, z) { if (o.ghost > 0 || o.shield > 0) return; const p = (o.titan ? 1.5 : 6) * o.pk.calm; this.kick(o, x * p, 0, z * p); if (!o.titan) o.slick = max(o.slick, .28 * o.pk.calm); }
  /** Remember who hit a car last, so a wreck within 4 s counts as their takedown. */
  blame(c, by) { if (by !== undefined && by !== c.id) { c.by = by; c.byT = 4; } }
  /** Damage from direction d (car space, pointing at the side that was hit). */
  hurt(c, a, d) {
    if (c.out || !c.local) return; const l = hypot(...d) || 1, e = { k: 'hit', id: c.id, a: +a.toFixed(1), d: d.map(v => +(v / l).toFixed(2)) }; if (!c.finish) c.hp -= a * c.tough * (c.titan ? .3 : 1); this.emit('crash', c, e); this.send(e); (c.hits ??= []).push({ t: +this.t.toFixed(1), a: e.a, by: c.byT > 3.9 ? c.by : null }); if (c.hits.length > 4) c.hits.shift();
    if (c.hp <= 0) { c.hp = 0; c.out = 2.6; c.offer = null; this.kick(c, 0, 5, 0); c.body.applyTorqueImpulse({ x: (rnd() - .5) * 5 * c.m, y: 0, z: (rnd() - .5) * 4 * c.m }, true); this.emit('wreck', c); if (c.byT > 0) { const k = { k: 'down', id: c.id, by: c.by }; c.byT = 0; this.event(k); this.send(k); } }
  }

  /* ---------- stepping ---------- */
  tick(dt, inputs = {}) {
    if (!this.world) return; this.acc += min(dt, 1.6);
    while (this.acc >= H) { this.acc -= H; this.sub(inputs); }
    const f = this.acc / H;
    for (const c of this.cars) { const a = c.prev || c, v = c.vis, n = {}; for (const k of 'xyz') v[k] = a[k] + (c[k] - a[k]) * f; const s = a.q.x * c.q.x + a.q.y * c.q.y + a.q.z * c.q.z + a.q.w * c.q.w < 0 ? -1 : 1; let l = 0; for (const k of 'xyzw') { n[k] = a.q[k] + (c.q[k] * s - a.q[k]) * f; l += n[k] ** 2; } l = sqrt(l); for (const k of 'xyzw') n[k] /= l; v.q = n; }
  }
  sub(inputs) {
    const { cars, emit, track: T, world } = this, dt = H; if (this.live) this.t += dt; const windy = T.def.wind && this.live && this.gust() > .3; if (windy && !this.windy) for (const c of cars) if (c.local && !c.bot) emit('gust', c); this.windy = windy;
    const lead = max(...cars.filter(c => !c.bot).map(c => c.prog), -1e9);
    for (const c of cars) {
      if (c.hitCd <= 0) c.hitMax = 0; const ti = c.titan; for (const k of TIMERS) if (c[k] > 0) c[k] = max(0, c[k] - dt); if (ti > 0 && !c.titan) this.mass(c, 1);
      c.cool = this.live ? max(0, c.cool - dt) : c.cool; const phased = c.ghost > 0 || !!c.finish || !!c.phased && cars.some(o => o !== c && hypot(o.x - c.x, o.y - c.y, o.z - c.z) < 4.6); /* finished cars drive through the rest; nobody turns solid inside another car */ if (phased !== c.phased) { c.phased = phased; c.col.setCollisionGroups(phased ? PHASE : DRIVE); }
      if (c.local) {
        let inp = !this.live ? { ...IDLE, brake: 1 } : !c.bot && !c.finish ? { ...IDLE, ...inputs[c.id] } : this.think(c, lead > -1e8 ? lead : c.prog);
        if (c.finish) inp = { ...inp, nitro: false, top: .6 }; if (c.out > 0) { inp = IDLE; if ((c.out -= dt) <= 0) { c.out = 0; c.hp = 100; this.reset(c, 'destroyed'); emit('fixed', c); } }
        this.drive(c, inp);
      } else this.follow(c);
    }
    world.step();
    for (const c of cars) if (c.local) this.settle(c); else this.read(c);
    if (this.live) { this.pickups(); this.hunt(); }
  }

  /** Suspension, tyres, engine, aero and driving assists: everything becomes impulses on the rigid body. */
  drive(c, inp) {
    const T = this.track, b = c.body, q = c.q, dt = H, m = c.m, w = b.angvel(), v = speed(c), F = [0, 0, 0], M = [0, 0, 0];
    const up = rot(q, 0, 1, 0), fw = rot(q, 0, 0, 1), com = [c.x + up[0] * .36, c.y + up[1] * .36, c.z + up[2] * .36], fl = hypot(fw[0], fw[2]) || 1, fx = fw[0] / fl, fz = fw[2] / fl;
    const push = (f, p) => { const r = [p[0] - com[0], p[1] - com[1], p[2] - com[2]]; F[0] += f[0]; F[1] += f[1]; F[2] += f[2]; M[0] += r[1] * f[2] - r[2] * f[1]; M[1] += r[2] * f[0] - r[0] * f[2]; M[2] += r[0] * f[1] - r[1] * f[0]; };
    const vf = c.vx * fx + c.vz * fz, vl = c.vx * fz - c.vz * fx, beta = v > 4 ? atan2(vl, abs(vf)) : 0; // vl and beta: + = sliding to the left
    const verge = abs(c.loc.lat) > T.half + .6, frost = T.def.id === 'frost'; c.off = verge && c.air < .05;
    const zn = c.air < .05 && !c.titan ? T.zone(c.s, c.loc.lat) : null, [zm, zd] = zn ? ZONE[zn.k] : [1, 0]; if (zn?.k !== c.zone) { c.zone = zn?.k; if (zn) this.emit('zone', c, zn.k); }
    const cold = k => k + (1 - k) * c.pk.cold; let mu = c.mu * cold(zn?.k === 'water' && v < 22 ? .9 : zm) * (verge ? frost ? cold(.5) : .62 : frost ? cold(.93) : 1) * (c.rail ? 1.55 : 1) * (c.slick ? .28 : 1) * (c.slam > .05 ? .45 : 1), N0 = m * G / 4 + m * .0022 * v * v / 4;
    c.drifting = inp.drift && v > 11 && c.air < .1 && !c.out && (abs(c.steer) > .2 || c.drifting && abs(beta) > .08);
    // Hands and feet take time: the wheel turns slower at speed and springs back quicker, pedals travel.
    const back = inp.steer * c.steer <= 0 || abs(inp.steer) < abs(c.steer), rate = (back ? 9 : 4.2 + 3.4 * exp(-v / 22)) * dt; c.steer += cl(inp.steer - c.steer, -rate, rate);
    c.gasK += cl((inp.gas || 0) - c.gasK, -dt * 9, dt * 5); c.brakeK += cl((inp.brake || 0) - c.brakeK, -dt * 14, dt * 11); const lim = min(.56, 2.84 * mu * G / max(30, v * v) + .1), st = cl(-c.steer * lim * (c.drifting ? 1.25 : 1) + beta * (c.drifting ? .75 : .3), -.62, .62); c.wheel = st; // + = left
    c.nitro = !!inp.nitro && c.tank > 0 && !c.emp && !c.out; if (c.nitro) c.tank = max(0, c.tank - dt * .3);
    const hot = c.nitro || c.boost > 0, top = c.top * (inp.top ?? 1) * (c.draft > .3 ? 1.05 : 1), pow = c.pow * (hot ? 2.1 : 1) * (inp.top ?? 1); let a = 0;
    // Engine and gearbox: pull follows the rev range, drops while changing gear, and the engine slows the car when you lift off.
    const E = c.eng, geared = c.V.gears > 1, ev = spin(E, c.V, abs(vf) * (1 + (c.spun || 0) * .25), c.top * 1.02, c.gasK > .1, dt, false); if (ev) c.shift = ev;
    const pull = (geared ? 1.1 - 2.2 * (E.rev - .78) ** 2 : 1) * (E.wait > 0 && geared ? hot ? .6 : .25 : 1);
    if (c.gasK > 0) a = min(c.acc * (hot ? 1.55 : 1), pow / max(6, abs(vf))) * pull * c.gasK * (c.emp ? .12 : 1);
    if (!inp.brake && vf > 1) a -= (1 - c.gasK) * (.5 + 2.4 * E.rev * (geared ? 1 : .7));
    const engine = !(inp.brake);
    if (inp.brake) a = vf > 1 ? -(23 + v * .16) * c.brakeK : this.live ? (vf > -14 ? -9 * c.brakeK : 0) : -cl(vf * 20, -15, 15);
    let ground = 0, slip = 0, need = 0, have = 0; const wv = [];
    for (let i = 0; i < 4; i++) {
      const front = i < 2, o = rot(q, i % 2 ? -HW : HW, 0, front ? FZ : -FZ), p = [c.x + o[0], c.y + o[1], c.z + o[2]], rd = T.locate(p[0], p[2], c.loc.i);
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
    const cd = c.pow / c.top ** 3 * (c.draft > .3 ? .72 : 1), dr = v * v * cd + (verge && on ? 1.6 + v * .035 : .12) + (v > top ? (v - top) * .5 * (hot ? .55 : 1) : 0) + (c.emp ? 3 : 0) + (c.dragT ? c.dragT : 0) + (v > 14 ? zd : 0); c.dragT = 0;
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
      const { tx, tz, lat } = c.loc, out = sign(lat), gap = T.wall - 1.15 - abs(lat), nose = angDiff(atan2(tx, tz), c.h); if (!c.out && gap < .7 && v > 5) { const into = (c.vz * tx - c.vx * tz) * out, f = (into > -2.5 ? 15 : 0) * m * out; F[0] += tz * f; F[2] -= tx * f; if (nose * out > -.06 && abs(nose) < 1.3) M[1] += m * 1.75 * (nose * 16 + out * 1.6 - w.y * 3); }
    } else if (!c.out) { // In the air: settle level instead of tumbling, with a little steering.
      M[0] += m * (up[2] * -9 - w.x * 3.2) * 1.4; M[2] += m * (up[0] * 9 - w.z * 3.2) * .5; M[1] += m * (-c.steer * .7 - w.y) * 1.2; c.tank = min(1, c.tank + dt * .16);
      // Flights follow the road: drifting towards the edge is pushed back before the wall, and the nose turns to where you are heading.
      const { tx, tz, lat } = c.loc, side = c.vz * tx - c.vx * tz, over = lat + side * .3, edge = T.half - 2.5;
      if (abs(over) > edge) { const a = cl((over - sign(over) * edge) * -30 - side * (side * over > 0 ? 7 : 2), -110, 110) * m; F[0] -= tz * a; F[2] += tx * a; }
      if (v > 8) M[1] += m * cl(angDiff(atan2(c.vx, c.vz), c.h), -.6, .6) * 7;
    }
    if (T.def.wind && v > 12 && !T.inTunnel(c.loc.i)) { const g = this.gust() * T.def.wind * m; F[0] += g * .92; F[2] += g * .39; }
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
    const foe = hit > .8 && this.prey(c, 5.4), slammed = foe && foe.local && foe.slam > 0 && !c.slam; if (foe && c.slam > .05) { c.slam = .05; c.safe = .7; const { tx, tz } = c.loc, on = c.pre[0] * tx + c.pre[2] * tz, side = (c.vz * tx - c.vx * tz) * .3; c.body.setLinvel({ x: tx * on - tz * side, y: min(c.vy, 1), z: tz * on + tx * side }, true); this.read(c); /* the attacker drives through the hit */ if (!foe.local) { this.emit('slammed', foe, c); this.send({ k: 'bash', id: c.id, to: foe.id }); } } // the attacker's game decides; the friend's game applies it
    if (c.noise <= 0 && hit > (slammed ? .8 : 2.6) && hit > c.hitMax * 1.4 && !c.out && this.live) { const a = cl((hit - 1.8) * 1.9, .5, 45), d = unrot(c.q, -dx, -dy * .3, -dz); c.hitCd = .22; c.hitMax = hit; if (c.shield > 0) { c.shield = max(0, c.shield - 2.5); this.emit('blocked', c); } else {
        // Car against car: whoever drove into the other comes off better, and a slam much better.
        let k = 1; if (foe) {
          const X = foe.x - c.x, Z = foe.z - c.z, l = hypot(X, Z) || 1, mine = c.pre[0] * X + c.pre[2] * Z, his = -(foe.vx * X + foe.vz * Z); this.blame(c, foe.id); k = slammed ? max(1.5, 12 / a) * c.pk.calm : c.slam || c.safe ? 0 : mine > his ? .75 : 1.1;
          if (slammed) { this.emit('slammed', c, foe); this.shove(c, -X / l, -Z / l); }
        } else if (c.byT > 2.4) k = .45; // thrown into the wall by a rival: the hit itself was the punishment
        if (k) this.hurt(c, a * k, d);
      } }
    c.loc = T.locate(c.x, c.z, c.loc.i); if (abs(T.wrap(c.loc.s - c.s)) > 40) c.loc = T.locate(c.x, c.z); const ds = T.wrap(c.loc.s - c.s); c.prog += ds; c.s = c.loc.s;
    if (was > .5 && !c.air) { this.emit('land', c, { t: was }); } c.air0 = c.air;
    if (!this.live || c.out) return;
    const up = 1 - 2 * (c.q.x ** 2 + c.q.z ** 2); c.flip = up < .35 && c.air < 9 ? c.flip + H : 0; if (c.bot || c.finish) c.stuck = speed(c) < 3 ? c.stuck + H : 0;
    const why = c.flip > 1.3 ? 'flipped' : c.stuck > 2.4 ? 'stuck' : abs(c.loc.lat) > T.wall + .4 ? 'outside' : c.y < c.loc.y - 4 || T.gap && c.s > T.gap.s && c.s < T.gap.end && c.y < c.loc.cy - 1.3 ? 'below' : c.y > c.loc.y + 40 ? 'above' : ''; if (why) this.reset(c, why);
    if (!c.finish && c.prog >= this.laps * T.L) { c.finish = this.t; this.emit('finish', c); this.send({ k: 'fin', id: c.id, t: this.t }); }
    let dft = false; const v = speed(c); if (v > 25) for (const o of this.cars) if (o !== c) { const g = o.prog - c.prog; if (g > 4 && g < 26 && abs(o.loc.lat - c.loc.lat) < 2.2) dft = true; } c.draft = cl(c.draft + (dft ? H : -H * 2), 0, 1); if (dft) c.tank = min(1, c.tank + H * .07);
  }
  /** Remote car: steer its body onto the last packet, but leave the solver free to bounce it off local cars. */
  follow(c) {
    const T = this.track, n = c.net, b = c.body; if (n) {
      const t = min(.45, n.age += H), k = 9, x = n.x + n.vx * t, y = n.y + n.vy * t, z = n.z + n.vz * t, far = hypot(x - c.x, z - c.z) > 18; if (far) b.setTranslation({ x, y, z }, true);
      b.setLinvel(far ? { x: n.vx, y: 0, z: n.vz } : { x: n.vx + (x - c.x) * k, y: n.vy + (y - c.y) * k, z: n.vz + (z - c.z) * k }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true);
      const e = 1 - exp(-14 * H), q = c.q, s = q.x * n.q.x + q.y * n.q.y + q.z * n.q.z + q.w * n.q.w < 0 ? -1 : 1, r = {}; let l = 0; for (const i of 'xyzw') { r[i] = q[i] + (n.q[i] * s - q[i]) * e; l += r[i] ** 2; } l = sqrt(l); for (const i of 'xyzw') r[i] /= l; b.setRotation(r, true);
      c.steer = n.steer; c.wheel = -n.steer * .3; c.prog = n.prog + (n.vx * c.loc.tx + n.vz * c.loc.tz) * t; c.boosting = c.nitro || c.boost > 0; c.slip = c.drifting ? 6 : 0;
    }
    c.loc = T.locate(c.x, c.z, n && hypot(n.x - c.x, n.z - c.z) < 18 ? c.loc.i : -1); c.s = c.loc.s; const d = c.y - c.loc.y; c.susp = [d, d, d, d].map(v => cl(v, -.05, .3)); c.air = d > .35 ? c.air + H : 0;
  }
  pickups() {
    const T = this.track;
    for (const l of [this.orbs, this.cans]) for (const b of l) if (b.off) b.off = max(0, b.off - H);
    for (const c of this.cars) {
      if (c.blaze > 0 && (c.fire = (c.fire || 0) + H) > .09) { c.fire = 0; const x = c.x - sin(c.h) * 2.6, z = c.z - cos(c.h) * 2.6; this.hazard({ k: 'fire', own: c.id, x, y: T.locate(x, z, c.loc.i).y, z, r: 1.7, life: 4.5 }); }
      if (!c.local || c.out) continue;
      for (const b of this.orbs) if (!b.off && abs(c.x - b.x) < 2.3 && hypot(b.x - c.x, b.z - c.z) < 2.3 && c.y - b.y < 3) {
        b.off = 6; this.emit('orb', c, b); if (c.finish) continue;
        if (c.item || c.offer) c.tank = min(1, c.tank + .35); else { c.offer = this.roll(c); c.offerT = 4; if (c.bot) this.pick(c, Math.floor(rnd() * 3)); }
      }
      for (const b of this.cans) if (!b.off && abs(c.x - b.x) < 2.2 && hypot(b.x - c.x, b.z - c.z) < 2.2 && c.y - b.y < 3) { b.off = 6; c.tank = min(1, c.tank + .4); this.emit('can', c, b); }
      if (c.offer && (c.offerT -= H) <= 0) this.pick(c, 0);
      if (!c.air) for (const p of T.pads) if (abs(T.wrap(c.s - p.s)) < 3 && abs(c.loc.lat - p.lat) < 2.2 && c.boost < .8) { c.boost = 1.1; c.tank = min(1, c.tank + .12); this.emit('pad', c); }
      for (const h of this.hazards) if ((h.own !== c.id || h.t > 1.5) && hypot(h.x - c.x, h.z - c.z) < h.r && c.y - h.y < 1 && c.ghost <= 0) { if (h.k === 'oil') { if (!c.slick) this.emit('slip', c); c.slick = .9; } else { c.dragT = 5; if (!c.burn || this.t - c.burn > .5) { c.burn = this.t; if (c.shield <= 0) this.blame(c, h.own), this.hurt(c, 5, [0, -1, 0]); } } }
    }
    for (const h of this.hazards) h.t += H; if (this.hazards.length) this.hazards = this.hazards.filter(h => h.t < h.life);
  }
  roll(c) { // Leaders get defence, chasers get attack.
    const f = this.rank().indexOf(c) / max(1, this.cars.length - 1), w = { surge: 1 + f, missile: f * 2.2, shield: 1.4 - f * .6, shock: 1, oil: 1.8 - f * 1.5, grapple: f * 2, ghost: .9, repair: (110 - c.hp) / 40, leap: .7, emp: f * 1.6 }, o = [];
    while (o.length < 3) { const pool = PICKUPS.filter(k => !o.includes(k) && w[k] > .05); let r = rnd() * pool.reduce((s, k) => s + w[k], 0); o.push(pool.find(k => (r -= w[k]) <= 0) || pool[0]); } return o;
  }
  hunt() {
    const T = this.track; for (const m of this.missiles) {
      m.t += H; m.v = min(112, m.v + 40 * H); m.s += m.v * H; const o = m.to >= 0 && this.get(m.to); if (o) { m.lat += cl(o.loc.lat - m.lat, -9 * H, 9 * H); const g = T.wrap(o.s - m.s); if (g < 2.5 && g > -14) { m.t = 99; this.emit('boom', o); this.strike(o, sin(o.h) * -6, 5.5, cos(o.h) * -6, 24, m.own); } }
      const p = T.at(m.s, m.lat); m.x = p.x; m.y = p.y + .9; m.z = p.z; m.h = p.h; if (o?.out || o?.finish || m.t > (o ? 9 : 2.5)) m.t = 99;
    } if (this.missiles.length) this.missiles = this.missiles.filter(m => m.t < 99);
  }

  /* ---------- bots ---------- */
  think(c, target) {
    const T = this.track, a = c.ai, v = speed(c), n = Math.floor(c.s / T.DS), dt = H, gap = target - c.prog, band = cl(gap / 260, -.09, .1); a.t -= dt; if (a.t < 0) { a.t = 1 + rnd() * 2.5; a.wob = (rnd() - .5) * 5; }
    if (!((a.n = (a.n || 0) + 1) % 6) || !a.out) { // plan at 20 Hz
      let k = 0; a.vmax = 200; for (let d = 6, i = 0; d < 150; d += 8, i++) { const q = abs(T.K[(n + Math.floor(d / T.DS)) % N]); if (i < 8) k += T.K[(n + Math.floor(d / T.DS)) % N] / 8; const mu = c.mu * (T.def.id === 'frost' ? .93 : 1) * .87, vc = sqrt(mu * G / max(.0012, q - mu * .0022)); a.vmax = min(a.vmax, sqrt(vc * vc + 2 * 15 * max(0, d - 8))); } a.k = abs(k);
      let lat = cl(-k * 420, -.62, .62) * T.half + a.wob * .6; if (!c.item) { const o = this.orbs.find(o => !o.off && T.wrap(o.s - c.s) > 8 && T.wrap(o.s - c.s) < 55 && abs(o.lat - c.loc.lat) < 4); if (o) lat = o.lat; }
      if (c.tank < .4) { const o = this.cans.find(o => !o.off && T.wrap(o.s - c.s) > 10 && T.wrap(o.s - c.s) < 60); if (o) lat = o.lat; }
      if (c.tank > .5 && !c.slamCd && rnd() < .03 && this.prey(c, 4.5)) this.slam(c);
      for (const o of this.cars) if (o !== c && !c.ghost) { const d = o.prog - c.prog; if (d > 0 && d < 20 && abs(o.loc.lat - lat) < 2.8 && v > speed(o) - 2) lat += o.loc.lat > lat ? -3.4 : 3.4; }
      for (const z of T.zones) { const d = T.wrap(z.s - c.s); if (d > -z.len && d < 45 && abs(lat - z.lat) < z.w + .8) lat = z.lat - sign(z.lat) * (z.w + 1.6); }
      for (const h of this.hazards) { const d = T.wrap(T.locate(h.x, h.z, c.loc.i).s - c.s); if (d > 0 && d < 28 && h.own !== c.id) { const q = T.locate(h.x, h.z, c.loc.i).lat; if (abs(q - lat) < 3) lat += q > 0 ? -4 : 4; } }
      a.lat += (cl(lat, 1 - T.half, T.half - 1) - a.lat) * .12; const look = T.at(c.s + 8 + v * .38, a.lat), err = angDiff(atan2(look.x - c.x, look.z - c.z), c.h);
      a.out = { steer: cl(-err * 3, -1, 1), drift: false }; 
      if (this.live && !c.finish && (a.use -= dt * 6) < 0) { a.use = 1.5 + rnd() * 4; const near = this.cars.some(o => o !== c && hypot(o.x - c.x, o.z - c.z) < 22); if (c.item && (!['shock'].includes(c.item) || near)) this.use(c); else if (!c.cool && (!['surge', 'leap', 'titan', 'grapple', 'well', 'blaze'].includes(c.st.ab) || a.k < .003) && (near || rnd() < .4)) this.ability(c); }
    }
    const vm = a.vmax * (.98 + band * .6) * a.skill * T.def.pace; return { ...a.out, gas: v < vm ? 1 : 0, brake: v > vm + 4 ? 1 : 0, nitro: c.tank > .3 && a.k < .004 && gap > -20 && v < vm - 8, top: (a.skill + band) * T.def.pace };
  }

  /* ---------- network packets ---------- */
  pack(c) { const r = (v, d = 100) => Math.round(v * d) / d; return [c.id, r(c.x), r(c.y), r(c.z), r(c.q.x, 1e3), r(c.q.y, 1e3), r(c.q.z, 1e3), r(c.q.w, 1e3), r(c.vx), r(c.vy), r(c.vz), r(c.steer), c.drifting | c.nitro << 1 | (c.out > 0) << 2 | c.off << 3, r(c.prog), r(c.hp, 1)]; }
  unpack(a) {
    if (!Array.isArray(a) || a.length !== 15 || !a.every(Number.isFinite)) return; const c = this.get(a[0]); if (!c || c.local) return;
    const [, x, y, z, qx, qy, qz, qw, vx, vy, vz, steer, f, prog, hp] = a, l = hypot(qx, qy, qz, qw); if (l < .5 || max(abs(x), abs(y), abs(z)) > 5000 || hypot(vx, vy, vz) > 250) return;
    c.net = { x, y, z, q: { x: qx / l, y: qy / l, z: qz / l, w: qw / l }, vx, vy, vz, steer: cl(steer, -1, 1), prog, age: .04 }; c.drifting = !!(f & 1); c.nitro = !!(f & 2); const out = f & 4 ? 1 : 0; if (out && !c.out) this.emit('wreck', c); if (!out && c.out) this.emit('fixed', c); c.out = out; c.off = !!(f & 8); c.hp = cl(hp, 0, 100);
  }
  /** A friend disconnected: the bots take over their car. */
  adopt(c) { c.local = c.bot = true; c.out = 0; c.body.setGravityScale(1, true); }
}
