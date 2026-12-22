import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createShell, cut, regions, relief } from '../src/shell.js';
const area = (a, ix, s, n) => { let t = 0; const v = [0, 1, 2].map(() => new THREE.Vector3()); for (let i = s; i < s + n; i += 3) { v.forEach((q, k) => q.fromBufferAttribute(a, ix.getX(i + k))); t += v[1].sub(v[0]).cross(v[2].sub(v[0])).length() / 2; } return t; };
const box = () => new THREE.BoxGeometry(2, 1, 4, 3, 2, 5).translate(0, .6, 0), WH = [[.8, .35, 1.3, .35], [-.8, .35, 1.3, .35], [.8, .35, -1.3, .35], [-.8, .35, -1.3, .35]];
test('cutting keeps every bit of the surface, each panel stays inside its box, normals stay straight', () => {
  const g = box(), B = [[-.5, .5, .9, Infinity, .3, 1.1], [.7, Infinity, .2, .7, -.8, .8]], c = cut(g, B), all = area(g.attributes.position, g.index, 0, g.index.count), sum = c.seg.map(([s, n]) => area(c.attrs.position, c.index, s, n)); assert.ok(Math.abs(sum.reduce((a, b) => a + b) - all) < 1e-3, `${sum} of ${all}`); assert.ok(Math.abs(sum[1] - .8) < 1e-3 && Math.abs(sum[2] - .8) < 1e-3);
  B.forEach((b, q) => { const [s, n] = c.seg[q + 1]; for (let i = s; i < s + n; i++) for (let k = 0; k < 3; k++) { const v = c.attrs.position.getComponent(c.index.getX(i), k); assert.ok(v > b[k * 2] - 1e-3 && v < b[k * 2 + 1] + 1e-3); } }); assert.equal(cut(g, [[5, 6, 5, 6, 5, 6]]), null);
});
test('panels open, fly off, come back: always the same triangles, nothing piles up', () => {
  const m = new THREE.Mesh(box(), new THREE.MeshBasicMaterial()), body = new THREE.Group(), scene = new THREE.Group(); body.add(m); scene.add(body); const own = m.geometry, r = relief([own], [2, 1.1, 4]); assert.ok(Math.abs(r.top(0, 0) - 1.1) < .01 && Math.abs(r.side(.5, 0) - 1) < .01); const s = createShell(body, [[m, false]], regions(r, WH)), names = Object.keys(s.panels); assert.deepEqual(names.sort(), ['deck', 'front', 'hoodL', 'hoodR', 'rear', 'sideL', 'sideR']);
  const seen = () => m.geometry.groups.reduce((a, g) => a + g.count, 0), whole = seen(), kids = body.children.length; assert.equal(m.geometry.groups.length, 1, 'closed: one draw call as before');
  for (let i = 0; i < 20; i++) { s.pose('hoodL', [0, 1, 1], .5, 0, 0); assert.ok(seen() < whole); const p = s.loose('deck'); scene.add(p.o); assert.equal(s.loose('deck'), null, 'only once'); s.pose('deck', [0, 0, 0], 1, 0, 0); s.shut('hoodL'); s.restore(); assert.equal(seen(), whole); assert.equal(body.children.length, kids); assert.equal(scene.children.length, 1); } s.dispose(); assert.equal(m.geometry, own); assert.equal(body.children.length, 1); assert.ok(own.index && own.attributes.position);
});
