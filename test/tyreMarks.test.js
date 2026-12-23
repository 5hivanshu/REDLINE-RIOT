import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
globalThis.matchMedia ??= () => ({ matches: false });
const { createTyreMarks, press, surface } = await import('../src/tyreMarks.js');
const car = o => ({ id: 1, x: 0, y: 1, z: 0, h: 0, vx: 0, vz: 20, slip: 6, air: 0, out: 0, off: false, zone: null, vis: { x: 0, y: 1, z: 0 }, loc: { y: 0, slope: 0, bank: 0, tx: 0, tz: 1 }, ...o });
test('a mark needs a tyre on the ground, moving', () => { assert.ok(press('road', car(), 20) > .5); assert.equal(press('road', car({ air: .3 }), 20), 0); assert.equal(press('road', car({ slip: 0 }), 20), 0); assert.equal(press('road', car(), 1), 0); assert.ok(press('sand', car({ slip: 0 }), 20) > 0, 'sand keeps a rut without slip'); });
test('the surface decides', () => { assert.equal(surface('coast', car()), 'road'); assert.equal(surface('coast', car({ off: true })), 'gravel'); assert.equal(surface('frost', car({ off: true })), 'snow'); assert.equal(surface('harbor', car({ zone: 'water' })), 'water'); assert.equal(surface('neon', car()), 'metal'); });
test('marks are connected, lie on a banked road, stop in the air and never outgrow their ring', () => {
  const m = createTyreMarks(new THREE.Scene()), P = m.mesh.geometry.attributes.position, drive = (z, o) => m.lay(car({ z, vis: { x: 0, y: 1, z }, ...o }), 'coast'); drive(0); drive(1); drive(2); assert.equal(m.head, 8);
  assert.deepEqual([...P.array.slice(6, 12)], [...P.array.slice(4 * 12, 4 * 12 + 6)], 'the next piece starts where the last one ended'); drive(3, { air: 1 }); drive(4); assert.equal(m.head, 8, 'no line across a jump');
  m.clear(); const bank = { y: 5, slope: 0, bank: .2, tx: 0, tz: 1 }; const at = m.head; drive(10, { loc: bank }); drive(11, { loc: bank }); const a = P.array.slice(at * 12, at * 12 + 12); const want = 5.03 - .2 * a[0]; assert.ok(Math.abs(a[1] - want) < .01, `${a[1]} is not ${want}`);
  for (let i = 0; i < m.size; i++) drive(20 + i); assert.ok(m.head < m.size);
});
