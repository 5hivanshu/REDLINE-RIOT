// Cuts real panels out of a car body, so a bonnet can open on its hinge or a bumper can fall off, and measures the body, so added machinery sits on it.
import * as THREE from 'three';
const { min, max, abs, floor, ceil } = Math;

/** Height of the body seen from above and half width seen from the side, as look-up grids. geos in car space. */
export function relief(geos, [W, H, L]) {
  const NX = 64, NZ = 72, NY = 28, top = new Float32Array(NX * NZ).fill(-1), side = new Float32Array(NY * NZ).fill(-1), dx = W / (NX - 1), dy = H / (NY - 1), dz = L / (NZ - 1);
  const fill = (out, nu, u, v, d) => { // one triangle onto one grid, keeping the outermost value
    const k = (v[1] - v[2]) * (u[0] - u[2]) + (u[2] - u[1]) * (v[0] - v[2]); if (abs(k) < 1e-9) return;
    for (let y = max(0, ceil(min(...v) - .01)); y <= min(NZ - 1, max(...v) + .01); y++) for (let x = max(0, ceil(min(...u) - .01)); x <= min(nu - 1, max(...u) + .01); x++) { const a = ((v[1] - v[2]) * (x - u[2]) + (u[2] - u[1]) * (y - v[2])) / k, b = ((v[2] - v[0]) * (x - u[2]) + (u[0] - u[2]) * (y - v[2])) / k; if (a < -.02 || b < -.02 || a + b > 1.02) continue; const q = a * d[0] + b * d[1] + (1 - a - b) * d[2], i = y * nu + x; if (q > out[i]) out[i] = q; }
  };
  for (const g of geos) { const P = g.attributes.position, I = g.index, n = I ? I.count : P.count; for (let i = 0; i < n; i += 3) { const id = [0, 1, 2].map(k => I ? I.getX(i + k) : i + k), x = id.map(k => abs(P.getX(k))), y = id.map(k => P.getY(k)), z = id.map(k => (P.getZ(k) + L / 2) / dz); fill(top, NX, id.map(k => (P.getX(k) + W / 2) / dx), z, y); fill(side, NY, y.map(q => q / dy), z, x); } }
  const get = (a, nu, u, v) => { v = min(NZ - 1, max(0, Math.round(v))); u = min(nu - 1, max(0, Math.round(u))); for (let r = 0; r < 14; r++) { for (const q of [a[v * nu + (nu === NX ? min(nu - 1, u + r) : max(0, u - r))], a[min(NZ - 1, v + r) * nu + u], a[max(0, v - r) * nu + u]]) if (q >= 0) return q; } return 0; };
  return { size: [W, H, L], top: (x, z) => get(top, NX, (W / 2 - abs(x)) / dx, (z + L / 2) / dz), side: (y, z) => get(side, NY, y / dy, (z + L / 2) / dz) };
}

/** Splits triangles along box faces. boxes = [[x0,x1,y0,y1,z0,z1], …], none overlapping. Returns { attrs, index, seg: [[start, count] rest, then one per box] } or null when nothing is inside any box. */
export function cut(geo, boxes) {
  const names = Object.keys(geo.attributes), S = names.map(k => geo.attributes[k].itemSize), src = names.map(k => geo.attributes[k].array), P = geo.attributes.position, n = P.count, I = geo.index, cnt = I ? I.count : n, more = names.map(() => []), out = Array.from({ length: boxes.length + 1 }, () => []); let N = n, hit = false;
  const val = (a, i, j) => i < n ? src[a][i * S[a] + j] : more[a][(i - n) * S[a] + j], pa = names.indexOf('position'), pos = (i, k) => val(pa, i, k);
  const mid = (i, j, t) => { for (let a = 0; a < names.length; a++) for (let q = 0; q < S[a]; q++) more[a].push(val(a, i, q) * (1 - t) + val(a, j, q) * t); return N++; };
  /** One polygon against one plane: [inside, outside]. */
  const split = (p, k, v, s) => { const A = [], B = [], d = p.map(i => (pos(i, k) - v) * s); if (d.every(q => q >= -1e-5)) return [p, null]; if (d.every(q => q <= 1e-5)) return [null, p]; for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length; if (d[i] >= 0) A.push(p[i]); if (d[i] <= 0) B.push(p[i]); if (d[i] * d[j] < 0) { const m = mid(p[i], p[j], d[i] / (d[i] - d[j])); A.push(m); B.push(m); } } return [A.length > 2 ? A : null, B.length > 2 ? B : null]; };
  const fan = (p, l) => { for (let i = 1; i < p.length - 1; i++) l.push(p[0], p[i], p[i + 1]); };
  for (let t = 0; t < cnt; t += 3) {
    let polys = [[0, 1, 2].map(k => I ? I.getX(t + k) : t + k)]; const lo = [0, 1, 2].map(k => min(...polys[0].map(i => pos(i, k)))), hi = [0, 1, 2].map(k => max(...polys[0].map(i => pos(i, k))));
    boxes.forEach((b, q) => { if (hi[0] <= b[0] || lo[0] >= b[1] || hi[1] <= b[2] || lo[1] >= b[3] || hi[2] <= b[4] || lo[2] >= b[5]) return; const rest = []; for (let p of polys) { for (let k = 0; k < 6 && p; k++) if (Number.isFinite(b[k])) { const [a, o] = split(p, k >> 1, b[k], k % 2 ? -1 : 1); if (o) rest.push(o); p = a; } if (p) { fan(p, out[q + 1]); hit = true; } } polys = rest; });
    for (const p of polys) fan(p, out[0]);
  }
  if (!hit) return null; const attrs = {}; names.forEach((k, a) => { const f = new Float32Array(N * S[a]); f.set(src[a].length === n * S[a] ? src[a] : src[a].subarray(0, n * S[a])); f.set(more[a], n * S[a]); attrs[k] = new THREE.BufferAttribute(f, S[a]); });
  const total = out.reduce((s, l) => s + l.length, 0), ix = new (N > 65535 ? Uint32Array : Uint16Array)(total), seg = []; let at = 0; for (const l of out) { ix.set(l, at); seg.push([at, l.length]); at += l.length; } return { attrs, index: new THREE.BufferAttribute(ix, 1), seg };
}
/** A geometry over buffers that others use too. Let it go with free(), never dispose(), or their buffers go as well. */
const share = c => { const g = new THREE.BufferGeometry(); for (const k in c.attrs) g.setAttribute(k, c.attrs[k]); g.setIndex(c.index); return g; };
const free = g => { g.index = null; for (const k in g.attributes) delete g.attributes[k]; g.dispose(); };

const NAMES = ['front', 'rear', 'hoodL', 'hoodR', 'deck', 'sideL', 'sideR'], F = Infinity;
/** Where each panel of a car is. r = relief, wheels = [[x,y,z,r]×4]. Only front and rear take lamps and trim along. */
export function regions(r, wheels, meme) {
  const [W, H, L] = r.size, zf = max(wheels[0][2], wheels[1][2]), zr = min(wheels[2][2], wheels[3][2]), rf = wheels[0][3], rr = wheels[2][3], f0 = max(zf + rf * .85, L / 2 - .62), b0 = min(zr - rr * .85, .62 - L / 2), a = W * .33, low = (z0, z1, x) => { let m = 9; for (let z = z0; z <= z1; z += .08) for (let q = 0; q <= x; q += .1) m = min(m, r.top(q, z)); return m - .09; };
  if (meme) { let s = 0; for (let y = .7; y < H * .8; y += .1) for (let z = -.6; z <= .6; z += .2) s = max(s, r.side(y, z)); s *= .74; return { front: [-F, F, -F, .72, 1.93, F], rear: [-F, F, -F, .72, -F, -1.93], sideL: [s, F, .6, F, -.8, .8], sideR: [-F, -s, .6, F, -.8, .8] }; } // only the outermost slice of a solid body, like a door
  const h0 = zf - .42, h1 = f0 - .03, d0 = b0 + .03, d1 = zr + .4, s0 = zr + rr + .07, s1 = zf - rf - .07, hy = low(h0, h1, a), dy = low(d0, d1, a);
  return { front: [-F, F, -F, H * .62, f0, F], rear: [-F, F, -F, H * .66, -F, b0], hoodL: [.006, a, hy, F, h0, h1], hoodR: [-a, -.006, hy, F, h0, h1], deck: [-a, a, dy, F, d0, d1], sideL: [W * .3, F, .2, H * .56, s0, s1], sideR: [-F, -W * .3, .2, H * .56, s0, s1] };
}
/** meshes = [mesh, takesTrim]: parts of one body, already in `body`. cached(mesh, make) may return an earlier cut of the same model. */
export function createShell(body, meshes, R, cached = (m, f) => f(), kit = []) {
  const P = {}, all = [...NAMES, 'wing'].filter(k => R[k]), skins = [], tmp = new THREE.Vector3(), extra = []; let shed = 0;
  for (const k of all) P[k] = { k, o: new THREE.Group(), in: new THREE.Group(), box: R[k], out: false, flying: false, n: 0 };
  for (const [m, trim] of [...meshes, ...kit.map(m => [m, 'wing'])]) {
    const use = all.filter(k => trim === 'wing' ? k === 'wing' : k !== 'wing' && (!trim || k === 'front' || k === 'rear')), make = () => cut(m.geometry, use.map(k => R[k])); if (!use.length) continue; const c = trim === 'wing' ? make() : cached(m, make); if (!c) continue; const own = m.geometry; m.geometry = share(c); const mats = m.material; m.material = [mats]; skins.push({ m, own, mats, c, use });
    use.forEach((k, i) => { const [s, n] = c.seg[i + 1]; if (!n) return; const g = share(c); g.setDrawRange(s, n); const q = new THREE.Mesh(g, mats); q.castShadow = m.castShadow; q.receiveShadow = true; P[k].in.add(q); P[k].n += n; });
  }
  for (const k of all) { const p = P[k]; if (!p.n) { delete P[k]; continue; } const b = new THREE.Box3(), v = tmp; for (const q of p.in.children) { const { start, count } = q.geometry.drawRange, I = q.geometry.index, A = q.geometry.attributes.position; for (let i = start; i < start + count; i++) b.expandByPoint(v.fromBufferAttribute(A, I.getX(i))); } p.b = b; p.c = b.getCenter(new THREE.Vector3()); p.size = b.getSize(new THREE.Vector3()); p.o.add(p.in); p.o.visible = false; body.add(p.o); }
  // Behind every panel: its own outline pressed flat and dark, so a missing panel shows a closed hole and never the road.
  const dark = new THREE.MeshStandardMaterial({ color: '#0d0e11', roughness: .85, metalness: .3, side: 2 });
  for (const p of Object.values(P)) { const ax = /^side/.test(p.k) ? 0 : /^(front|rear)$/.test(p.k) ? 2 : 1, v = ax === 1 ? p.b.min.y : (p.k === 'sideR' || p.k === 'rear') ? p.b.max.getComponent(ax) : p.b.min.getComponent(ax), f = []; if (p.k === 'wing') continue; for (const q of p.in.children) { const { start, count } = q.geometry.drawRange, I = q.geometry.index, A = q.geometry.attributes.position; for (let i = start; i < start + count; i++) { tmp.fromBufferAttribute(A, I.getX(i)).setComponent(ax, v); f.push(tmp.x, tmp.y, tmp.z); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(f, 3)); const n = new Float32Array(f.length); for (let i = ax; i < n.length; i += 3) n[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); p.cover = new THREE.Mesh(g, dark); p.cover.visible = false; body.add(p.cover); }
  const draw = () => { for (const p of Object.values(P)) if (p.cover) p.cover.visible = p.out; for (const o of extra) (P.rear.out ? P.rear.in : body).add(o); for (const { m, c, use } of skins) { m.geometry.clearGroups(); let s = 0, n = c.seg[0][1]; use.forEach((k, i) => { const [a, l] = c.seg[i + 1]; if (P[k]?.out) { if (n) m.geometry.addGroup(s, n, 0); s = a + l; n = 0; } else n += l; }); if (n) m.geometry.addGroup(s, n, 0); } }; draw();
  return {
    panels: P,
    /** Hold a panel away from the body: pivot in car space, then angles or a shift. */
    pose(k, pivot, rx, ry, rz, dx = 0, dy = 0, dz = 0) { const p = P[k]; if (!p || p.flying) return; if (!p.out) { p.out = true; draw(); p.o.visible = true; } p.o.position.set(pivot[0] + dx, pivot[1] + dy, pivot[2] + dz); p.o.rotation.set(rx, ry, rz); p.in.position.set(-pivot[0], -pivot[1], -pivot[2]); },
    /** Back in its place, drawn with the body again. */
    shut(k) { const p = P[k]; if (!p || p.flying || !p.out) return; p.out = false; p.o.visible = false; draw(); },
    /** Hand the panel over to whoever throws it: the group turns about its own middle from now on. */
    loose(k) { const p = P[k]; if (!p || p.flying) return null; if (!p.out) { p.out = true; draw(); } p.o.updateWorldMatrix(true, false); if (p.o.visible) { tmp.copy(p.c).add(p.in.position).applyMatrix4(p.o.matrixWorld); } else { p.o.position.copy(p.c); p.o.rotation.set(0, 0, 0); tmp.copy(p.c).applyMatrix4(body.matrixWorld); } p.in.position.copy(p.c).negate(); p.flying = true; p.o.visible = true; shed++; return p; },
    /** Everything back on the car. */
    restore() { for (const p of Object.values(P)) { if (p.o.parent !== body) body.add(p.o); p.o.scale.setScalar(1); p.flying = p.out = false; p.o.visible = false; } shed = 0; draw(); },
    /** Something that belongs to the rear panel but is drawn with the body while that is in place. */ keep(o) { extra.push(o); body.add(o); },
    get shed() { return shed; },
    dispose() { for (const p of Object.values(P)) { p.o.removeFromParent(); if (p.cover) { p.cover.removeFromParent(); p.cover.geometry.dispose(); } for (const q of p.in.children) if (!extra.includes(q)) free(q.geometry); } dark.dispose(); for (const { m, own, mats } of skins) { free(m.geometry); m.geometry = own; m.material = mats; } },
  };
}
