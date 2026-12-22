import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.matchMedia ??= () => ({ matches: false });
const { PROFILES, stageAt, stageTime, LOCK } = await import('../src/riotProfiles.js'), { SEQ, STANCE } = await import('../src/frame.js'), { createDirector, room } = await import('../src/director.js'), { loft } = await import('../src/cars.js');
test('every transformation lasts 1.2 to 1.8 seconds and is told the same way at 30, 60 and 120 frames', () => {
  for (const [n, p] of Object.entries(PROFILES)) { const all = stageTime(p); assert.ok(all >= 1.19 && all <= 1.81, `${n} ${all}`); assert.ok(SEQ[p.seq] && STANCE[p.arch] && /^#[0-9a-f]{6}$/.test(p.hue), n);
    for (const fps of [30, 60, 120]) { let t = 0, was = '', seen = [], locked = 0; while (t < 2) { t += 1 / fps; const s = stageAt(t, all); if (s.step !== was) seen.push(was = s.step); if (s.k >= 1 && !locked) locked = t; } assert.deepEqual(seen, ['spark', 'press', 'open', 'lock', 'free', 'on'], n + fps); assert.ok(Math.abs(locked - all * LOCK) <= 1 / fps + 1e-6, `${n} at ${fps}`); } }
  assert.equal(new Set(Object.values(PROFILES).map(p => p.ult)).size, 36); assert.equal(new Set(Object.values(PROFILES).map(p => p.own)).size, 36);
});
const T = { open: false, wall: 9, gap: null, wrap: d => d, at: s => ({ h: 0 }) }, me = (o = {}) => ({ id: 0, x: 0, y: 0, z: 0, h: 0, s: 0, vx: 0, vz: 30, air: 0, slip: 0, out: 0, loc: { h: 0, lat: 0 }, ...o }), race = (c, more = [], t = T) => ({ t: 50, track: t, cars: [c, ...more] });
test('the camera only swings out when the road is easy, and never when the player needs to see', () => {
  const c = me(); assert.ok(room(c, race(c)) > .9, 'empty straight'); for (const [why, o] of [['flying', { air: 1 }], ['sliding', { slip: 9 }], ['wrecked', { out: 1 }], ['off the road', { off: true }]]) { const q = me(o); assert.equal(room(q, race(q)), 0, why); } assert.equal(room(c, race(c), .3), 0, 'just hit');
  assert.equal(room(c, race(c, [], { ...T, at: s => ({ h: s / 40 }) })), 0, 'tight corner'); assert.ok(room(c, race(c, [{ x: .5, z: 9, out: 0 }])) < .6, 'rival ahead'); assert.equal(room(c, race(c, [], { ...T, gap: { s: 40 } })), 0, 'the jump is coming');
  const run = mode => { const d = createDirector(); d.start(c, race(c), mode, 1.5); let y = 0, f = 0; for (let i = 0; i < 90; i++) { const p = d.frame(1 / 60, c); y = Math.max(y, Math.abs(p.yaw)); f = Math.max(f, Math.abs(p.fov)); } for (let i = 0; i < 60; i++) d.frame(1 / 60, c); return [y, f, Math.abs(d.frame(1 / 60, c).yaw)]; };
  const cine = run('cine'), comp = run('comp'), still = run('still'); assert.ok(cine[0] > .5 && cine[2] === 0, 'swings and comes back'); assert.ok(comp[0] === 0 && comp[1] > 0); assert.deepEqual(still, [0, 0, 0]);
});
test('car hulls are closed at both ends', () => { const g = loft([[1, 1, .5, .5], [-1, 1, .6, .5]], { rings: 4, seg: 8 }), I = g.index.array, P = g.attributes.position, key = i => [P.getX(i), P.getY(i), P.getZ(i)].map(v => (Math.round(v * 1e4) / 1e4 || 0)).join(), edge = new Map(); for (let i = 0; i < I.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const k = [key(I[i + a]), key(I[i + b])]; if (k[0] === k[1]) continue; const s = k.sort().join('|'); edge.set(s, (edge.get(s) || 0) + 1); } assert.ok([...edge.values()].every(n => n === 2), 'no edge belongs to one face only'); });
