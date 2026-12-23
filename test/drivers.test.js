import test from 'node:test';
import assert from 'node:assert/strict';
import { Race, newCar, speed, init } from '../src/race.js';
import { makeTrack } from '../src/track.js';
import { ARENAS } from '../src/arenas.js';
import { DRIVERS } from '../src/roster.js';
import { sanitize } from '../src/cfg.js';
await init();
const id = n => DRIVERS.findIndex(d => d.n === n), T = makeTrack(ARENAS[0]);
const duo = (driver, track = T) => { const a = newCar(0, { body: 14, driver }, 0, true, false), b = newCar(1, { body: 14 }, 1, true, false), r = new Race(track, [a, b]); r.live = true; return [r, a, b]; };
const vs = (driver, f) => { const run = d => { const [r, a, b] = duo(d), v = f(r, a, b); r.free(); return v; }; const base = run(0), mine = run(driver); console.log(DRIVERS[driver].n, base.toFixed(2), '->', mine.toFixed(2)); return mine / base; };
const go = (r, s, inp) => { for (let i = 0; i < s * 60; i++) r.tick(1 / 60, { 0: inp }); };

test('Modi Ji earns more nitro in a drift', () => { const k = vs(id('Modi Ji'), (r, a) => { const p = T.at(60); r.put(a, p, p.h, 24); a.tank = 0; go(r, 1.2, { gas: 1, steer: 1, drift: true }); return a.tank; }); assert.ok(k > 1.1 && k < 1.7, k); });
test('Shah Ji takes less damage', () => { const k = vs(id('Shah Ji'), (r, a) => { r.hurt(a, 20, [0, 0, 1]); return 100 - a.hp; }); assert.ok(k > .6 && k < .8, k); });
test('Bapu halves what rivals do to him, not wall crashes', () => {
  const k = vs(id('Bapu'), (r, a) => { r.strike(a, 10, 4, 0, 20, 1); return 100 - a.hp; }); assert.ok(Math.abs(k - .5) < .01, k); const w = vs(id('Bapu'), (r, a) => { r.hurt(a, 20, [0, 0, 1]); return 100 - a.hp; }); assert.equal(w, 1);
});
test('Bhaijaan tops out a little faster and Trump launches a little harder', () => {
  const top = vs(id('Bhaijaan'), (r, a) => a.top); assert.ok(top > 1.01 && top < 1.05, top);
  const launch = vs(id('Trump'), (r, a) => { const p = T.at(20); r.put(a, p, p.h, 0); go(r, 1.5, { gas: 1, steer: 0 }); return speed(a); }); assert.ok(launch > 1.01 && launch < 1.08, launch);
});
test('Putin keeps more grip on ice', () => {
  const F = makeTrack(ARENAS.find(a => a.id === 'frost')), stop = d => { const [r, a] = duo(d, F); F.zone = () => ({ k: 'ice' }); const p = F.at(60); r.put(a, p, p.h, 25); for (let i = 0; i < 90; i++) r.tick(1 / 60, { 0: { brake: 1, steer: 0 } }); const v = speed(a); r.free(); return v; };
  const a = stop(0), b = stop(id('Putin')); console.log('speed left after braking on ice', a.toFixed(1), '->', b.toFixed(1)); assert.ok(b < a - 1);
});
test('a driver from another player is checked', () => { for (const v of [99, -1, 1.5, '2', null, '__proto__']) assert.equal(sanitize({ driver: v }).driver, 0); assert.equal(sanitize({ driver: 3 }).driver, 3); });
test('a photo is kept only when it is a small real picture', () => { const ok = 'data:image/webp;base64,' + 'A'.repeat(5000); assert.equal(sanitize({ photo: ok }).photo, ok); assert.equal(sanitize({ photo: 'driver' }).photo, 'driver'); for (const v of [undefined, 7, 'https://x.example/a.png', 'data:image/svg+xml;base64,AAAA', 'data:image/png;base64,AA)url(x', 'data:image/png;base64,' + 'A'.repeat(20000)]) assert.equal(sanitize({ photo: v }).photo, ''); });
