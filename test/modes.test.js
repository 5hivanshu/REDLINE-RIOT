import test from 'node:test';
import assert from 'node:assert/strict';
import { Race, newCar, init, speed, PLAIN } from '../src/race.js';
import { makeTrack } from '../src/track.js';
import { ARENAS } from '../src/arenas.js';
import { FIELDS, makeField } from '../src/fields.js';
import { MODES, modeOf } from '../src/modes/index.js';
import { MODIFIERS, fits } from '../src/modes/modifiers.js';
import { score, standings } from '../src/modes/grandPrix.js';
import { POINTS } from '../src/riotProfiles.js';
await init();
const PIT = makeField(FIELDS[0]), COAST = makeTrack(ARENAS[0]), seeded = (n = 7) => () => (n = n * 16807 % 2147483647) / 2147483647;
/** A match with cars that stand still unless told otherwise. */
const match = (id, n = 4, o = {}) => {
  const log = [], sent = [], cars = Array.from({ length: n }, (_, i) => newCar(i, { body: 14, name: `P${i}` }, i, o.local?.(i) ?? true, false)), def = modeOf(id), track = o.track || (def.on === 'field' ? PIT : COAST);
  const r = new Race(track, cars, { mode: { id, host: o.host, match: o.match, opt: o.opt, rand: seeded(o.seed) }, rules: o.rules, laps: def.laps || 3, emit: (k, c, d, i) => log.push([k, c, d, i]), send: e => sent.push(structuredClone(e)) }); r.live = true; return { r, M: r.mode, S: () => r.mode.S, cars, log, sent, run: s => { for (let i = 0; i < s * 60; i++) r.tick(1 / 60); } };
};
/** Drive a into b at v m/s from 9 m away on open ground. */
const ram = (m, a, b, v = 14, far = 9) => { const p = PIT.pose(60, 0, 0), q = PIT.pose(60, -far, 0); m.r.put(b, p, 0, 0); m.r.put(a, q, 0, v); for (const c of [a, b]) c.ghost = c.guard = 0; m.run(.9); };

test('every mode has what the menu and the game need', () => { for (const m of MODES) { assert.ok(m.name && m.line && m.tip.length === 3 && m.min >= 1 && m.max <= 6 && ['field', 'track'].includes(m.on) && m.length, m.id); } assert.equal(new Set(MODES.map(m => m.id)).size, 9); });
for (const d of FIELDS) test(`${d.id}: spawns, pickups and exits are free and every place can be reached`, () => {
  const T = makeField(d); for (const k of ['grid', 'orbs', 'cans', 'drops', 'exits', 'pads']) for (const [x, z] of d[k]) assert.ok(!T.blocked(x, z, T.surface(x, z)[0], 1.8), `${k} ${x},${z}`);
  const seen = new Set([T.nodes[0]]); for (const n of seen) for (const [m] of n.to) seen.add(m); assert.equal(seen.size, T.nodes.length); assert.ok(T.nodes.some(n => n.y > 2.5), 'an upper level');
  for (const e of T.drops) assert.ok(T.path(T.grid(0), e), 'way to every pickup'); for (let i = 0; i < 6; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(T.grid(i).x - T.grid(j).x, T.grid(i).z - T.grid(j).z) > 12);
});
test('a car climbs a ramp, stands on the upper level and leaps off without falling through', () => {
  const { r, cars: [c] } = match('hotPotato', 2, { opt: { time: 9 } }); r.put(c, PIT.pose(0, -45, 0), 0, 12); let hi = 0; for (let i = 0; i < 60 * 4; i++) { r.tick(1 / 60, { 0: { gas: speed(c) < 15 ? 1 : 0 } }); hi = Math.max(hi, c.loc.y); assert.ok(c.y > c.loc.y - .6); } assert.ok(hi > 2.9, `climbed to ${hi}`);
});
test('nobody leaves an open arena, however fast', () => { const { r, cars: [c] } = match('hotPotato', 2); for (const [x, z, h] of [[80, 0, Math.PI / 2], [0, 58, 0], [84, 58, .8]]) { r.put(c, PIT.pose(x, z, h), h, 45); for (let i = 0; i < 90; i++) { r.tick(1 / 60, { 0: { gas: 1 } }); assert.ok(Math.abs(c.x) < PIT.HX + 1 && Math.abs(c.z) < PIT.HZ + 1 && c.y > -.6); } } });

test('hot potato: a real hit hands the bomb over, once, and the countdown goes on', () => {
  const m = match('hotPotato'), [a, b] = m.cars; m.M.act('hand', { id: 0, fuse: 20 }); m.run(1.3); const boom = m.S().boom; ram(m, a, b); assert.equal(m.S().hold, 1); assert.equal(m.S().boom, boom); assert.equal(m.S().n[0].passes, 1);
  m.run(.4); assert.equal(m.S().hold, 1, 'staying in touch does not hand it back'); ram(m, a, b, 1.5, 5.4); assert.equal(m.S().hold, 1, 'the empty-handed one cannot take it by a nudge');
});
test('hot potato: a gentle touch does nothing; at zero the holder is out and the last one wins', () => {
  const m = match('hotPotato', 3), [a, b] = m.cars; m.M.act('hand', { id: 0, fuse: 4 }); m.run(1.3); ram(m, a, b, 2.4, 5.4); m.run(1); const h = m.S().hold; assert.equal(h, 0); m.run(3); assert.ok(m.S().dead.includes(h)); const c = m.cars[h]; assert.ok(c.gone && c.out > 0); m.run(40); assert.equal(m.S().dead.length, 2); assert.equal(m.S().over.win.length, 1); assert.ok(!m.S().dead.includes(m.S().over.win[0])); assert.equal(m.r.rank()[0].id, m.S().over.win[0]);
});
test('hot potato: the holder being destroyed or resetting does not get rid of the bomb', () => { const m = match('hotPotato', 3); m.M.act('hand', { id: 0, fuse: 20 }); m.r.hurt(m.cars[0], 999, [0, 0, 1], 1); m.run(4); assert.equal(m.cars[0].hp, 100); assert.equal(m.S().hold, 0); m.r.reset(m.cars[0]); assert.equal(m.S().hold, 0); });
test('last engine standing: one life, the ring hurts only outside, somebody always wins', () => {
  const m = match('lastEngine', 3); m.r.blame(m.cars[0], 1); m.r.hurt(m.cars[0], 999, [0, 0, 1], 1); m.run(3.5); assert.ok(m.S().dead.includes(0) && m.cars[0].gone, 'no second life'); assert.equal(m.S().n[1].downs, 1);
  const hp = m.cars[1].hp; m.run(10); assert.equal(m.cars[1].hp, hp); m.run(190); assert.ok(m.S().over && m.S().over.win.length === 1, 'the ring closes and ends it');
});
test('last engine standing: a pickup works once', () => { const m = match('lastEngine', 2), c = m.cars[0]; m.M.act('drop', { at: 0, what: 'repair', n: 77 }); const b = m.r.drops.find(b => b.n === 77); c.hp = 30; m.r.put(c, PIT.pose(b.x, b.z, 0, b.y), 0, 0); m.run(.3); assert.equal(c.hp, 75); assert.ok(b.off); c.hp = 30; m.run(.5); assert.equal(c.hp, 30); assert.ok(m.sent.some(e => e.k === 'drop' && e.n === 77)); });
test('infection: touch infects, not right after turning; survivors win on time, infected when nobody is left', () => {
  let m = match('infection'); m.M.act('inf', { id: 0 }); ram(m, m.cars[0], m.cars[1], 14); assert.ok(!(1 in m.S().inf), 'too early'); m.run(6.1); ram(m, m.cars[0], m.cars[1]); assert.ok(1 in m.S().inf); ram(m, m.cars[0], m.cars[2], 14); assert.ok(!(2 in m.S().inf), 'the one who just infected has to wait too'); m.run(76); assert.equal(m.S().over.team, 'ok'); assert.deepEqual(m.S().over.win, [2, 3]);
  m = match('infection', 3); m.M.act('inf', { id: 0 }); m.M.act('inf', { id: 1, by: 0 }); m.M.act('inf', { id: 2, by: 1 }); m.run(.1); assert.equal(m.S().over.team, 'inf');
});
test('juggernaut: armour grows with the hunters, phases, three lives, both endings, a new boss next time', () => {
  const arm = [2, 4, 6].map(n => match('juggernaut', n).cars[0].mod.armor); assert.ok(arm[0] > arm[1] && arm[1] > arm[2]); let m = match('juggernaut', 3); const [b, h] = m.cars; assert.ok(b.m > h.m * 1.5); b.hp = 60; m.run(.1); assert.equal(m.S().ph, 1); m.r.heal(b, 50); assert.equal(b.hp, 60, 'no healing');
  b.hp = 5; b.shield = 0; m.r.hurt(b, 999, [0, 0, 1], 1); assert.equal(m.S().over.team, 'hunt'); m = match('juggernaut', 2); for (let i = 0; i < 3; i++) { m.cars[1].out = 0; m.cars[1].hp = 1; m.r.hurt(m.cars[1], 99, [0, 0, 1], 0); m.run(3); } assert.equal(m.S().over.team, 'boss'); assert.equal(match('juggernaut', 4, { opt: { turn: 2 } }).S().boss, 2);
});
test('juggernaut: the announced slam misses whoever left the circle', () => { const m = match('juggernaut', 3), [b, h, k] = m.cars; m.r.put(b, PIT.pose(60, 0, 0), 0, 0); m.r.put(h, PIT.pose(64, 0, 0), 0, 0); m.r.put(k, PIT.pose(-60, 0, 0), 0, 0); m.S().next = 0; m.run(.1); assert.ok(m.S().zones.length); assert.equal(h.hp, 100); m.run(1.5); assert.ok(h.hp < 95); assert.equal(k.hp, 100); });
test('elimination: nobody in the grace period, then the last one every twenty seconds; a reset saves no one', () => {
  const m = match('elimination', 4); m.cars.forEach((c, i) => { c.prog = -100 + i * 10; }); m.run(24.5); assert.equal(m.S().dead.length, 0); const last = m.r.rank()[3]; m.r.reset(last); m.run(1); assert.deepEqual(m.S().dead, [last.id]); m.run(20.2); assert.equal(m.S().dead.length, 2); m.run(20.2); assert.ok(m.S().over && m.S().over.win.length === 1);
});
test('chaos roulette: at least twelve rules, warned ahead, never twice in a row, nothing left behind', () => {
  assert.ok(MODIFIERS.length >= 12); const m = match('chaosRoulette', 2, { seed: 5 }), seen = []; let last = '', soon = 0; for (let i = 0; i < 60 * 260; i++) { m.r.tick(1 / 60); const S = m.S(); if (S.soon && !soon) soon = S.t; if (S.now !== last) { assert.ok(S.t - soon > 2.8, 'warned'); soon = 0; assert.ok(fits(MODIFIERS.find(x => x.id === S.now), MODIFIERS.find(x => x.id === last))); last = S.now; seen.push(last); } }
  assert.ok(new Set(seen).size >= 10, seen.join()); m.M.S.now = 'giant'; m.M.refresh(); assert.ok(m.cars[0].m > m.cars[0].m0 * 1.4); m.M.S.now = ''; m.M.refresh(); assert.deepEqual({ ...m.cars[0].mod }, { ...PLAIN }); assert.equal(m.cars[0].m, m.cars[0].m0);
});
test('grand prix: points, ties and order', () => { let t = score({}, [0, 1, 2]); t = score(t, [1, 0, 2]); assert.deepEqual(standings(t).map(s => [s.id, s.pts]), [[1, 21], [0, 21], [2, 14]]); t = score(t, [2, 0, 1]); assert.deepEqual(standings(t).map(s => s.id), [0, 1, 2]); assert.deepEqual(standings(t)[0].places, [1, 2, 2]);
  const m = match('grandPrix', 3, { opt: { series: { round: 2, of: 3, table: t } } }); m.cars.forEach((c, i) => { c.finish = 50 + i; }); m.r.t = 55; m.run(.1); assert.deepEqual(m.S().order, [0, 1, 2]); assert.equal(m.S().table[0].pts, t[0].pts + 12); m.run(1); assert.equal(m.S().table[0].pts, t[0].pts + 12, 'counted once'); });
test('cops and runners: slow and boxed in is caught, fast is not; the exit lets a runner go', () => {
  const m = match('copsAndRunners', 4), cop = m.cars.find(c => c.team === 'cop'), [x, y, z] = m.cars.filter(c => c.team === 'run'); assert.equal(m.r.mates(x, y), true); m.r.put(x, PIT.pose(60, 0, 0), 0, 0); m.r.put(cop, PIT.pose(63, 0, 0), 0, 0); m.run(1); assert.ok(m.S().cap[x.id] > .2 && !x.gone); m.run(2); assert.ok(x.gone); assert.equal(m.S().n[cop.id].caught, 1);
  m.M.act('exit', { at: 0 }); const e = PIT.exits[0]; for (const c of [y, z]) { m.r.put(c, PIT.pose(e.x + (c === y ? 3 : -3), e.z, 0), 0, 0); } m.run(1.6); assert.deepEqual([...m.S().free].sort(), [y.id, z.id].sort()); m.run(.1); assert.equal(m.S().over.team, 'run');
});
test('team mates cannot hurt each other unless friendly fire is on', () => { for (const ff of [false, true]) { const m = match('copsAndRunners', 4, { rules: { ff } }), [x, y] = m.cars.filter(c => c.team === 'run'); m.r.strike(x, 1, 1, 1, 20, y.id, 'skill'); assert.equal(x.hp < 100, ff); } });

test('online: guests follow the host, ignore old, doubled and foreign messages, and cannot decide', () => {
  const h = match('hotPotato', 3, { match: 4, local: i => i === 0 }), g = match('hotPotato', 3, { match: 4, host: false, local: i => i === 1 }); h.M.act('hand', { id: 1, fuse: 9 }); g.M.act('hand', { id: 2, fuse: 9 }); assert.equal(g.S().hold, -1); const e = h.sent.find(e => e.k === 'md');
  assert.equal(g.M.heard({ ...e, m: 3 }), false); assert.ok(g.M.heard(e)); assert.equal(g.S().hold, 1); assert.equal(g.M.heard(e), false, 'doubled'); h.M.act('pass', { id: 0, by: 1 }); h.M.act('bang', { id: 0 }); const late = h.sent.filter(e => e.k === 'md').at(-3); h.run(.6); const snap = h.sent.findLast(e => e.s); assert.ok(g.M.heard(snap), 'a snapshot repairs whatever got lost'); assert.deepEqual(g.S().dead, [0]); assert.ok(g.cars[0].gone); assert.equal(g.M.heard(late), false, 'late'); assert.ok(JSON.stringify(snap).length < 900, 'small');
  g.M.heard({ k: 'md', m: 4, n: 999, s: { t: NaN } }); assert.ok(Number.isFinite(g.S().t)); assert.equal(g.M.heard({ k: 'md', m: 4, n: 1000, a: '__proto__', d: {} }), true);
});
test('a friend leaving while wrecked: the bot gets a whole car, and an eliminated one stays out', () => { const m = match('hotPotato', 3, { local: i => i === 0 }); const c = m.cars[1]; c.out = 1; c.hp = 0; m.r.adopt(c); assert.equal(c.hp, 100); assert.equal(c.out, 0); m.M.act('dead', { id: 2 }); m.r.adopt(m.cars[2]); m.run(1); assert.ok(m.cars[2].gone && m.cars[2].out); });
test('the reward on screen is the reward in the rules', () => { const m = match('hotPotato', 3); m.r.riot.down({ k: 'down', id: 0, by: 1, n: 1, how: 'ram', as: [2], shut: 0 }); const a = m.log.find(l => l[0] === 'assist'), d = m.log.find(l => l[0] === 'down'); assert.equal(a[3].pts, POINTS.assist); assert.equal(m.cars[2].stat.points, POINTS.assist); assert.equal(d[3].pts, m.cars[1].stat.points); });
for (const m of MODES) if (m.on === 'field') for (const d of FIELDS) test(`bots play ${m.id} in ${d.id} to the end`, () => {
  const cars = Array.from({ length: 6 }, (_, i) => newCar(i, { body: (i * 7 + 3) % 36, name: `B${i}` }, i, true, true)), T = makeField(d), log = {}, r = new Race(T, cars, { mode: { id: m.id }, props: T.props, emit: (k, c, x) => { const n = k === 'reset' ? x.why : k; log[n] = (log[n] || 0) + 1; } }); r.live = true; for (let i = 0; i < 60 * 200 && !r.mode.S.over; i++) { r.tick(1 / 60); assert.ok(cars.every(c => Number.isFinite(c.x + c.y + c.z))); }
  assert.ok(r.mode.S.over?.win.length, 'somebody wins'); assert.equal(new Set(r.rank()).size, 6); assert.ok(r.rank().slice(0, r.mode.S.over.win.length).every(c => r.mode.S.over.win.includes(c.id)), 'winners on top'); assert.ok((log.outside || 0) + (log.below || 0) + (log.invalid || 0) === 0 && (log.stuck || 0) < 12, JSON.stringify(log)); assert.ok(r.mode.hud(cars[0]).say); r.free();
});
