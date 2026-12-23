import test from 'node:test';
import assert from 'node:assert/strict';
import { ACTS, act, cup, finishCam, foe, portraitCam } from '../src/ceremony.js';
const car = (id, slot, name = 'C' + id) => ({ id, slot, h: 1, cfg: { name }, vis: { x: id * 5, y: 0, z: 0 } });
test('the opening shows four pictures, and the rival is somebody else than you', () => {
  assert.deepEqual([0, ACTS[0], ACTS[1], ACTS[2], 99].map(act), [0, 1, 2, 3, 3]); const l = [car(0, 5), car(1, 4), car(2, 0, 'Vera')]; assert.equal(foe(l, l[0], 'Vera'), l[2]); assert.equal(foe(l, l[0]), l[1]); assert.equal(foe(l, l[2]).id, 0); assert.equal(foe([l[0]], l[0]), null);
  for (const k of [0, .5, 1]) for (const s of [1, -1]) { const p = portraitCam(l[1], k, s); assert.ok(Object.values(p).every(Number.isFinite)); assert.ok(Math.hypot(p.x - 5, p.z) > 4 && p.y > .4); }
});
test('the finish: first from beside the track, then the car; with reduced motion only the car, slowly', () => { const c = car(1, 0), g = { x: 40, y: 0, z: 0 }; assert.equal(finishCam(c, .1, g).x, 40); for (const p of [finishCam(c, 2, g), finishCam(c, .1, g, true), finishCam(c, .1, null)]) assert.ok(Math.hypot(p.x - 5, p.z) < 9 && p.y > .4); const turn = calm => Math.abs(Math.atan2(finishCam(c, 4, g, calm).x - 5, finishCam(c, 4, g, calm).z) - Math.atan2(finishCam(c, 3, g, calm).x - 5, finishCam(c, 3, g, calm).z)); assert.ok(turn(true) < turn(false)); });
test('a cup for the first three only', () => { for (let i = 0; i < 3; i++) assert.match(cup(i), /<svg/); assert.equal(cup(3) + cup(-1) + cup(undefined), ''); });
