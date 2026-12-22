import test from 'node:test';
import assert from 'node:assert/strict';
import { Race, newCar, init, H } from '../src/race.js';
import { makeTrack } from '../src/track.js';
import { ARENAS } from '../src/arenas.js';
import { CARS } from '../src/roster.js';
import { stock } from '../src/cfg.js';
import { ARCH, PROFILES, RIOT, POINTS, damageStage, profileOf, stageOf } from '../src/riotProfiles.js';
import { titleOf } from '../src/riot.js';
await init();
const T = makeTrack(ARENAS[0]), body = arch => CARS.findIndex(c => PROFILES[c.name].arch === arch);
/** Cars parked nowhere near each other, race on. log collects every effect event. */
const grid = (bodies = [14, 14], o = {}) => { const log = [], sent = [], cars = bodies.map((b, i) => newCar(i, stock(b), i, o.local ? o.local(i) : true, false)), r = new Race(o.track || T, cars, { emit: (k, c, d) => log.push([k, c.id, d]), send: e => sent.push(structuredClone(e)), laps: 9 }); r.live = true; r.t = 10; cars.forEach((c, i) => { const p = T.at(200 + i * 60); r.put(c, p, p.h, 0); c.prog = 200 + i * 60; }); return { r, cars, log, sent, of: k => log.filter(x => x[0] === k) }; };
const run = (r, s, inp = {}, hz = 60) => { for (let i = 0; i < Math.round(s * hz); i++) r.tick(1 / hz, inp); };
const kill = (r, c, by, kind) => { if (by) r.blame(c, by.id, kind); c.hp = 1; r.hurt(c, 40, [0, 0, 1], by?.id); };
const near = (r, a, b, d = 6) => { const p = T.at(a.s + d, a.loc.lat); r.put(b, p, p.h, 0); b.prog = a.prog + d; };

test('energy: deeds pay once per rival and moment, never above 100, and not while it must not', () => {
  const { r, cars: [a, b] } = grid(); assert.equal(r.riot.gain(a, 7, 'pass', b), 7); assert.equal(r.riot.gain(a, 7, 'pass', b), 0, 'same rival right away'); r.t += RIOT.again.pass; assert.equal(r.riot.gain(a, 7, 'pass', b), 7);
  assert.equal(r.riot.gain(a, -5), 0); assert.equal(r.riot.gain(a, NaN), 0); r.riot.gain(a, 999); assert.equal(a.energy, 100);
  for (const [k, v] of [['live', false]]) { a.energy = 0; r[k] = v; assert.equal(r.riot.gain(a, 9), 0, 'countdown'); r[k] = true; } for (const [k, v] of [['out', 1], ['finish', 50], ['riot', 4], ['riotCd', 1], ['x', NaN]]) { const was = a[k]; a.energy = 0; a[k] = v; assert.equal(r.riot.gain(a, 9), 0, k); a[k] = was; } r.free();
});
test('energy: circles on the spot, standing still and driving backwards earn nothing; fast driving earns the same at 30 and 144 pictures a second', () => {
  { const { r, cars: [a] } = grid([14]); run(r, 4, { 0: { gas: 1, steer: 1, drift: true } }); run(r, 3, {}); run(r, 4, { 0: { brake: 1 } }); assert.ok(a.energy < 3, `got ${a.energy}`); r.free(); }
  const e = [30, 60, 144].map(hz => { const { r, cars: [a] } = grid([14]), p = T.at(30); r.put(a, p, p.h, 62); a.prog = 30; run(r, 2, { 0: { gas: 1, steer: 0 } }, hz); const v = a.energy; r.free(); return v; }); console.log('2 s flat out', e.map(v => v.toFixed(2)).join(' ')); assert.ok(e[0] > 1.7 && Math.max(...e) - Math.min(...e) < .1);
});
test('energy: overtakes count, parked, lapped and repeated ones do not', () => {
  const pass = (v, prog = 0, again) => { const { r, cars: [a, b] } = grid(); const go = () => { const p = T.at(60, -4), q = T.at(72, 4); r.put(a, p, p.h, 50); r.put(b, q, q.h, v); a.prog = 60; b.prog = 72 + prog; a.gaps.clear(); a.energy = 0; run(r, 1, { 0: { gas: 1 }, 1: { gas: v ? 1 : 0 } }); return a.stat.passes; }; let n = go(); if (again) n = go(); r.free(); return n; };
  assert.equal(pass(25), 1); assert.equal(pass(0), 0, 'parked'); assert.equal(pass(25, -T.L), 1, 'a lap behind still is a car passed on the road'); assert.equal(pass(25, T.L), 0, 'somebody who is a lap ahead is not overtaken'); assert.equal(pass(25, 0, true), 1, 'the same car twice');
});
test('stages follow the energy and a car falls back when it is spent', () => { assert.deepEqual([0, 24, 25, 49, 50, 74, 75, 99, 100].map(stageOf), [0, 0, 1, 1, 2, 2, 3, 3, 4]); const { r, cars: [a], of } = grid([14]); for (const e of [30, 25, 25, 25]) r.riot.gain(a, e); assert.deepEqual(of('stage').map(x => x[2].s), [1, 2, 3, 4]); r.free(); });
test('activation: only when full, alive, racing and not freshly reset; once; 8 seconds; then empty and resting', () => {
  const { r, cars: [a], log, sent, of } = grid([14]); a.energy = 99.9; assert.equal(r.riot.activate(a), false); const full = () => { a.energy = 100; a.riotCd = 0; };
  for (const [k, v] of [['out', 1], ['finish', 5], ['guard', 1], ['x', NaN]]) { full(); const was = a[k]; a[k] = v; assert.equal(r.riot.activate(a), false, k); a[k] = was; } full(); r.live = false; assert.equal(r.riot.activate(a), false, 'before the start'); r.live = true;
  full(); assert.ok(r.riot.activate(a)); assert.equal(r.riot.activate(a), false, 'twice'); assert.equal(sent.filter(e => e.k === 'riot').length, 1); const acc = a.arch.acc; assert.ok(acc >= 1.1 && acc <= 1.15); run(r, 7.9); assert.ok(a.riot > 0 && a.riot < .2, `left ${a.riot}`); run(r, .2); assert.equal(a.riot, 0); assert.equal(a.energy, 0); assert.ok(a.riotCd > 2.5); assert.equal(r.riot.gain(a, 5), 0, 'rests first'); run(r, 3); assert.equal(r.riot.gain(a, 5), 5); assert.equal(of('riotEnd').length, 1); assert.equal(log.filter(x => x[0] === 'riot').length, 1); r.free();
});
test('a reset, a wreck and the finish while active; a new race starts from nothing', () => {
  const { r, cars: [a, b] } = grid(); a.energy = 100; r.riot.activate(a); run(r, 1); r.reset(a); assert.ok(a.riot > 6, 'a reset does not take it away'); kill(r, a, b); assert.equal(a.riot, 0); assert.equal(a.energy, 0); assert.ok(a.out > 0); assert.equal(a.m, a.m0); run(r, 2.8); assert.equal(a.hp, 100); assert.ok(a.guard > 0 && !r.riot.ready(a));
  b.energy = 100; r.riot.activate(b); b.finish = r.t; run(r, .1); assert.equal(b.riot, 0, 'over at the finish'); r.free(); const g = grid(); assert.ok(g.cars.every(c => c.energy === 0 && c.riot === 0 && c.stat.riots === 0)); g.r.free();
});
test('every archetype: faster but capped, heavier or lighter as promised, and exactly the old car afterwards', () => {
  for (const [name, A] of Object.entries(ARCH)) { const b = body(name), top = on => { const { r, cars: [a] } = grid([b]), p = T.at(20); r.put(a, p, p.h, 50); a.prog = 20; if (on) { a.energy = 100; r.riot.activate(a); } let v = 0; run(r, .1); const m = a.m; for (let i = 0; i < 110; i++) { r.tick(1 / 60, { 0: { gas: 1, steer: 0 } }); v = Math.max(v, Math.hypot(a.vx, a.vz)); } r.free(); return [v, m / a.m0]; }, [v0] = top(false), [v1, m] = top(true); console.log(name.padEnd(11), `${(v0 * 3.6).toFixed(0)} -> ${(v1 * 3.6).toFixed(0)} km/h, weight x${m}`); assert.ok(v1 > v0 && v1 < v0 * 1.35, name); assert.equal(m, A.mass); assert.ok(A.acc <= 1.15 && A.acc >= 1.1 && A.top >= 1.05 && A.top <= 1.08); }
  const after = on => { const { r, cars: [a] } = grid([body('juggernaut')]); if (on) { a.energy = 100; r.riot.activate(a); } run(r, 8.2); const p = T.at(30); r.put(a, p, p.h, 10); r.acc = 0; Object.assign(a, { steer: 0, gasK: 0, brakeK: 0, eng: {}, tank: 0, boost: 0 }); run(r, 2, { 0: { gas: 1, steer: .1 } }); const o = [a.vx, a.vz, a.m]; r.free(); return o; }, x = after(false), y = after(true); assert.ok(Math.abs(x[0] - y[0]) < .2 && Math.abs(x[1] - y[1]) < .2 && x[2] === y[2], 'handles like before');
});
test('the ultimates: warned first, limited range, and blocked by a shield', () => {
  for (const [name, hurtful] of [['tempest', 'emp'], ['gravity', 'hp'], ['chaos', 'hp'], ['juggernaut', 'hp']]) for (const shield of [0, 1]) {
    const { r, cars: [a, b, c], log } = grid([body(name), 14, 14]); near(r, a, b); near(r, a, c, 45); a.energy = 100; if (shield) b.shield = 8; r.riot.activate(a); const at = ARCH[name].beats[0]; run(r, at.at + .2); const i = log.findIndex(x => x[0] === 'warn'), j = log.findIndex(x => x[0] === 'beat'); assert.ok(i >= 0 && i < j, name + ' announces');
    assert.equal(hurtful === 'emp' ? b.emp > 0 : b.hp < 100, !shield, `${name} shield ${shield}`); assert.ok(c.hp === 100 && !c.emp, name + ' reaches too far'); r.free();
  }
  { const { r, cars: [a, b], of } = grid([body('tempest'), 14]); near(r, a, b); a.energy = 100; r.riot.activate(a); run(r, 7.5); assert.ok(of('beat').length === 3 && of('zapped').length <= 2, 'safe from the next pulse'); r.free(); }
  { const { r, cars: [a] } = grid([body('phantom')]); a.energy = 100; r.riot.activate(a); let on = 0; for (let i = 0; i < 60 * 8; i++) { r.tick(1 / 60); on += a.ghost > 0; } assert.ok(on / 60 > 2 && on / 60 < 3.2, `untouchable ${on / 60} s of 8`); r.free(); }
  { const { r, cars: [a] } = grid([body('inferno')]); a.energy = 100; const p = T.at(40); r.put(a, p, p.h, 40); r.riot.activate(a); run(r, 3, { 0: { gas: 1 } }); assert.ok(r.hazards.length > 5 && r.hazards.length < 60 && r.hazards.every(h => h.k === 'fire')); run(r, 14); assert.equal(r.hazards.length, 0, 'the road is clean again'); r.free(); }
});
test('armour: a juggernaut takes less and an active attacker deals more, nobody is invulnerable', () => {
  const dmg = (victim, on, by) => { const { r, cars: [a, b] } = grid([body(victim), body('juggernaut')]); if (on) { a.energy = 100; r.riot.activate(a); } if (by) { b.energy = 100; r.riot.activate(b); } r.blame(a, 1); r.hurt(a, 20, [0, 0, 1], 1); const d = 100 - a.hp; r.free(); return d; };
  const base = dmg('juggernaut'), hard = dmg('juggernaut', 1), rammed = dmg('juggernaut', 0, 1); assert.ok(hard < base * .6 && hard > 3); assert.ok(rammed > base * 1.5 && rammed < base * 1.8); assert.ok(dmg('phantom', 1) > dmg('phantom') * 1.1, 'a phantom is fragile');
});

test('takedowns: the last attacker within 4 s gets it, helpers get assists, everybody else nothing', () => {
  const { r, cars: [a, b, c, d], of, sent } = grid([14, 15, 16, 17]); r.blame(a, 2); r.hurt(a, 10, [1, 0, 0], 2); r.t += 1; r.blame(a, 3); r.hurt(a, 2, [1, 0, 0], 3); kill(r, a, b); assert.equal(b.stat.downs, 1); assert.equal(b.stat.points, POINTS.down); assert.equal(c.stat.assists, 1); assert.equal(d.stat.assists, 0, 'a scratch is no help'); assert.equal(a.stat.deaths, 1); assert.equal(of('down').length, 1); assert.equal(b.tank, 1); assert.ok(b.energy >= RIOT.down);
  const e = sent.find(x => x.k === 'down'); r.riot.down(e); r.riot.down({ ...e, by: 3 }); assert.equal(b.stat.downs, 1, 'the same destruction counts once'); assert.equal(d.stat.downs, 0); r.free();
});
test('nobody to blame: walls, old hits and yourself; but the wall counts when somebody pushed you into it', () => {
  { const { r, cars: [a, b], of } = grid(); kill(r, a); assert.equal(of('lost').length, 1); assert.equal(b.stat.downs, 0); r.free(); } { const { r, cars: [a, b] } = grid(); r.blame(a, 1); r.hurt(a, 5, [1, 0, 0], 1); run(r, 4.2); kill(r, a); assert.equal(b.stat.downs, 0, 'too long ago'); r.free(); }
  { const { r, cars: [a] } = grid(); r.blame(a, 0); kill(r, a, a); assert.equal(a.stat.downs, 0); r.free(); } { const { r, cars: [a, b], sent } = grid(); r.blame(a, 1, 'slam'); run(r, 1); kill(r, a); assert.equal(b.stat.downs, 1); assert.equal(sent.find(e => e.k === 'down').how, 'wall'); r.free(); }
});
test('revenge, double, triple, riot shutdown', () => {
  const { r, cars: [a, b, c, d], of } = grid([14, 15, 16, 17]); kill(r, a, b); run(r, 3); kill(r, b, a); assert.equal(a.stat.revenge, 1); assert.ok(of('down')[1][2]); assert.equal(a.stat.points, POINTS.down + POINTS.revenge); kill(r, c, a); assert.equal(a.stat.doubles, 1); d.energy = 100; r.riot.activate(d); kill(r, d, a); assert.equal(a.stat.triples, 1); assert.equal(a.stat.shutdowns, 1); assert.equal(a.stat.points, POINTS.down * 3 + POINTS.revenge + POINTS.double + POINTS.triple + POINTS.shutdown);
  run(r, 3); kill(r, b, a); assert.equal(a.stat.revenge, 1, 'revenge is used up'); r.free(); { const { r, cars: [a, b] } = grid(); kill(r, a, b); r.t += RIOT.grudge + 1; a.out = 0; kill(r, b, a); assert.equal(a.stat.revenge, 0, 'forgotten after a while'); r.free(); }
});
test('two cars destroying each other in the same moment: one takedown each, whichever comes first', () => {
  for (const flip of [0, 1]) { const { r, cars } = grid(), [a, b] = flip ? [...cars].reverse() : cars; r.blame(a, b.id); r.blame(b, a.id); a.hp = b.hp = 1; r.hurt(a, 40, [0, 0, 1], b.id); r.hurt(b, 40, [0, 0, 1], a.id); assert.deepEqual(cars.map(c => [c.stat.downs, c.stat.deaths, c.out > 0]), [[1, 1, true], [1, 1, true]]); run(r, 2.8); assert.ok(cars.every(c => c.hp === 100 && !c.out)); r.free(); }
});
test('damage stages', () => assert.deepEqual([100, 76, 75, 51, 50, 26, 25, 1, 0].map(damageStage), [0, 0, 1, 1, 2, 2, 3, 3, 4]));
test('titles come from what happened', () => { const c = (o, p = 3, w = 3) => ({ place: p, worst: w, stat: { downs: 0, riots: 0, dealt: 20, taken: 20, deaths: 1, top: 50, ...o } }), z = c({ top: 90 }); assert.equal(titleOf(c({ downs: 3 }), [z]), 'The Wrecking Ball'); assert.equal(titleOf(c({}, 1, 6), [z]), 'The Comeback'); assert.equal(titleOf(c({ deaths: 0, taken: 0 }), [z]), 'The Untouchable'); assert.equal(titleOf(z, [c({})]), 'The Speed Demon'); assert.equal(titleOf(c({}), [z]), ''); });
test('all 36 cars have their own complete Riot profile', () => {
  const all = CARS.map((c, i) => profileOf(i)); assert.equal(Object.keys(PROFILES).length, CARS.length); assert.ok(all.every(p => p.arch in ARCH && p.t >= .8 && p.t <= 1.3)); assert.equal(new Set(all.map(p => p.ult)).size, 36); assert.equal(new Set(all.map(p => p.own)).size, 36); assert.deepEqual(Object.keys(PROFILES).filter(n => !CARS.some(c => c.name === n)), []);
});

/* ---------- online: two machines, each owns one car ---------- */
const duo = (x = 14, y = 15) => { const m = [0, 1].map(k => grid([x, y], { local: i => i === k })), [p, q] = m; const pump = (o = {}) => { for (const [from, to] of [[p, q], [q, p]]) { const l = from.sent.splice(0); if (!o.drop) for (const e of l) for (let i = 0; i <= (o.twice ? 1 : 0); i++) to.r.event(e); } }, states = () => { const s = [p.r.pack(p.cars[0]), q.r.pack(q.cars[1])]; q.r.unpack(s[0]); p.r.unpack(s[1]); }; return { p, q, pump, states, free() { p.r.free(); q.r.free(); } }; };
const both = (d, s, o) => { for (let i = 0; i < s * 20; i++) { for (const m of [d.p, d.q]) run(m.r, .05); d.pump(o); d.states(); } };
test('online: energy, activation, remaining time and the end agree, also with doubled messages', () => {
  for (const twice of [false, true]) { const d = duo(), a = d.p.cars[0], a2 = d.q.cars[0]; a.energy = 60; both(d, .2, { twice }); assert.equal(a2.energy, 60); assert.equal(a2.stage, 2); a.energy = 100; d.p.r.riot.activate(a); both(d, 2, { twice }); assert.equal(d.q.of('riot').length, 1); assert.ok(Math.abs(a.riot - a2.riot) < .3, `${a.riot} ${a2.riot}`); assert.equal(a2.riotN, 1); both(d, 6.4, { twice }); assert.equal(a.riot, 0); assert.equal(a2.riot, 0); assert.ok(a2.energy < 5); assert.equal(d.q.of('riotEnd').length, 1); d.free(); }
});
test('online: a lost activation is picked up from the packets, a faked or early one is refused', () => {
  const d = duo(), a = d.p.cars[0], a2 = d.q.cars[0]; a.energy = 100; both(d, .1); d.p.r.riot.activate(a); both(d, 1, { drop: true }); assert.ok(a2.riot > 6); assert.equal(d.q.of('riot').length, 1);
  d.q.r.event({ k: 'riot', id: 0, n: 2 }); d.q.r.event({ k: 'riot', id: 0, n: 'x' }); d.q.r.event({ k: 'riot', id: 1, n: 1 }); assert.equal(d.q.of('riot').length, 1); assert.equal(d.q.cars[1].riot, 0, 'nobody switches on my car'); d.free();
});
test('online: a takedown is the same on both machines, late and doubled messages change nothing', () => {
  const d = duo(), [a, b] = d.p.cars, [a2, b2] = d.q.cars; both(d, .2); d.p.r.blame(a, 1); d.p.r.hurt(a, 12, [0, 0, 1], 1); kill(d.p.r, a, b); const late = structuredClone(d.p.sent.find(e => e.k === 'down')); both(d, .3, { twice: true }); assert.deepEqual([b.stat.downs, b.stat.points, a.stat.deaths], [b2.stat.downs, b2.stat.points, a2.stat.deaths]); assert.equal(b2.stat.downs, 1); assert.ok(Math.abs(b.stat.dealt - b2.stat.dealt) < .1 && b.stat.dealt > 10); assert.ok(b2.energy >= RIOT.down); assert.ok(a2.out);
  both(d, 3); d.q.r.event(late); assert.equal(b2.stat.downs, 1); assert.equal(a2.out, 0); d.q.r.event({ k: 'down', id: 1, by: 0, n: 1 }); assert.equal(b2.stat.deaths, 0, 'a friend cannot declare my car destroyed'); d.free();
});
test('online: whoever leaves in Riot Mode is taken over by a bot that finishes it and leaves nothing behind', () => {
  const d = duo(body('juggernaut')), a = d.p.cars[0], a2 = d.q.cars[0]; a.energy = 100; both(d, .1); d.p.r.riot.activate(a); both(d, 1); d.q.r.adopt(a2); assert.ok(a2.local && a2.bot && a2.riot > 6); assert.equal(a2.m, a2.m0 * ARCH.juggernaut.mass); run(d.q.r, 7.5); assert.equal(a2.riot, 0); assert.equal(a2.m, a2.m0); assert.equal(a2.energy < 30, true); d.free();
});
test('bots use Riot Mode, but not the moment it is ready', () => { const cars = [0, 1, 2, 3, 4].map(i => newCar(i, stock(14 + i), i, true, true)), at = {}, r = new Race(T, cars, { laps: 5, emit: (k, c) => { if (k === 'riot') at[c.id] = r.t; } }); r.live = true; r.tick(1 / 60); for (const c of cars) { c.energy = 100; r.t = 1; } run(r, 40); console.log('activated after', Object.values(at).map(v => (v - 1).toFixed(1)).join(' ')); assert.equal(Object.keys(at).length, 5); assert.ok(new Set(Object.values(at).map(v => v.toFixed(1))).size > 2); assert.ok(Math.max(...Object.values(at)) > 2.5); r.free(); });
