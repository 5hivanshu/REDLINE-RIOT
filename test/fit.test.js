import test from 'node:test';
import assert from 'node:assert/strict';
import { makeTuner } from '../src/fit.js';
const play = (speed, early = 8, late = 40) => { const fit = { eco: 0, k: 1 }, t = makeTuner(fit, .68), ecos = []; for (let i = 0; i < early + late; i++) { t(speed(fit), i < early); if (i >= early) ecos.push(fit.eco); } return [fit, new Set(ecos).size]; };
test('a device held at 30 fps keeps the full picture', () => assert.deepEqual(play(() => 33)[0], { eco: 0, k: 1 }));
test('a fast device is left alone', () => assert.deepEqual(play(() => 16.7)[0], { eco: 0, k: 1 }));
test('a slow device is made faster, and effects never switch during the race', () => { const cost = f => 6 + (28 - f.eco * 5) * f.k ** 2, [fit, seen] = play(cost); assert.ok(cost(fit) < 22, JSON.stringify(fit)); assert.equal(seen, 1); });
