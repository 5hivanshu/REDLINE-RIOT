import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
globalThis.matchMedia = () => ({ matches: false }); globalThis.location = { search: '' };
import { ofKind, hueOf } from '../src/cosmetics.js';
import { stock } from '../src/cfg.js';
const { breathe, buildWear, flameOf, metalOf, rimOf } = await import('../src/wear.js');
test('every earned part has a shape that fits on the car and no earned look is without effect', () => {
  const g = { size: [1.95, 1.2, 4.4], top: () => .8, side: () => .95 }, acc = new THREE.MeshStandardMaterial();
  for (const [kind, key] of [['spoiler', 'spoil'], ['extra', 'extra']]) for (let i = 1; i < ofKind(kind).length; i++) { const w = buildWear({ ...stock(14), [key]: i }, g, acc), b = new THREE.Box3(); for (const k of ['back', 'front', 'low']) { w[k].updateMatrixWorld(true); b.expandByObject(w[k]); } const s = b.getSize(new THREE.Vector3()); assert.ok(s.x > .02 && s.x < 2.5 && s.y < 1.7 && b.min.y > .1 && Math.abs(b.min.z) < 2.9 && b.max.z < 2.4, `${kind} ${i} ${JSON.stringify(b)}`); w.dispose(); }
  assert.equal(buildWear(stock(14), g, acc), null); for (let i = 1; i < ofKind('rim').length; i++) assert.ok(rimOf({ rimf: i }).color); for (let i = 1; i < ofKind('metal').length; i++) assert.ok(metalOf({ metal: i }).c); for (let i = 1; i < ofKind('exhaust').length; i++) assert.ok(flameOf({ exh: i })); assert.equal(hueOf({ hue: 0 }, '#123456'), '#123456'); assert.notEqual(hueOf({ hue: 1 }, '#123456'), '#123456');
});
test('the glow under the car stays between off and full, for every pattern and a long time', () => { const c = new THREE.Color(), a = new THREE.Color('#ff0000'), b = new THREE.Color('#0000ff'); for (let k = 0; k < ofKind('glow').length; k++) for (let t = 0; t < 4000; t += 7.3) { const v = breathe(k, t, c, a, b); assert.ok(v >= 0 && v <= 1.3 && c.r >= 0 && c.g >= 0 && c.b >= 0, `${k} ${t} ${v}`); } });
