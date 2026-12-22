import test from 'node:test';
import assert from 'node:assert/strict';
import { Race, newCar, speed, init, H, LAPS } from '../src/race.js';
import { makeTrack, angDiff, N } from '../src/track.js';
import { ARENAS } from '../src/arenas.js';
import { CARS, SKILLS, CATS } from '../src/roster.js';
import { stock } from '../src/cfg.js';
await init();
const T = makeTrack(ARENAS[0]), solo = (body = 14, track = T, o) => { const c = newCar(0, { body }, 0, true, false), r = new Race(track, [c], o); r.live = true; return [r, c]; };
const run = (r, s, inp) => { for (let i = 0; i < s * 60; i++) r.tick(1 / 60, { 0: typeof inp === 'function' ? inp() : inp }); };

for (const def of ARENAS) test(`${def.id}: road maths and layout`, () => {
  const t = makeTrack(def); for (let s = 1; s < t.L; s += 37.3) for (const lat of [-7, 0, 7]) { const p = t.at(s, lat), q = t.locate(p.x, p.z); assert.ok(Math.abs(t.wrap(q.s - s)) < .9 && Math.abs(q.lat - lat) < .4, `s=${s} lat=${lat} got ${q.s},${q.lat}`); }
  let near = 1e9; for (let i = 0; i < N; i += 3) for (let j = i + 60; j < N - 60 + i && j < N; j += 3) near = Math.min(near, Math.hypot(t.X[i] - t.X[j], t.Z[i] - t.Z[j])); const r = 1 / Math.max(...t.K.map(Math.abs)), g = Math.max(...t.SL.map(Math.abs));
  console.log(`${def.id}: lap ${t.L.toFixed(0)}m, closest roads ${near.toFixed(0)}m, tightest ${r.toFixed(0)}m, steepest ${(g * 100).toFixed(0)}%`); assert.ok(near > 2 * t.wall + 14, 'roads too close'); assert.ok(r > t.wall * 1.6, 'corner too tight'); assert.ok(g < .2);
});
test('a car accelerates, tops out, brakes and corners like a car', () => {
  const [r, c] = solo(); run(r, 1, {}); assert.ok(speed(c) < .5 && Math.abs(c.y - c.loc.y) < .08, `rests on its wheels ${c.y - c.loc.y}`);
  let t100 = 0; const t0 = r.t; while (speed(c) < 27.8 && r.t < 20) { r.tick(1 / 60, { 0: { gas: 1, steer: 0 } }); t100 = r.t - t0; } console.log('0-100 km/h', t100.toFixed(2)); assert.ok(t100 > 1.8 && t100 < 4.5);
  const s0 = c.s; while (speed(c) > 1 && r.t < 40) r.tick(1 / 60, { 0: { brake: 1, steer: 0 } }); console.log('100-0 in m', T.wrap(c.s - s0).toFixed(0)); assert.ok(T.wrap(c.s - s0) < 45);
});
test('hitting a wall hard dents and hurts; scraping it does not stop the car', () => {
  const hits = []; let [r, c] = solo(14, T, { emit: (k, _, d) => k === 'crash' && hits.push(d) }); const p = T.at(300); r.put(c, p, p.h + 1.2, 0); c.body.setLinvel({ x: Math.sin(p.h + 1.2) * 28, y: 0, z: Math.cos(p.h + 1.2) * 28 }, true); r.read(c); run(r, 1, {});
  console.log('head-on', hits.map(h => h.a), 'hp', c.hp.toFixed(0)); assert.ok(hits.length && c.hp < 85 && c.hp > 0); assert.ok(hits[0].d[2] > .3, 'nose took it'); r.free();
  [r, c] = solo(); const q = T.at(300, T.wall - 1.4); r.put(c, q, q.h - .12, 0); c.body.setLinvel({ x: Math.sin(q.h - .12) * 45, y: 0, z: Math.cos(q.h - .12) * 45 }, true); r.read(c); let low = 99; for (let i = 0; i < 90; i++) { r.tick(1 / 60, { 0: { gas: 1, steer: 0 } }); low = Math.min(low, speed(c)); } console.log('scrape keeps m/s', low.toFixed(0), 'hp', c.hp.toFixed(0)); assert.ok(low > 28, 'no snagging'); r.free();
});
test('two cars colliding trade momentum by mass', () => {
  const a = newCar(0, { body: 18 }, 0, true, false), b = newCar(1, { body: 10 }, 1, true, false), r = new Race(T, [a, b]); r.live = true; const p = T.at(200), q = T.at(212); r.put(a, p, p.h, 30); r.put(b, q, q.h, 0); run(r, .7, {}); assert.ok(speed(b) > 6 && speed(a) < 24, `${speed(a)} ${speed(b)}`); r.free();
});
test('six bots finish every arena in sane times', () => {
  for (const def of ARENAS) { const t = makeTrack(def), log = {}, cars = Array.from({ length: 6 }, (_, i) => newCar(i, { body: (i * 7 + 3) % CARS.length }, i, true, true)), r = new Race(t, cars, { emit: k => log[k] = (log[k] || 0) + 1, laps: 2, props: t.props }); r.live = true; let top = 0; const t0 = performance.now();
    for (let i = 0; i < 60 * 240 && !cars.every(c => c.finish); i++) { r.tick(1 / 60); for (const c of cars) { assert.ok(Number.isFinite(c.x + c.y + c.z)); top = Math.max(top, speed(c)); } }
    console.log(def.id, '2 laps', r.rank().map(c => c.finish.toFixed(0)).join(' '), 'top', top.toFixed(0), `${((performance.now() - t0) / r.t).toFixed(1)}ms/s`, JSON.stringify(log)); assert.ok(cars.every(c => c.finish > 40), def.id); r.free(); }
});
test('driving backwards over the line does not earn a lap', () => { const [r, c] = solo(); run(r, 8, { brake: 1, steer: 0 }); assert.ok(c.prog < -20 && !c.finish); r.free(); });
test('every skill and signature runs, shields block, wrecks recover', () => {
  for (const k of Object.keys(SKILLS)) { const cars = [0, 1, 2].map(i => newCar(i, { body: 14 + i }, i, true, true)), r = new Race(T, cars); r.live = true; run(r, 3, {}); r.cast(cars[2], k); run(r, 6, {}); for (const c of cars) assert.ok(Number.isFinite(c.x) && Math.abs(c.loc.lat) < T.wall + 3, k); r.free(); }
  const [r, c] = solo(); c.shield = 8; r.strike(c, 5, 5, 5, 50); assert.equal(c.hp, 100); r.strike(c, 1, 1, 1, 500); assert.ok(c.out > 0); run(r, 4, {}); assert.ok(!c.out && c.hp === 100); r.free();
});
test('state packets round-trip and junk is ignored', () => {
  const mk = l => new Race(T, [newCar(0, { body: 1 }, 0, l === 0), newCar(1, { body: 2 }, 1, l === 1)]), a = mk(0), b = mk(1); a.cars[0].vx = 5; b.unpack(a.pack(a.cars[0])); assert.equal(b.cars[0].net.vx, 5); b.live = true; run(b, 1, {});
  for (const j of [null, [1], Array(15).fill(NaN), Array(15).fill(0), 'x', { length: 15 }]) b.unpack(j); b.unpack([1, ...Array(14).fill(1)]); assert.equal(b.cars[1].net, null, 'cannot overwrite a local car');
  for (const e of [{ k: 'constructor', id: 0 }, { k: '__proto__', id: 0 }, { k: 'hit', id: 0, d: [NaN], a: 9 }, { k: 7, id: 0 }, { k: 'grapple', id: 0, to: 'x' }]) b.event(e); a.free(); b.free();
});
test('a slam hurts the rival more than you, and a wreck pays the attacker', () => {
  const log = [], a = newCar(0, { body: 14 }, 0, true, false), b = newCar(1, { body: 14 }, 1, true, false), r = new Race(T, [a, b], { emit: (k, c) => log.push(k + c.id) }); r.live = true;
  const go = () => { r.put(a, T.at(300, -1.6), T.at(300).h, 32); r.put(b, T.at(300, 1.6), T.at(300).h, 32); for (let i = 0; i < 60; i++) r.tick(1 / 60, { 0: { gas: 1, steer: 0 }, 1: { gas: 1, steer: 0 } }); };
  assert.equal(r.slam(a), false, 'nobody close'); a.tank = .5; r.put(a, T.at(300, -1.6), T.at(300).h, 32); r.put(b, T.at(300, 1.6), T.at(300).h, 32); assert.ok(r.slam(a)); assert.equal(r.slam(a), false, 'cooldown'); go(); console.log('slam: attacker', a.hp.toFixed(0), 'rival', b.hp.toFixed(0));
  assert.ok(b.hp < a.hp - 5 && b.hp > 40, 'hurts, never a one-hit wreck'); b.hp = 1; a.tank = .1; r.strike(b, 1, 1, 1, 50, 0); assert.ok(log.includes('down0') && a.tank === 1); r.free();
});
test('petrol fills the tank', () => { const [r, c] = solo(), k = r.cans[0]; c.tank = 0; const p = T.at(k.s, k.lat); r.put(c, p, p.h, 0); run(r, .1, {}); assert.ok(c.tank > .35 && k.off > 0); r.free(); });
test('roster is complete', () => { assert.equal(new Set(CARS.map(c => c.ab + JSON.stringify(c.tw))).size, CARS.length, 'every car has its own ability'); for (const c of CARS) assert.ok(CATS[c.cat] && SKILLS[c.ab] && c.look, c.name); assert.equal(new Set(CARS.map(c => c.name)).size, CARS.length); console.log(CARS.length, 'cars'); });

test('arena trouble spots leave a clean line, cut grip, and never sit on a jump or pad', () => {
  for (const def of ARENAS) { const t = makeTrack(def); for (const z of t.zones) { assert.ok(z.w <= t.half / 2, 'half the road stays clean'); const c = z.s + z.len / 2; for (const o of [...t.ramps, ...t.pads]) assert.ok(Math.abs(t.wrap(o.s - c)) > z.len / 2 + 8, `${def.id} ${(z.s / t.L).toFixed(3)} on a jump or pad`); } }
  const t = makeTrack(ARENAS.find(a => a.id === 'frost')), z = t.zones[1], brake = lat => { const [r, c] = solo(14, t), p = t.at(z.s + 2, lat); r.put(c, p, p.h, 30); run(r, .5, { brake: 1, steer: 0 }); const v = speed(c); r.free(); return v; };
  const ice = brake(z.lat), dry = brake(-z.lat); console.log('30 m/s after .5 s of braking: ice', ice.toFixed(1), 'dry', dry.toFixed(1)); assert.ok(ice > dry + 2);
});

test('a slam across the network hurts the friend once, and cannot be faked', () => {
  const mk = l => { const r = new Race(T, [newCar(0, { body: 14 }, 0, l === 0, false), newCar(1, { body: 14 }, 1, l === 1, false)]); r.live = true; return r; }, a = mk(0), b = mk(1), wire = []; a.send = e => wire.push(e);
  b.event({ k: 'bash', id: 0, to: 1 }); assert.equal(b.cars[1].hp, 100, 'no slam, no damage');
  a.put(a.cars[0], T.at(300, -1.6), T.at(300).h, 32); b.put(b.cars[1], T.at(300, 1.6), T.at(300).h, 32); const sync = () => { a.unpack(b.pack(b.cars[1])); b.unpack(a.pack(a.cars[0])); while (wire.length) b.event(wire.shift()); }; for (let i = 0; i < 6; i++) { a.tick(1 / 60, {}); b.tick(1 / 60, {}); sync(); }
  assert.ok(a.slam(a.cars[0])); for (let i = 0; i < 80; i++) { a.tick(1 / 60, { 0: { gas: 1, steer: 0 } }); b.tick(1 / 60, { 1: { gas: 1, steer: 0 } }); sync(); }
  const hp = b.cars[1].hp; console.log('network slam leaves', hp.toFixed(0)); assert.ok(hp < 92 && hp > 55); // includes being thrown into the wall b.event({ k: 'bash', id: 0, to: 1 }); assert.equal(b.cars[1].hp, hp, 'only once'); a.free(); b.free();
});

test('no jump leaves the arena: launched high, fast and sideways, cars come down on the road', () => {
  for (const def of ARENAS) { const t = makeTrack(def); let worst = 0, resets = 0, n = 0; const [r, c] = solo(14, t, { emit: k => { if (k === 'reset') resets++; } });
    for (let s = 20; s < t.L; s += 61) if (!t.gap || s < t.gap.s - 190 || s > t.gap.end) for (const [out, up, v] of [[0, 9, 60], [.35, 11, 55], [-.35, 11, 55], [.7, 7, 45], [-.7, 14, 45]]) {
      const p = t.at(s, Math.sign(out) * 3), a = p.h - out; r.put(c, p, p.h, 0); c.hp = 100; c.out = 0; c.body.setTranslation({ x: p.x, y: p.y + 1, z: p.z }, true); c.body.setLinvel({ x: Math.sin(a) * v, y: up, z: Math.cos(a) * v }, true); r.read(c); n++;
      for (let i = 0; i < 200; i++) { r.tick(1 / 60, { 0: { gas: 1, steer: 0 } }); worst = Math.max(worst, Math.abs(c.loc.lat)); if (i > 20 && !c.air) break; }
      assert.ok(!c.air, `${def.id} s=${s} never landed`);
    }
    console.log(def.id, n, 'flights, widest', worst.toFixed(1), 'wall', t.wall, 'resets', resets); assert.ok(worst < t.wall, `${def.id}: got ${worst.toFixed(1)} m out`); assert.equal(resets, 0); r.free(); }
});

test('it drives like a car: weight moves, pedals travel, gears bite, lifting off slows you', () => {
  const nose = inp => { const [r, c] = solo(), p = T.at(300); r.put(c, p, p.h, 30); run(r, .7, inp); const s = c.susp, d = (s[2] + s[3] - s[0] - s[1]) / 2; r.free(); return d; }, flat = nose({ gas: .3, steer: 0 }); // + = nose down
  assert.ok(nose({ brake: 1, steer: 0 }) > flat + .02, 'dives under braking'); assert.ok(nose({ gas: 1, steer: 0 }) < flat, 'squats under power');
  const left = inp => { const [r, c] = solo(), p = T.at(300); r.put(c, p, p.h, 25); run(r, .5, inp); const s = c.susp; r.free(); return s[0] + s[2] - s[1] - s[3]; }; assert.ok(left({ steer: 1, gas: .5 }) * left({ steer: -1, gas: .5 }) < 0 && Math.abs(left({ steer: 1, gas: .5 })) > .04, 'rolls outwards');
  const [r, c] = solo(), gears = new Set(); r.tick(1 / 60, { 0: { gas: 1, steer: 0 } }); assert.ok(c.gasK > 0 && c.gasK < .5, 'the pedal is not a switch'); for (let i = 0; i < 480; i++) { r.tick(1 / 60, { 0: { gas: 1, steer: 0 } }); gears.add(c.eng.gear); } assert.ok(gears.size > 3, [...gears].join());
  const p = T.at(300); r.put(c, p, p.h, 30); run(r, 1, {}); const v = speed(c); console.log('lifting off for 1 s: 30 ->', v.toFixed(1)); assert.ok(v < 28 && v > 22); r.free();
});
test('brakes bite, still let you steer, and a wall does not hold the car', () => {
  const at = (inp, lat = 0, out = 0) => { const [r, c] = solo(), p = T.at(300, lat); r.put(c, p, p.h - out, 0); c.body.setLinvel({ x: Math.sin(p.h - out) * 40, y: 0, z: Math.cos(p.h - out) * 40 }, true); r.read(c); const h = Math.atan2(c.vx, c.vz); run(r, .8, inp); const o = { v: speed(c), turn: Math.abs(Math.atan2(Math.sin(Math.atan2(c.vx, c.vz) - h), Math.cos(Math.atan2(c.vx, c.vz) - h))), gap: T.wall - Math.abs(c.loc.lat) }; run(r, 1.2, inp); o.later = T.wall - Math.abs(c.loc.lat); r.free(); return o; };
  const roll = at({ steer: 1, gas: .6 }), brake = at({ steer: 1, brake: 1 }), straight = at({ brake: 1, steer: 0 }); console.log('0.8 s at 40 m/s: turned', roll.turn.toFixed(2), 'braking', brake.turn.toFixed(2), 'left', straight.v.toFixed(0));
  assert.ok(straight.v < 21, 'strong'); assert.ok(brake.turn > roll.turn * .9, 'turns while braking');
  for (const side of [1, -1]) { const w = at({ gas: 1, steer: 0 }, side * (T.wall - 2), side * .25); assert.ok(w.v > 32 && w.later > .9, `side ${side}: ${JSON.stringify(w)}`); }
});

test('the broken bridge: racing speed clears it, a slow car goes back for a run-up', () => {
  const t = makeTrack(ARENAS.find(a => a.gap || a.ramps.some(r => r.gap))), g = t.gap, jump = v => { let resets = 0, dip = 9; const [r, c] = solo(14, t, { emit: k => { if (k === 'reset') resets++; } }), p = t.at(g.s - 60); r.put(c, p, p.h, v); for (let i = 0; i < 60 * 8 && t.wrap(c.s - g.end) < 30; i++) { r.tick(1 / 60, { 0: { gas: v > 20 || speed(c) < v ? 1 : 0, steer: 0 } }); if (t.wrap(c.s - g.s) > 0) dip = Math.min(dip, c.y - c.loc.cy); if (resets) break; } const out = { resets, s: t.wrap(c.s - g.end), run: t.wrap(g.s - c.s), dip, lat: c.loc.lat, hp: c.hp }; r.free(); return out; };
  for (const v of [34, 45, 60, 75]) { const j = jump(v); console.log(v, 'm/s', JSON.stringify(j)); assert.equal(j.resets, 0, v + ' m/s falls in'); } const slow = jump(9); console.log('slow', JSON.stringify(slow)); assert.equal(slow.resets, 1); assert.ok(slow.run > 90 && slow.run < 130, 'back at the run-up, not across');
  const [r, c] = solo(14, t), a = t.at(g.s - 20); r.put(c, a, a.h, 20); const was = c.prog; r.cast(c, 'warp'); assert.ok(c.s > g.end, 'a warp never drops you in the hole'); assert.ok(c.prog > was); r.free();
});

/* ---------- Phase 1: recovery, fairness, frame rates ---------- */
const seeded = (n, f) => { const old = Math.random; Math.random = () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; try { return f(); } finally { Math.random = old; } };
test('Red Canyon: landing the last jump sideways in a pack does not roll cars over', () => seeded(15838, () => { // before the anti-roll assist this same race had 5 roll-overs in the first lap
  const t = makeTrack(ARENAS.find(a => a.id === 'canyon')), r = new Race(t, Array.from({ length: 6 }, (_, i) => newCar(i, { ...stock((22 + i * 7) % CARS.length), driver: (2 + i) % 7 }, i, true, true)), { laps: 1, props: t.props }); r.live = true;
  for (let i = 0; i < 60 * 60 && r.cars.some(c => !c.finish); i++) r.tick(1 / 60); assert.ok(r.cars.every(c => c.finish)); assert.deepEqual(r.resets.filter(x => x.why !== 'destroyed'), []); r.free();
}));
test('handling is the same at 30, 60, 90, 120 and 144 pictures a second', () => {
  const run = hz => { const [r, c] = solo(14); for (let i = 0; i < hz * 6; i++) { const t = i / hz; r.tick(1 / hz, { 0: { gas: 1, steer: t > 3 && t < 4 ? .4 : 0, brake: t > 5 ? 1 : 0 } }); } const o = [c.prog, c.loc.lat, speed(c)]; r.free(); return o; }, a = run(120);
  for (const hz of [30, 60, 90, 144]) { const b = run(hz); console.log(hz, b.map(v => v.toFixed(2)).join(' ')); assert.ok(Math.abs(a[0] - b[0]) < 2.5 && Math.abs(a[1] - b[1]) < .8 && Math.abs(a[2] - b[2]) < 1.5, hz + ' Hz drives differently'); }
});
test('recovery: right way round, on the road, clear of other cars, no free metres, no loops', () => {
  const t = makeTrack(ARENAS[0]), r = new Race(t, Array.from({ length: 6 }, (_, i) => newCar(i, stock(14), i, true, false))); r.live = true; r.t = 20; const [c, ...o] = r.cars, p = t.at(400, 3);
  r.put(c, p, p.h + 2.5, 0); o.forEach((x, i) => { const q = t.at(400 + i, i % 2 ? 3 : 2); r.put(x, q, q.h, 0); }); const was = c.prog; r.reset(c, 'flipped'); assert.ok(c.prog <= was); assert.ok(Math.abs(angDiff(t.at(c.s).h, c.h)) < .01); assert.ok(Math.abs(c.loc.lat) < t.half); assert.ok(o.every(x => Math.hypot(x.x - c.x, x.z - c.z) >= 5), 'spawned inside a car'); assert.ok(c.ghost > 1);
  r.t += 1; const s = c.s; r.reset(c, 'stuck'); assert.ok(c.s < s, 'the second try is somewhere else'); assert.deepEqual(r.resets.map(x => x.why), ['flipped', 'stuck']);
  c.body.setTranslation({ x: NaN, y: 0, z: 0 }, true); r.tick(1 / 60); assert.ok(Number.isFinite(c.x), 'recovers from a broken position'); r.free();
  const b = makeTrack(ARENAS.find(a => a.id === 'bay')), [q, k] = solo(14, b), l = b.at(b.gap.s - 20); q.put(k, l, l.h, 0); const pr = k.prog; q.reset(k); assert.ok(k.prog < pr, 'a reset is not a way round the jump'); q.free();
});
test('race rules: no laps for driving backwards, one finish each, steady order for ties, nothing before the start', () => {
  let fins = 0; const t = makeTrack(ARENAS[0]), [r, c] = solo(14, t, { emit: k => { if (k === 'finish') fins++; }, laps: 1 }), p = t.at(30);
  r.put(c, p, p.h, 0); c.prog = 30; for (let i = 0; i < 60 * 6; i++) r.tick(1 / 60, { 0: { brake: 1 } }); assert.ok(c.prog < 30 && !c.finish); r.put(c, t.at(t.L - 12), t.at(t.L - 12).h, 40); c.prog = t.L - 12; for (let i = 0; i < 120; i++) r.tick(1 / 60, { 0: { gas: 1 } }); assert.equal(fins, 1); const when = c.finish; r.reset(c); for (let i = 0; i < 60; i++) r.tick(1 / 60, {}); assert.equal(c.finish, when); assert.equal(fins, 1); c.item = 'shock'; r.use(c); assert.equal(c.item, 'shock', 'finished cars stop fighting'); r.free();
  const g = new Race(t, [0, 1, 2].map(i => newCar(i, stock(14), i, true, false))); g.cars.forEach(x => { x.finish = 50; x.prog = 100; }); assert.deepEqual(g.rank().map(x => x.id), [0, 1, 2]); const x = g.cars[0]; x.finish = 0; x.cool = 0; x.item = 'surge'; g.ability(x); g.use(x); assert.equal(x.item, 'surge'); assert.equal(x.cool, 0); g.free();
});

/* ---------- Phase 2 ---------- */
test('San Francisco: no reset near the broken bridge gains metres or a lap, and everybody gets across in the end', () => {
  const t = makeTrack(ARENAS.find(a => a.id === 'bay')), g = t.gap; const drop = (s, y = 0) => { const [r, c] = solo(14, t), p = t.at(s); r.put(c, { ...p, y: p.y + y }, p.h, 0); c.prog = s; return [r, c]; };
  for (const why of ['manual', 'below', 'stuck', 'flipped', 'destroyed', 'outside']) for (const s of [g.s - 44, g.s - 1, g.s + 1, g.s + 20, g.end - 1, g.end + 1]) { const [r, c] = drop(s, 3); r.reset(c, why); assert.ok(c.prog < s && c.s < g.s - 60, `${why} at ${(s - g.s).toFixed(0)} went to ${(c.s - g.s).toFixed(0)}`); assert.ok(Math.abs(c.prog - c.s) < 1, 'distance and place agree'); const at = c.prog; r.t += 1; r.reset(c, why); assert.ok(c.prog < at + .1, 'twice is no better'); r.free(); }
  { const s = g.end + 5, [r, c] = drop(s); r.reset(c); assert.ok(c.s >= s - 1 && c.prog <= s + .1, 'whoever landed stays across'); r.free(); }
  for (const body of [14, 20, 24, 34]) { const [r, c] = solo(body, t), p = t.at(g.s + 15); r.put(c, p, p.h, 0); c.prog = p.s; let falls = 0; for (let i = 0; i < 60 * 25 && c.prog < g.end + 20; i++) { r.tick(1 / 60, { 0: { gas: 1, steer: 0 } }); falls = r.resets.length; } console.log(CARS[body].name, 'across after', r.t.toFixed(1), 's, resets', falls); assert.ok(c.prog >= g.end + 20 && falls === 1, 'one fall, then across'); assert.ok(r.t > 4, 'falling costs time'); r.free(); }
});
test('bots: five characters, they pass a slow car without ramming it', async () => {
  const { MINDS, mindOf } = await import('../src/bots.js'); assert.equal(new Set([0, 1, 2, 3, 4].map(id => mindOf({ id, cfg: { body: 14 } }))).size, 5);
  for (const kind of Object.keys(MINDS)) seeded(7, () => { const a = newCar(0, stock(14), 0, true, true), b = newCar(1, stock(14), 1, true, false), r = new Race(T, [a, b], { laps: 9 }); r.live = true; a.ai.mind = { ...MINDS[kind], slam: 0 }; const p = T.at(120, 0), q = T.at(165, 0); r.put(a, p, p.h, 40); r.put(b, q, q.h, 22); a.prog = 120; b.prog = 165; a.cool = 99; let dmg = 0; r.emit = (k, c, d) => { if (k === 'crash') dmg += d.a; }; let when = 0; for (let i = 0; i < 60 * 9 && !when; i++) { const n = T.at(b.s + 14), e = angDiff(Math.atan2(n.x - b.x, n.z - b.z), b.h); r.tick(1 / 60, { 1: { gas: speed(b) < 22 ? 1 : 0, steer: Math.max(-1, Math.min(1, -e * 3)) } }); if (a.prog > b.prog + 6) when = r.t; } console.log(kind, 'passes after', when.toFixed(1), 's, damage', dmg.toFixed(0)); assert.ok(when > 0, kind + ' is stuck behind'); assert.ok(dmg < 12, kind + ' rams'); r.free(); });
});
