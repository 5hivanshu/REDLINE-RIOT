import test from 'node:test';
import assert from 'node:assert/strict';
import { HOURS, SKIES, WEATHER, hoursOf, makeSky } from '../src/weather.js';
import { ARENAS } from '../src/arenas.js';
import { cleanPlay } from '../src/modes/setup.js';
import { Race, init, newCar } from '../src/race.js';
import { makeTrack } from '../src/track.js';
import { stock } from '../src/cfg.js';
await init();
test('every race map has its own weather, all of it known', () => { for (const a of ARENAS) { assert.ok(SKIES[a.id]?.length > 2, a.id); for (const k of SKIES[a.id]) assert.ok(WEATHER[k]); for (const h of hoursOf(a.id)) assert.ok(HOURS[h]); } });
test('the same choice gives the same sky on every machine, and changes slowly', () => {
  for (const id in SKIES) for (let n = 0; n < 6; n++) { const a = makeSky(id, { sky: 'random' }, n), b = makeSky(id, { sky: 'random' }, n); let old = null; for (let t = 0; t < 120; t += .5) { const x = { ...a.at(t) }; assert.deepEqual(x, { ...b.at(t) }); assert.equal(a.bolt(t), b.bolt(t)); if (old) for (const k of ['rain', 'snow', 'dust', 'fog', 'dark', 'grip']) assert.ok(Math.abs(x[k] - old[k]) < .06, `${id} ${k} jumps`); old = x; } assert.notEqual(a.to, 'clear'); }
});
test('the map as it is stays exactly as it was', () => { const s = makeSky('coast'); assert.ok(s.plain); assert.equal(s.at(50).grip, 1); assert.equal(s.key, ''); assert.equal(makeSky('coast', { sky: 'blizzard' }).to, 'clear', 'no blizzard at the sea'); assert.ok(makeSky('pit', { sky: 'heavy', hour: 'night' }).plain); });
test('evening falls without a jump', () => { const s = makeSky('coast', { hour: 'flow' }); let old = null; for (let t = 0; t < 300; t += .5) { const h = s.light(t); if (old) assert.ok(Math.abs(h.sun - old.sun) < .03 && Math.abs(h.el - old.el) < .2); old = { ...h }; } assert.equal(cleanPlay({ sky: 'x', hour: 3 }).sky, 'map'); });
test('rain makes braking longer for everyone, but stays drivable', () => {
  const stop = sky => { const T = makeTrack(ARENAS[0]), c = newCar(0, stock(14), 0, true, false), r = new Race(T, [c], { sky: { sky } }); r.live = true; r.t = 5; r.put(c, T.at(300), T.at(300).h, 40); let d = 0; for (let i = 0; i < 600 && Math.hypot(c.vx, c.vz) > 3; i++) { d += Math.hypot(c.vx, c.vz) / 60; r.tick(1 / 60, { 0: { gas: 0, brake: 1, steer: 0 } }); } r.free(); return d; };
  const dry = stop('map'), wet = stop('heavy'); assert.ok(wet > dry * 1.04 && wet < dry * 1.35, `${dry} dry, ${wet} wet`);
});
