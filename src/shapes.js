// Small building blocks for machinery: every helper returns [geometry, colour].
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { lite } from './tier.js';
const { PI, sin, cos, min } = Math;
export const DK = '#15171b', MID = '#4a5058', ST = '#aab2bc', BR = '#c9973f', HOT = 'hot', PAINT = 'paint', ACC = 'accent', SEG = lite ? 10 : 18;
export const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); return g.translate(x, y, z); };
export const bx = (c, w, h, d, ...p) => [at(min(w, h, d) > .05 && !lite ? new RoundedBoxGeometry(w, h, d, 2, min(w, h, d) * .18) : new THREE.BoxGeometry(w, h, d), ...p), c];
export const cy = (c, a, b, h, ...p) => [at(new THREE.CylinderGeometry(a, b, h, SEG), ...p), c], tz = (c, a, b, l, x, y, z, rx = 0, ry = 0) => cy(c, b, a, l, x, y, z, PI / 2 + rx, ry); // tz: lies along the car, a = radius at the back end
export const to = (c, R, r, ...p) => [at(new THREE.TorusGeometry(R, r, lite ? 6 : 10, lite ? 20 : 36), ...p), c], sp = (c, r, sx, sy, sz, ...p) => [at(new THREE.SphereGeometry(r, SEG, SEG >> 1).scale(sx, sy, sz), ...p), c], cn = (c, r, h, ...p) => [at(new THREE.ConeGeometry(r, h, SEG), ...p), c];
/** Flat plate from an outline in the x/y plane, th thick along z. */
export const pl = (c, pts, th, ...p) => { const s = new THREE.Shape(pts.map(q => new THREE.Vector2(...q))), g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: !lite, bevelThickness: th * .3, bevelSize: th * .3, bevelSegments: 1 }).translate(0, 0, -th / 2); return [at(g, ...p), c]; };
export const fin = (c, pts, th, x, y, z, rz = 0) => pl(c, pts, th, x, y, z, 0, -PI / 2, rz); // outline in length/height, thin across
export const mir = l => l.map(([g, c]) => { const m = g.clone().scale(-1, 1, 1), I = m.index; if (I) for (let i = 0; i < I.count; i += 3) { const a = I.getX(i); I.setX(i, I.getX(i + 1)); I.setX(i + 1, a); } else for (const k in m.attributes) { const A = m.attributes[k], n = A.itemSize; for (let i = 0; i < A.count; i += 3) for (let j = 0; j < n; j++) { const v = A.getComponent(i, j); A.setComponent(i, j, A.getComponent(i + 1, j)); A.setComponent(i + 1, j, v); } } return [m, c]; });
export const both = l => [...l, ...mir(l)], turbine = (r, l, x, y, z) => [tz(DK, r * .82, r, l, x, y, z), to(ST, r * .93, r * .1, x, y, z - l / 2), to(MID, r * .97, r * .07, x, y, z + l * .3), tz(HOT, r * .5, r * .66, l * .08, x, y, z - l * .42), cn(ST, r * .3, r * .7, x, y, z - l / 2 - r * .1, -PI / 2), ...Array.from({ length: lite ? 0 : 7 }, (_, i) => bx(ST, r * .1, r * 1.5, .012, x, y, z - l / 2 + .02, 0, 0, i * PI / 7))];
export const strut = (h, x, z) => [cy(ST, .022, .022, h, x, -h / 2, z), cy(DK, .038, .038, h * .3, x, -h * .86, z)], coil = (h, r, x, y, z) => [cy(DK, r * .5, r * .7, h, x, y + h / 2, z), ...[.2, .4, .6, .8].map(k => to(BR, r * .8, r * .2, x, y + h * k, z, PI / 2)), sp(HOT, r * .85, 1, .8, 1, x, y + h + r * .35, z)];
/** Turn a shape about the x axis: r out from a wheel's hub, a = 0 on top, more = towards the nose. */
export const rad = ([g, c], a) => [g.rotateX(a), c];
/** Part of a wheel arch: a tapered band from angle a0 to a1 about the hub. x0/x1 = inner and outer edge, r = clear radius, th = thickness inside, lip = outside. n = facets. */
export function arc(c, r, th, x0, x1, a0, a1, n = 12, lip = th * .4) {
  const pos = [], nor = [], P = (x, q, a) => [x, q * cos(a), q * sin(a)], N = (x, q, a) => { const l = Math.hypot(x, q) || 1; return [x / l, q / l * cos(a), q / l * sin(a)]; };
  const tri = (p, m) => { const [A, B, C] = p, u = B.map((v, i) => v - A[i]), v = C.map((v, i) => v - A[i]), k = (u[1] * v[2] - u[2] * v[1]) * m[0][0] + (u[2] * v[0] - u[0] * v[2]) * m[0][1] + (u[0] * v[1] - u[1] * v[0]) * m[0][2], o = k < 0 ? [0, 2, 1] : [0, 1, 2]; for (const i of o) { pos.push(...p[i]); nor.push(...m[i]); } };
  const ring = [[x0, r], [x1, r], [x1, r + lip], [x0, r + th]], face = [[0, -1], [1, 0], [th - lip, x1 - x0], [-1, 0]]; // seen in a cut through the band
  for (let i = 0; i < n; i++) { const p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n, flat = n < 6 ? (p + q) / 2 : null; ring.forEach((A, k) => { const B = ring[(k + 1) % 4], m = face[k], c4 = [P(...A, p), P(...B, p), P(...B, q), P(...A, q)], n4 = [p, p, q, q].map(w => N(...m, flat ?? w)); tri([c4[0], c4[1], c4[2]], [n4[0], n4[1], n4[2]]); tri([c4[0], c4[2], c4[3]], [n4[0], n4[2], n4[3]]); }); }
  for (const [w, s] of [[a0, -1], [a1, 1]]) { const p = ring.map(q => P(...q, w)), m = [0, -s * sin(w), s * cos(w)]; tri([p[0], p[1], p[2]], [m, m, m]); tri([p[0], p[2], p[3]], [m, m, m]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return [g, c];
}
