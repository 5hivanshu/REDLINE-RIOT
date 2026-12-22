import test from 'node:test';
import assert from 'node:assert/strict';
import { createReplay, createTape, HZ, SECS } from '../src/replay.js';
const car = (id, x = 0) => ({ id, cfg: { name: 'C' + id }, slot: id, vis: { x, y: 0, z: 0, q: { x: 0, y: 0, z: 0, w: 1 } }, x, y: 0, z: 0, h: 0, vx: 30, vz: 0, hp: 100, riot: 0, stage: 0, out: 0, loc: { i: 0, lat: 0, s: 0 } }), blank = () => ({ vis: { q: {} } });
const drive = (cars, dt) => cars.forEach(c => { c.vis.x += c.vx * dt; c.x = c.vis.x; });
test('the tape never grows, keeps the order and only the last seconds', () => {
  const cars = [car(0), car(1, 50)], t = createTape(2), size = t.bytes; for (let i = 0; i < 6000; i++) { drive(cars, 1 / 60); t.push(i / 60, cars); } assert.equal(t.length, HZ * SECS); assert.equal(t.bytes, size); assert.ok(t.to - t.from <= SECS && t.to - t.from > SECS - .2); assert.equal(t.push(t.to - 1, cars), false, 'nothing out of order'); assert.ok(size < 2e5);
});
test('between two pictures the car is between two places, a reset is a jump, headings take the short way', () => {
  const c = car(0), t = createTape(1), g = blank(); c.h = 3.1; t.push(0, [c]); c.vis.x = 1; c.h = -3.1; t.push(.1, [c]); t.at(.05, [g]); assert.ok(Math.abs(g.x - .5) < 1e-5 && Math.abs(Math.abs(g.h) - Math.PI) < .01, `${g.x} ${g.h}`); c.vis.x = 200; t.push(.2, [c]); t.at(.14, [g]); assert.ok(g.x < 2); t.at(.17, [g]); assert.equal(g.x, 200); t.at(-5, [g]); assert.equal(g.x, 0); t.at(99, [g]); assert.equal(g.x, 200); const q = g.vis.q; assert.ok(Math.abs(Math.hypot(q.x, q.y, q.z, q.w) - 1) < 1e-6);
});
test('the best moment is kept; playing it, again and again, never touches the race', () => {
  const cars = [car(0), car(1, 20)], race = { cars, t: 0, live: true, missiles: [], hazards: [], track: { wall: 9, locate: (x, z) => ({ i: 0, lat: 0, s: x, y: 0 }), at: s => ({ x: s, y: 0, z: 0 }) } }, r = createReplay(race, cars[0]), run = n => { for (let i = 0; i < n; i++) { race.t += 1 / 60; drive(cars, 1 / 60); r.tick(); } }; assert.equal(r.start(), false, 'nothing yet');
  run(300); r.note('wreck', cars[1]); r.mark('Takedown', 100, cars[0], cars[1]); run(20); r.mark('Small thing', 20, cars[1]); run(200); assert.equal(r.clip.name, 'Takedown'); run(600); assert.ok(Math.abs(r.clip.t - 5) < .02); const bytes = r.bytes;
  for (let k = 0; k < 5; k++) { assert.ok(r.start()); const was = JSON.stringify(cars.map(c => [c.x, c.hp, c.vis])), seen = []; let n = 0, last = -1; while (r.step(1 / 60, e => seen.push(e.k), false) >= 0 && n++ < 2000) { assert.ok(r.ghosts[0].x >= last - 1e-6); last = r.ghosts[0].x; } assert.deepEqual(seen, ['wreck']); assert.ok(n > 200 && n < 900, `${n} frames`); assert.equal(JSON.stringify(cars.map(c => [c.x, c.hp, c.vis])), was); r.stop(); assert.equal(r.playing, false); } assert.equal(r.bytes, bytes);
  for (let i = 0; i < 5000; i++) r.note('crash', cars[0], { a: 1, d: [0, 0, 1] }); assert.ok(r.log.length <= 240);
});
test('every angle keeps the camera on the action', () => {
  const cars = [car(0), car(1, 20)], race = { cars, t: 0, live: true, missiles: [], hazards: [], track: { wall: 9, locate: (x, z) => ({ i: 0, lat: 0, s: x, y: 0 }), at: (s, lat = 0) => ({ x: s, y: 0, z: lat }) } }, r = createReplay(race, cars[0]); for (let i = 0; i < 500; i++) { race.t += 1 / 60; drive(cars, 1 / 60); r.tick(); if (i === 250) r.mark('Hit', 50, cars[0], cars[1]); }
  for (r.angle = 0; r.angle < 4; r.angle++) { r.start(); const p = { x: 0, y: 0, z: 0, set(x, y, z) { Object.assign(p, { x, y, z }); } }, cam = { position: p, fov: 0, lookAt(x, y, z) { cam.to = [x, y, z]; } }; let n = 0; while (r.step(1 / 30, () => {}, false) >= 0 && n++ < 900) { r.camera(cam, false); assert.ok([p.x, p.y, p.z, cam.fov, ...cam.to].every(Number.isFinite)); assert.ok(p.y > .5); assert.ok(r.ghosts.some(g => Math.hypot(g.x - p.x, g.z - p.z) < 95), `angle ${r.angle}`); } r.stop(); }
});
