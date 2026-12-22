import test from 'node:test';
import assert from 'node:assert/strict';
import { brighten, makeTuner, usual } from '../src/fit.js';
const play = (speed, early = 8, late = 40) => { const fit = { eco: 0, k: 1 }, t = makeTuner(fit, .68), ecos = []; for (let i = 0; i < early + late; i++) { t(speed(fit), i < early); if (i >= early) ecos.push(fit.eco); } return [fit, new Set(ecos).size]; };
test('a device held at 30 fps keeps the full picture', () => assert.deepEqual(play(() => 33)[0], { eco: 0, k: 1 }));
test('a fast device is left alone', () => assert.deepEqual(play(() => 16.7)[0], { eco: 0, k: 1 }));
test('a slow device is made faster, and effects never switch during the race', () => { const cost = f => 6 + (28 - f.eco * 5) * f.k ** 2, [fit, seen] = play(cost); assert.ok(cost(fit) < 22, JSON.stringify(fit)); assert.equal(seen, 1); });
test('effects that were kept at the start still go when a later stretch is too slow', () => { const fit = { eco: 0, k: 1 }, t = makeTuner(fit, .68); for (let i = 0; i < 8; i++) t(16, true); for (let i = 0; i < 40; i++) t(8 + (28 - fit.eco * 5) * fit.k ** 2, false); assert.equal(fit.eco, 2); });
const phone = (speed, early = 10, late = 40) => { const fit = { eco: 2, k: 1, reach: 1 }, t = makeTuner(fit, .55); for (let i = 0; i < early + late; i++) t(speed(fit), i < early); return fit; };
test('a phone slowed by scenery gets less scenery, one slowed by pixels gets fewer pixels', () => {
  const a = phone(f => 8 + 26 * f.reach), b = phone(f => 6 + 30 * f.k ** 2); assert.ok(a.reach === .5 && a.k === 1, JSON.stringify(a)); assert.ok(b.reach === 1 && 6 + 30 * b.k ** 2 < 22, JSON.stringify(b)); assert.deepEqual(phone(() => 33), { eco: 2, k: 1, reach: 1 });
});
test('failed tries in the countdown do not use up the tries of the race', () => { const fit = { eco: 0, k: 1 }, t = makeTuner(fit, .68), cost = () => 8 + (24 - fit.eco * 3) * fit.k ** 2; for (let i = 0; i < 8; i++) t(22, true); for (let i = 0; i < 60; i++) t(cost(), false); assert.ok(cost() < 20, JSON.stringify(fit)); });
test('each race starts one step better, up to the full picture', () => { const fit = { eco: 1, k: .8 }, seen = []; while (brighten(fit)) seen.push({ ...fit }); assert.deepEqual(seen.at(-1), { eco: 0, k: 1 }); assert.ok(seen.length === 3); });
test('sharpness lost in a slow stretch comes back, without flicker when it is too much', () => {
  const fit = { eco: 0, k: 1 }, t = makeTuner(fit, .68), cost = (i, f) => i < 60 ? 6 + 16 * f.k ** 2 : 5 + 8 * f.k ** 2; for (let i = 0; i < 60; i++) t(cost(i, fit), false); const low = fit.k; assert.ok(low < 1); for (let i = 60; i < 240; i++) t(cost(i, fit), false); assert.equal(fit.k, 1);
  const g = { eco: 0, k: .8 }, u = makeTuner(g, .68); let moves = 0; for (let i = 0; i < 400; i++) if (u(g.k > .85 ? 22 : 16.7, false)) moves++; assert.ok(moves <= 8, `${moves} changes in 4 minutes`);
});
test('one hitch is not a slow device', () => { assert.ok(usual([...Array(33).fill(16.7), 190]) < 17); assert.ok(usual(Array(34).fill(30)) > 29); });
test('a laptop at 25 ms with uneven frames gets to 60, instead of giving up after timid steps', () => {
  let n = 1; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647; let good = 0; for (let r = 0; r < 20; r++) { const fit = { eco: 0, k: 1 }, t = makeTuner(fit, .68), cost = () => (10 + (15 - fit.eco * 2) * fit.k ** 2) * (.96 + rnd() * .08); for (let i = 0; i < 8; i++) t(cost(), true); for (let i = 0; i < 25; i++) t(cost(), false); if (10 + (15 - fit.eco * 2) * fit.k ** 2 < 19) good++; } assert.ok(good >= 18, `${good} of 20`);
});
