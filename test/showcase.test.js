import test from 'node:test';
import assert from 'node:assert/strict';
import { HOLD, LENGTH, SHOTS, shotAt, warp, when } from '../src/showcase.js';
import { LOCK, PROFILES, stageAt } from '../src/riotProfiles.js';
import { THEME } from '../src/combatAudio.js';
import { ARCH } from '../src/riotProfiles.js';
test('the film tells the real transformation in order, once, and ends locked', () => {
  let was = -1; for (let t = 0; t < LENGTH + HOLD; t += 1 / 30) { const q = warp(t); assert.ok(q >= was); was = q; } assert.ok(stageAt(warp(4.1), 1).k >= .999 && stageAt(warp(1), 1).k < .05); for (const q of [.1, .3, .5, LOCK, .9]) assert.ok(Math.abs(warp(when(q)) - q) < 1e-9);
});
test('every camera of every car stays in the room, above the floor and out of the car', () => {
  for (const [name, p] of Object.entries(PROFILES)) for (const still of [false, true]) { const seen = new Set(); for (let t = 0; t < LENGTH + HOLD; t += .05) { const s = shotAt(p, t, still); seen.add(s.n); assert.ok(Object.values(s).every(Number.isFinite), name); assert.ok(s.h > .2 && s.h < 5 && s.r > 2.6 && Math.abs(Math.cos(s.a) * s.r + s.lz) < 11.6 && Math.abs(Math.sin(s.a) * s.r) < 10.7, `${name} ${t} ${s.r}`); assert.ok(s.light > 0 && s.light < 2.2); } assert.equal(seen.size, SHOTS.length); }
});
test('each archetype has its own tune', () => { assert.deepEqual(Object.keys(THEME).sort(), Object.keys(ARCH).sort()); assert.equal(new Set(Object.values(THEME).map(t => t[2].join())).size, 7); });
