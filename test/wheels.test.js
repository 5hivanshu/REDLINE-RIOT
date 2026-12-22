import test from 'node:test';
import assert from 'node:assert/strict';
import { wheelArt, WHEELS } from '../src/wheels.js';
import { CARS } from '../src/roster.js';
test('every car has its own steering wheel', () => {
  assert.equal(WHEELS, CARS.length); const all = CARS.map((_, i) => wheelArt(i)); assert.equal(new Set(all).size, CARS.length); for (const s of all) assert.doesNotMatch(s, /undefined|NaN/);
});
