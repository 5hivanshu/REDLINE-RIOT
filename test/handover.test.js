import test from 'node:test';
import assert from 'node:assert/strict';
import { Race, init, newCar } from '../src/race.js';
import { makeTrack } from '../src/track.js';
import { ARENAS } from '../src/arenas.js';
import { FIELDS, makeField } from '../src/fields.js';
import { MODES } from '../src/modes/index.js';
import { venues } from '../src/modes/setup.js';
import { stock } from '../src/cfg.js';
await init(); const createTrack = id => { const f = FIELDS.find(f => f.id === id); return f ? makeField(f) : makeTrack(ARENAS.find(a => a.id === id)); };
/* The race itself: three machines, the one in charge disappears, the match still ends the same for the two others. */
for (const M of MODES) test(`${M.name}: the match goes on and ends after the host is gone`, () => {
  const T = createTrack(venues(M.id)[0].id), seed = s => () => (s = s * 16807 % 2147483647) / 2147483647, all = [], net = who => e => { for (const o of all) if (o && o !== all[who]) if (e.k === 'md') o.mode?.heard(structuredClone(e)); else { const c = o.get(e.id); if (c && !c.local) if (e.k === 'fin') c.finish ||= e.t; else o.event(structuredClone(e)); } };
  for (let i = 0; i < 3; i++) all.push(new Race(T, [0, 1, 2, 3, 4, 5].map(k => newCar(k, stock([14, 16, 21, 24, 11, 6][k], 'C' + k), k, k === i || i === 0 && k > 2, k > 2)), { send: net(i), props: [], laps: 1, mode: M.id === 'classic' ? null : { id: M.id, host: !i, match: 1, opt: { time: 1 }, rand: seed(7) } })); for (const [i, r] of all.entries()) { r.live = true; r.get(i).bot = true; } // the machines drive themselves here
  const run = (secs, on = () => true) => { for (let f = 0; f < secs * 60 && on(); f++) for (const [i, r] of all.entries()) { if (!r) continue; r.tick(1 / 60, {}); if (f % 3 === 0) for (const o of all) if (o && o !== r) for (const c of r.mode?.host || !r.mode && i === (all[0] ? 0 : 1) ? r.cars : [r.get(i)]) o.unpack(r.pack(c)); } };
  run(12); const dead = all[1].mode?.S.dead.length || 0; all[0].free(); all[0] = null; const [, b, c] = all; b.mode?.hand(true); for (const o of b.cars) if (!o.local && o.id !== 2) b.adopt(o); assert.ok(b.cars.filter(o => o.local).length === 5); const at = b.cars.map(o => [o.x, o.z]); run(3); assert.ok(b.cars.filter((o, i) => o.id > 2 && !o.gone && Math.hypot(o.x - at[i][0], o.z - at[i][1]) > 4).length > 0 || b.mode?.S.over, 'the bots drive on');
  if (b.mode) { run(b.limit || 150, () => !(b.mode.S.over && c.mode.S.over) && !b.mode.S.order && !b.cars.some(o => o.finish)); // in a plain race the first over the line is proof enough
     assert.ok(b.mode.S.over || b.mode.S.order || b.cars.some(o => o.finish), 'it ends'); assert.ok(b.mode.S.dead.length >= dead); if (b.mode.S.over) { run(1); assert.deepEqual(c.mode.S.over.win, b.mode.S.over.win, 'and everybody agrees who won'); } } for (const r of [b, c]) { assert.ok(r.cars.every(o => Number.isFinite(o.x + o.y + o.z + o.prog))); r.free(); }
});
test('a snapshot puts a car where the bot had brought it, and rubbish changes nothing', () => { const T = createTrack('coast'), mk = me => new Race(T, [0, 1].map(k => newCar(k, stock(14, 'C'), k, k === me || !me, !me)), { props: [] }), a = mk(0), b = mk(1); a.live = b.live = true; for (let i = 0; i < 900; i++) a.tick(1 / 60, {}); const s = structuredClone(a.snapshot()); assert.ok(b.restore(s)); const p = a.get(1), q = b.get(1); assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 3 && q.prog === Math.round(p.prog * 100) / 100 && Math.abs(b.t - a.t) < 1e-9); for (const x of [null, {}, { t: -1, cars: [] }, { t: 1, cars: [null, [[1]], [[1, NaN]], [Array(17).fill(1e9)]] }]) b.restore(x); for (let i = 0; i < 60; i++) b.tick(1 / 60, {}); assert.ok(Number.isFinite(q.x) && Math.abs(q.loc.lat) < T.wall); a.release(a.get(1)); assert.ok(!a.get(1).local); a.free(); b.free(); });
