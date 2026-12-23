// Every race mode on every new map, in the weather that is hardest there, played by bots alone.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ARENAS } from '../src/arenas.js';
import { MODES } from '../src/modes/index.js';
import { cleanPlay, raceOptions, venues } from '../src/modes/setup.js';
import { Race, init, newCar } from '../src/race.js';
import { makeTrack } from '../src/track.js';
import { stock } from '../src/cfg.js';
await init();
const SKY = { shinra: 'storm', cloud: 'fog', solar: 'dust' };
for (const id of Object.keys(SKY)) test(`${id}: each race mode runs for a minute and a half in ${SKY[id]}`, () => {
  const T = makeTrack(ARENAS.find(a => a.id === id));
  for (const m of MODES.filter(m => venues(m.id).includes(T.def))) {
    const play = cleanPlay({ mode: m.id, sky: SKY[id], riot: true }), res = [], cars = Array.from({ length: 6 }, (_, i) => newCar(i, stock((i * 5 + 2) % 36), i, true, true)), r = new Race(T, cars, { ...raceOptions({ play, match: 1, turn: 1 }, true), emit: (k, c) => k === 'reset' && res.push(c.id) }); r.live = true;
    for (let i = 0; i < 60 * 90; i++) r.tick(1 / 60);
    for (const c of cars) assert.ok([c.x, c.y, c.z, c.prog].every(Number.isFinite), m.id); const far = Math.max(...cars.map(c => c.prog)); assert.ok(far > 1500, `${m.id}: the best car only got ${far | 0} m`); assert.ok(res.length < 8, `${m.id}: ${res.length} rescues`); r.free();
  }
});
test('the picture settings cannot reach the race: nothing the physics loads knows about them', () => {
  const seen = new Set(), walk = f => { if (seen.has(f)) return; seen.add(f); for (const [, p] of fs.readFileSync(f, 'utf8').matchAll(/from '(\.[^']+)'/g)) walk(new URL(p, new URL('file:///' + process.cwd().replaceAll('\\', '/') + '/' + f)).pathname.split('/src/')[1].replace(/^/, 'src/')); };
  walk('src/race.js'); assert.ok(seen.size > 12); for (const f of ['tier', 'fit', 'world', 'fx', 'paint', 'settings', 'main']) assert.ok(!seen.has(`src/${f}.js`), f);
});
test('a crate bursts when hit hard, leaves nothing behind to hit, and is whole again in the next race', () => {
  const T = makeTrack(ARENAS[1]), mk = log => { const r = new Race(T, [newCar(0, stock(14), 0, true, false)], { props: T.props, emit: (k, c, p) => k === 'smash' && log.push(p) }); r.live = true; return r; }, log = [], r = mk(log), c = r.cars[0], p = r.crates[0], q = T.nearest?.(p.x, p.z) || T.locate(p.x, p.z);
  const run = (r, c, v) => { const a = T.at(q.s - 8, q.lat); r.put(c, a, a.h, v); for (let i = 0; i < 50; i++) { c.body.setLinvel({ x: Math.sin(a.h) * v, y: 0, z: Math.cos(a.h) * v }, true); r.tick(1 / 60); } };
  run(r, c, 4); assert.equal(log.length, 0, 'a slow touch only pushes it'); run(r, c, 25); assert.ok(log.length >= 1); for (const p of log) assert.equal(p.body.isEnabled(), false); r.free(); const two = mk([]); assert.ok(two.crates.every(p => !p.gone && p.body.isEnabled())); two.free();
});
