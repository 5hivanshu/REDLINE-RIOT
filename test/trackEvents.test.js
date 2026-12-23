import test from 'node:test';
import assert from 'node:assert/strict';
import { ARENAS } from '../src/arenas.js';
import { EVENTS, WARN, planEvents } from '../src/trackEvents.js';
import { Race, init, newCar } from '../src/race.js';
import { makeTrack } from '../src/track.js';
import { stock } from '../src/cfg.js';
import { cleanPlay, raceOptions } from '../src/modes/setup.js';
await init(); const { abs } = Math;
for (const def of ARENAS) test(`${def.id}: events leave half the road, clear of jumps, tunnels and pickups' only line`, () => {
  const T = makeTrack(def); assert.ok(EVENTS[def.event.k]); const seen = new Set();
  for (let n = 0; n < 12; n++) { const l = planEvents(T, n); assert.deepEqual(l, planEvents(T, n), 'the same for everybody'); assert.ok(l[0].at >= 30); l.forEach((e, i) => { if (i) assert.ok(e.at - WARN > l[i - 1].end + 10, 'one at a time'); for (const o of e.solids) { assert.ok(o.lat * e.side - Math.max(o.hx, o.r * .0) - Math.abs(Math.sin(o.turn || 0)) * o.hz > -.2, 'the other half is free'); } seen.add(e.s); }); }
  for (const s of seen) { for (const r of T.ramps) { const d = T.wrap(s - r.s); assert.ok(d > r.len + 75 || d < -45, `${s / T.L} too close to a jump`); } assert.ok(!T.inTunnel(Math.round(s / T.DS)) && !T.inTunnel(Math.round(s / T.DS) - 20), 'not in or right behind a tunnel'); for (const z of T.zones) { const d = T.wrap(z.s - s), e = def.event.sites.find(q => abs(q[0] * T.L - s) < 1); if (d > -z.len && d < 40) assert.equal(Math.sign(z.lat), e[1], 'never both halves bad at ' + e[0]); } }
});
for (const def of ARENAS) test(`${def.id}: the second road can be driven, is shorter, and cheats nothing`, () => {
  const T = makeTrack(def), R = T.route, drive = lat => { const c = newCar(0, stock(14), 0, true, false), res = [], r = new Race(T, [c], { emit: k => k === 'reset' && res.push(k) }); r.live = true; const s0 = (R.from - 20) * T.DS, end = (R.to + 10) * T.DS, p = T.at(s0); r.put(c, p, p.h, 22); c.prog = s0; let out = 0;
    for (let i = 0; i < 60 * 40 && c.prog < end; i++) { const on = c.s > R.from * T.DS && c.s < (R.b + 4) * T.DS, q = T.at(c.s + 9, on ? lat : 0), e = Math.atan2(q.x - c.x, q.z - c.z) - c.h, v = Math.hypot(c.vx, c.vz); r.tick(1 / 60, { 0: { steer: Math.max(-1, Math.min(1, -3 * Math.atan2(Math.sin(e), Math.cos(e)))), gas: v < 24 ? 1 : 0, brake: v > 26 ? 1 : 0 } }); out = Math.max(out, abs(c.loc.lat)); } const o = { t: r.t, res: res.length, out, hp: c.hp, prog: c.prog, end }; r.free(); return o; };
  const a = drive(0), b = drive(R.lat); console.log(def.id, 'road', a.t.toFixed(2), 's, second road', b.t.toFixed(2)); assert.equal(b.res, 0, 'no rescue needed'); assert.ok(b.out > T.wall + 3, 'really on it'); assert.ok(b.prog >= b.end && b.prog < b.end + 3); assert.ok(b.t < a.t, 'shorter at the same speed'); assert.ok(b.hp > 90);
});
test('a rockslide blocks its half, the free half stays open, it goes away again and opens the second road', () => {
  const T = makeTrack(ARENAS[1]), c = newCar(0, stock(14), 0, true, false), log = [], r = new Race(T, [c], { rules: { events: true }, emit: (k, _, d) => (k === 'event' || k === 'route') && log.push(k === 'event' ? d.p : d) }); r.live = true; const e = r.stage.list[0];
  r.put(c, T.at(100), T.at(100).h, 0); r.tick(1 / 60); assert.equal(r.stage.open, false, 'shut at first'); r.t = e.at - 2; for (let i = 0; i < 20; i++) r.tick(1 / 60); assert.deepEqual(log, [false, 'warn']); r.t = e.at + .1; for (let i = 0; i < 20; i++) r.tick(1 / 60); assert.ok(e.solids.every(o => o.body)); assert.equal(r.stage.open, true);
  const through = lat => { const p = T.at(e.s - 40, lat); c.hp = 100; r.t = e.at + 5; r.put(c, p, p.h, 25); c.prog = p.s; let i = 0; for (; i < 60 * 6 && T.wrap(c.s - e.s) < 40; i++) { const q = T.at(c.s + 9, lat), d = Math.atan2(q.x - c.x, q.z - c.z) - c.h; r.tick(1 / 60, { 0: { gas: 1, steer: Math.max(-1, Math.min(1, -3 * Math.atan2(Math.sin(d), Math.cos(d)))) } }); } return c.hp; };
  assert.equal(through(-e.side * T.half * .5), 100, 'the free half is free'); assert.ok(through(e.side * T.half * .6) < 100, 'rocks are hard'); r.t = e.end + 5; for (let i = 0; i < 20; i++) r.tick(1 / 60); assert.ok(e.solids.every(o => !o.body), 'cleared'); assert.equal(r.stage.open, true, 'and stays open'); r.free();
});
test('somebody who comes back finds the road as it is', () => { const T = makeTrack(ARENAS[1]), mk = () => { const r = new Race(T, [newCar(0, stock(14), 0, true, false)], { rules: { events: true }, turn: 3 }); r.live = true; return r; }, a = mk(), e = a.stage.list[0]; a.t = e.at + 10; a.tick(1 / 60); const b = mk(); b.restore(a.snapshot()); for (let i = 0; i < 20; i++) b.tick(1 / 60); assert.equal(b.stage.open, true); assert.ok(b.stage.list[0].solids.every(o => o.body)); a.free(); b.free(); });
test('six bots get round every map with events on', () => {
  for (const def of ARENAS) { const T = makeTrack(def), res = [], cars = Array.from({ length: 6 }, (_, i) => newCar(i, stock((i * 7 + 3) % 36), i, true, true)); let lane = 0; const r = new Race(T, cars, { laps: 2, rules: { events: true }, turn: 2, emit: (k, c, d) => { if (k === 'reset') res.push(d.why + '@' + (c.s / T.L).toFixed(2)); } }); r.live = true; for (let i = 0; i < 60 * 240 && !cars.every(c => c.finish); i++) { r.tick(1 / 60); if (i % 30 === 0) for (const c of cars) if (T.lane(c.loc.i, c.loc.lat)) lane++; } console.log(def.id, 'finish', cars.map(c => c.finish.toFixed(0)).join(' '), 'half seconds on the second road', lane, 'resets', res.join(' ')); assert.ok(cars.every(c => c.finish > 40), def.id); assert.ok(res.length < 9, def.id); r.free(); }
});
test('two players see the same weather, events and roads; a clock that stood still catches up', () => {
  const play = cleanPlay({ mode: 'classic', sky: 'random' }), T = makeTrack(ARENAS[3]), mk = (host) => { const r = new Race(T, [newCar(0, stock(14), 0, host, false), newCar(1, stock(14), 1, !host, false)], raceOptions({ play, match: 3, turn: 2 }, host)); r.live = true; return r; }, a = mk(true), b = mk(false);
  assert.equal(a.sky.to, b.sky.to); assert.deepEqual(a.stage.list.map(e => [e.at, e.s, e.side]), b.stage.list.map(e => [e.at, e.s, e.side])); const e = a.stage.list[0]; a.t = e.at + 3; for (let i = 0; i < 20; i++) { a.tick(1 / 60); b.tick(1 / 60); } assert.notEqual(a.stage.open, b.stage.open); b.sync(NaN); b.sync(-4); b.sync('x'); assert.ok(b.t < 2); b.sync(a.t); for (let i = 0; i < 20; i++) b.tick(1 / 60); assert.equal(a.stage.open, b.stage.open); assert.equal(b.stage.live.length, 1); const t = b.t; b.sync(t + .2); assert.equal(b.t, t, 'no jitter'); a.free(); b.free();
});
