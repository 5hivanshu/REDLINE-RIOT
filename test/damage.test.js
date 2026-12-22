import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createDamage, createScraps, zonesOf } from '../src/damage.js'; import { createShell, regions, relief } from '../src/shell.js';
const WH = [[.8, .35, 1.3, .35], [-.8, .35, 1.3, .35], [.8, .35, -1.3, .35], [-.8, .35, -1.3, .35]];
const make = (scene, scraps) => { const root = new THREE.Group(), body = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 4, 4, 3, 8).translate(0, .6, 0), new THREE.MeshBasicMaterial()), wheels = WH.map(w => { const piv = new THREE.Group(); piv.position.set(w[0], w[1], w[2]); piv.userData.home = piv.position.clone(); root.add(piv); return { piv }; }); body.add(m); root.add(body); scene.add(root); const s = createShell(body, [[m, false]], regions(relief([m.geometry], [2, 1.1, 4]), WH)), u = { uDirt: { value: 0 } }; return { root, s, u, wheels, d: createDamage(s, wheels, u, scraps), car: { hp: 100, h: 0, vx: 0, vz: 20 } }; };
test('a hit works on the side it comes from', () => { assert.ok(zonesOf([0, 0, 1]).front && !zonesOf([0, 0, 1]).rear); assert.ok(zonesOf([0, 0, -1]).rear); assert.ok(zonesOf([1, 0, 0]).sideL && !zonesOf([1, 0, 0]).sideR); assert.ok(zonesOf([0, 1, 0]).hoodL); });
test('parts loosen, then fall; two cars never share damage; repair brings back every part', () => {
  const scene = new THREE.Group(), scraps = createScraps(scene), a = make(scene, scraps), b = make(scene, scraps), kids = a.root.children.length; a.d.hit([0, 0, 1], 8, a.car); a.d.tick(a.car, 1); assert.equal(a.d.off, 0, 'a tap takes nothing off');
  for (let i = 0; i < 5; i++) { a.car.hp -= 14; a.d.hit([0, 0, 1], 14, a.car); a.d.tick(a.car, i); } assert.ok(a.s.panels.front.flying && !a.s.panels.rear.flying); assert.equal(b.d.off, 0); assert.equal(b.s.panels.front.out, false);
  a.d.wreck(a.car); assert.equal(a.d.off, Object.keys(a.s.panels).length); a.d.wreck(a.car); for (let i = 0; i < 60; i++) scraps.tick(1 / 60); a.d.repair(); a.car.hp = 100; a.d.tick(a.car, 9); assert.equal(a.d.off, 0); assert.equal(a.root.children.length, kids); assert.ok(a.wheels.every(w => w.piv.parent === a.root && w.piv.position.equals(w.piv.userData.home))); assert.equal(scene.children.length, 2); assert.equal(scraps.list.length, 0);
});
test('scrap in the air is limited, lands and goes away', () => {
  const scene = new THREE.Group(), s = createScraps(scene, 10); let back = 0; s.ground = (x, z, piece) => { piece.i = 1; return 0; }; for (let i = 0; i < 50; i++) { const o = new THREE.Group(); o.position.y = 1; scene.add(o); s.throw(o, [1, 5, 1], 2, () => back++); } assert.equal(s.list.length, 10); for (let i = 0; i < 400; i++) { s.tick(1 / 60); for (const x of s.list) assert.ok(x.o.position.y > -.1); } assert.equal(s.list.length, 0); assert.equal(back, 50);
});
