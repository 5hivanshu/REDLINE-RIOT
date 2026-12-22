import test from 'node:test';
import assert from 'node:assert/strict';
import { VOICES, renderEngine, spin } from '../src/voices.js';
import { CARS } from '../src/roster.js';
const SR = 24000;
// loudness in 30 bands, 40 Hz to 8 kHz
function bands(x) { const o = []; for (let b = 0; b < 30; b++) { let e = 0; for (let j = 0; j < 4; j++) { const f = 40 * 200 ** ((b + j / 4) / 30), w = 2 * Math.PI * f / SR; let re = 0, im = 0; for (let i = 0; i < x.length; i++) { re += x[i] * Math.cos(w * i); im += x[i] * Math.sin(w * i); } e += Math.hypot(re, im) / x.length; } o.push(Math.log(e + 1e-4)); } return o; }
test('every car has its own engine, and no two sound alike', () => {
  assert.equal(VOICES.length, CARS.length); assert.equal(new Set(VOICES.map(v => v.note)).size, CARS.length); let close = [9, ''];
  const S = VOICES.map((V, i) => { const x = renderEngine(V, V.red * .6, SR, i); assert.ok(x.every(Number.isFinite), CARS[i].name); let step = 0; for (let k = 1; k < x.length; k++) step = Math.max(step, Math.abs(x[k] - x[k - 1])); assert.ok(Math.abs(x[0] - x.at(-1)) <= step * 1.05, `${CARS[i].name} clicks when it loops`); return bands(x); });
  for (let a = 0; a < S.length; a++) for (let b = 0; b < a; b++) { const d = Math.sqrt(S[a].reduce((t, v, i) => t + (v - S[b][i]) ** 2, 0) / 30); if (d < close[0]) close = [d, `${CARS[a].name} / ${CARS[b].name}`]; }
  console.log('closest pair', close); assert.ok(close[0] > .25, `too alike: ${close[1]}`);
});
test('the gearbox climbs once through the gears, does not hunt, and comes back down', () => {
  for (const V of VOICES) { const s = {}, n = { up: 0, down: 0, lift: 0 }; for (let t = 0; t < 12; t += 1 / 60) { const e = spin(s, V, Math.min(78, t * 9), 80, true, 1 / 60); if (e) n[e]++; assert.ok(s.rev > 0 && s.rev < 1.1); } assert.equal(n.up, V.gears - 1, V.note); assert.equal(n.down, 0, V.note); for (let t = 0; t < 6; t += 1 / 60) { const e = spin(s, V, Math.max(0, 78 - t * 20), 80, false, 1 / 60); if (e) n[e]++; } assert.equal(n.down, V.gears - 1, V.note); assert.equal(n.lift, 1, V.note); }
});
