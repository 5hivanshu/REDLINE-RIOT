// Turns the raw downloads into small, fast game assets in public/. Usage: node tools/build.mjs <raw-dir> [cars|tex|sky|props]
import fs from 'node:fs'; import sharp from 'sharp'; import { Document } from '@gltf-transform/core'; import { meshopt, dequantize, weld, simplify, textureCompress, dedup, join, flatten, prune } from '@gltf-transform/functions'; import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer'; import { io } from './lib.mjs';
const [RAW, only] = process.argv.slice(2), want = k => !only || only === k; await MeshoptSimplifier.ready;
for (const d of ['cars', 'tex', 'sky', 'props']) fs.mkdirSync('public/' + d, { recursive: true });

const CARS = { concept: { len: 4.6 }, e30: { len: 4.35 }, sedan: { len: 4.69, flip: 1 }, hyper: { len: 4.7 }, wedge: { len: 4.4 }, rally: { len: 4.6 }, endurance: { len: 4.9 }, streamliner: { len: 5.2 } };
const role = (m, node) => {
  const n = (m?.getName() || '') + ' ' + node;
  if (/Paint 2/i.test(n)) return 'paint2'; if (/Body_Color|M3_PAINT|Paint_Satin|Wedge_Paint|Streamliner_Liquid|Paint 1|body_primary|primary/i.test(n)) return 'paint';
  if (/Light_Red|lights_red|TAILLIG|Brakelight|brakes |rear_light|Taillight/i.test(n)) return 'tail'; if (/Light_White|Streamliner_Bright|Projector|LED|Headlight|_leds|front_light/i.test(n)) return 'light';
  if (/glass|LENS|window|windshield$/i.test(n) && !/gasket|seal|wiper/i.test(n)) return 'glass'; if (/metal|chrome|Wheel_Disc|M3_RIM|Hardware|Brake_Disc|hub_|rim/i.test(n)) return 'metal'; return 'misc';
};
const mul = (m, v, w) => [0, 1, 2].map(i => m[i] * v[0] + m[4 + i] * v[1] + m[8 + i] * v[2] + m[12 + i] * w);
const srgb = c => Math.round(255 * (c <= .0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - .055)), lin = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;

/** Rebuild normals after heavy simplification, keeping edges sharper than ~38 degrees. */
function crease(pos, col, I) {
  const F = [], at = new Map(), P = i => pos.slice(i * 3, i * 3 + 3); for (let f = 0; f < I.length; f += 3) { const [a, b, c] = [P(I[f]), P(I[f + 1]), P(I[f + 2])], u = b.map((x, i) => x - a[i]), v = c.map((x, i) => x - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1e-9; F.push({ n, u: n.map(x => x / l) }); for (let k = 0; k < 3; k++) { const i = P(I[f + k]).join(); at.has(i) ? at.get(i).push(f / 3) : at.set(i, [f / 3]); } }
  const o = { pos: [], nor: [], col: [], I: [] }, m = new Map(); for (let k = 0; k < I.length; k++) { const p = P(I[k]), me = F[Math.floor(k / 3)].u, n = [0, 0, 0]; for (const f of at.get(p.join())) { const q = F[f]; if (q.u[0] * me[0] + q.u[1] * me[1] + q.u[2] * me[2] > .79) for (let i = 0; i < 3; i++) n[i] += q.n[i]; } const l = Math.hypot(...n) || 1, nn = n.map(x => x / l), c = col.slice(I[k] * 4, I[k] * 4 + 4), key = p.join() + nn.map(x => x.toFixed(2)) + c; let i = m.get(key); if (i === undefined) { i = o.pos.length / 3; m.set(key, i); o.pos.push(...p); o.nor.push(...nn); o.col.push(...c); } o.I.push(i); }
  return o;
}

async function car(id, { len, flip }) {
  const doc = await io.read(`${RAW}/cars/${id}.glb`), parts = [], tex = new Map();
  for (const t of doc.getRoot().listTextures()) { const { data, info } = await sharp(Buffer.from(t.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true }); tex.set(t, { data, ...info }); }
  for (const n of doc.getRoot().listNodes()) if (/^WheelFront[LR]$/.test(n.getName())) n.setRotation([0, 0, 0, 1]); // straighten pre-steered wheels
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue; const M = node.getWorldMatrix(), det = M[0] * (M[5] * M[10] - M[6] * M[9]) - M[4] * (M[1] * M[10] - M[2] * M[9]) + M[8] * (M[1] * M[6] - M[2] * M[5]);
    let name = node.getName(); for (let p = node.getParentNode(); p; p = p.getParentNode()) name += ' ' + p.getName();
    for (const pr of mesh.listPrimitives()) {
      const P = pr.getAttribute('POSITION'), Nn = pr.getAttribute('NORMAL'), U = pr.getAttribute('TEXCOORD_0'), m = pr.getMaterial(), I = pr.getIndices(), n = I ? I.getCount() : P.getCount(), v = [], t = m?.getBaseColorTexture() && tex.get(m.getBaseColorTexture()), f = m?.getBaseColorFactor() || [.5, .5, .5, 1], e = [];
      for (let i = 0; i < n; i++) { const k = I ? I.getScalar(i) : i, p = mul(M, P.getElement(k, e), 1), q = Nn ? mul(M, Nn.getElement(k, e), 0) : [0, 1, 0], l = Math.hypot(...q) || 1; let c = f.slice(0, 3); if (t && U) { const u = U.getElement(k, e), x = Math.floor(((u[0] % 1) + 1) % 1 * t.width) % t.width, y = Math.floor(((u[1] % 1) + 1) % 1 * t.height) % t.height, o = (y * t.width + x) * t.channels; c = c.map((a, j) => a * lin(t.data[o + j] / 255)); } v.push({ p, n: q.map(a => a / l), c }); }
      if (det < 0) for (let i = 0; i < n; i += 3) [v[i + 1], v[i + 2]] = [v[i + 2], v[i + 1]];
      parts.push({ v, name, role: role(m, name.split(' ')[0]), mat: m?.getName() || '' });
    }
  }
  // Normalise: length along z, nose at +z, metres, tyres on y=0
  const bb = ps => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const { v } of ps) for (const { p } of v) for (let i = 0; i < 3; i++) { a[i] = Math.min(a[i], p[i]); b[i] = Math.max(b[i], p[i]); } return [a, b]; };
  let [a, b] = bb(parts); const swap = b[0] - a[0] > b[2] - a[2], s = len / Math.max(b[0] - a[0], b[2] - a[2]), cx = (a[0] + b[0]) / 2, cz = (a[2] + b[2]) / 2, sg = flip ? -1 : 1;
  for (const { v } of parts) for (const q of v) { let x = (q.p[0] - cx) * s, y = (q.p[1] - a[1]) * s, z = (q.p[2] - cz) * s, [nx, ny, nz] = q.n; if (swap) [x, z, nx, nz] = [-z, x, -nz, nx]; q.p = [x * sg, y, z * sg]; q.n = [nx * sg, ny, nz * sg]; }
  for (const p of [...parts]) if (/wheels(\.001)?_wheels|wheels(\.001)?_mov/.test(p.name)) { parts.splice(parts.indexOf(p), 1); const q = {}; for (let i = 0; i < p.v.length; i += 3) { const t = p.v.slice(i, i + 3); (q[(t[0].p[0] > 0) + ',' + (t[0].p[2] > 0)] ??= []).push(...t); } for (const v of Object.values(q)) parts.push({ ...p, v }); } // left+right wheels in one mesh
  for (const p of [...parts]) { // no maker badges or lettering
    if (/EMBLEM|_0098_|logo/i.test((p.mat || '') + p.name)) parts.splice(parts.indexOf(p), 1);
  }
  const W = [[], [], [], []], body = [];
  for (const p of parts) { const [lo, hi] = bb([p]), d = hi.map((h, i) => h - lo[i]), c = hi.map((h, i) => (h + lo[i]) / 2); if (/wheel|tire|tyre|rim_|_rim|hub_|disc|nuts|centre|brake /i.test(p.name.replace(/Steering\w*/gi, '')) && d[0] < .55 && d[1] < 1.15 && c[1] < .65 && Math.abs(c[2]) > .4 && !/caliper|logo/i.test(p.name)) W[(c[2] > 0 ? 0 : 2) + (c[0] > 0 ? 0 : 1)].push(p); else body.push(p); }
  const meta = { size: [0, 0, 0], wheels: [] }; [a, b] = bb(body); meta.size = b.map((h, i) => +(h - a[i]).toFixed(3)); meta.y0 = +a[1].toFixed(3);
  for (const w of W) { if (!w.length) { console.log('  !! missing wheel', id); continue; } const [lo, hi] = bb(w), c = hi.map((h, i) => (h + lo[i]) / 2), r = (hi[1] - lo[1]) / 2; meta.wheels.push([...c, r].map(q => +q.toFixed(3))); for (const p of w) for (const q of p.v) q.p = q.p.map((x, i) => x - c[i]); }
  for (const [lod, budget] of [['', 78000], ['.lod', 15000]]) {
    const out = new Document(), buf = out.createBuffer(), scene = out.createScene(); let total = 0;
    const emit = (ps, name, share) => {
      const by = {}; for (const p of ps) (by[p.role] ??= []).push(p); const tot = ps.reduce((q, p) => q + p.v.length / 3, 0), mesh = out.createMesh(name);
      for (const r in by) {
        const map = new Map(), idx = []; let pos = [], nor = [], col = []; for (const { v } of by[r]) for (const q of v) { const qp = q.p.map(x => Math.round(x * 4e3) / 4e3), k = qp.join() + (r === 'misc' || r === 'metal' ? '|' + q.c.map(x => Math.round(x * 20)).join() : ''); let i = map.get(k); if (i === undefined) { i = pos.length / 3; map.set(k, i); pos.push(...qp); nor.push(...q.n); col.push(...q.c.map(x => Math.round(Math.min(1, x) * 255)), 255); } idx.push(i); }
        const P = new Float32Array(pos), tris = idx.length / 3, w = { paint: 2.2, paint2: 2, glass: 1, misc: .7, light: .5, tail: .5, metal: 1 }[r], sum = Object.entries(by).reduce((q, [k, l]) => q + ({ paint: 2.2, paint2: 2, glass: 1, misc: .7, light: .5, tail: .5, metal: 1 }[k]) * l.reduce((z, p) => z + p.v.length / 3, 0), 0);
        const target = Math.min(tris, Math.max(60, Math.floor(share * w * tris / sum))) * 3; let I = new Uint32Array(idx);
        if (target < I.length) { I = MeshoptSimplifier.simplify(I, P, 3, target, lod ? .05 : .012)[0]; if (!lod && I.length > target * 1.6) { const Nn = new Float32Array(nor); I = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, Nn, 3, [.1, .1, .1], null, target, lod ? .12 : .03, ['Permissive'])[0]; } }
        { ({ pos, nor, col, I } = crease(pos, col, I)); }
        const re = new Map(), a1 = [], a2 = [], a3 = [], ii = []; for (const i of I) { let k = re.get(i); if (k === undefined) { k = a1.length / 3; re.set(i, k); a1.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); a2.push(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]); a3.push(...col.slice(i * 4, i * 4 + 4)); } ii.push(k); }
        const acc = (t, A) => out.createAccessor().setType(t).setArray(A).setBuffer(buf), pr = out.createPrimitive().setIndices(acc('SCALAR', new Uint32Array(ii))).setAttribute('POSITION', acc('VEC3', new Float32Array(a1))).setAttribute('NORMAL', acc('VEC3', new Float32Array(a2))).setMaterial(out.createMaterial(r)); if (r === 'misc' || r === 'metal') pr.setAttribute('COLOR_0', acc('VEC4', new Uint8Array(a3)).setNormalized(true)); mesh.addPrimitive(pr); total += ii.length / 3;
      }
      scene.addChild(out.createNode(name).setMesh(mesh));
    };
    emit(body, 'body', budget * .84); W.forEach((w, i) => w.length && emit(w, 'w' + i, budget * .04));
    await out.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await io.write(`public/cars/${id}${lod}.glb`, out); console.log(id + lod, Math.round(total), 'tris', (fs.statSync(`public/cars/${id}${lod}.glb`).size / 1e3 | 0) + 'KB', lod ? '' : JSON.stringify(meta), lod ? '' : [...new Set(body.filter(p => p.role === 'misc').map(p => p.mat))].slice(0, 14).join('|'));
  }
  return meta;
}
if (want('cars')) { const m = {}; for (const id in CARS) m[id] = await car(id, CARS[id]); fs.writeFileSync('src/carmeta.json', JSON.stringify(m)); }
if (want('tex')) await Promise.all(fs.readdirSync(RAW + '/tex').map(f => sharp(`${RAW}/tex/${f}`).resize(f.startsWith('asphalt') ? 2048 : 1024).webp({ quality: f.includes('_nor') ? 88 : 80 }).toFile(`public/tex/${f.replace('.jpg', '.webp')}`)));
if (want('sky')) for (const f of fs.readdirSync(RAW + '/sky')) await sharp(`${RAW}/sky/${f}`, { limitInputPixels: false }).resize(4096, 2048).webp({ quality: 84 }).toFile(`public/sky/${f.replace('.jpg', '.webp')}`);
if (want('props')) for (const [id, tris] of Object.entries({ boulder_01: 2600, namaqualand_cliff_02: 9000, old_tyre: 500, Barrel_01: 700, quiver_tree_02: 5000 })) {
  const d = await io.read(`${RAW}/props/${id}/${id}.gltf`), n = d.getRoot().listMeshes().reduce((s, m) => s + m.listPrimitives().reduce((q, p) => q + (p.getIndices()?.getCount() || 0) / 3, 0), 0);
  await d.transform(dedup(), flatten(), join(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: tris / n, error: id === 'boulder_01' ? 1 : .08 }), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [id.includes('cliff') ? 1024 : 512, id.includes('cliff') ? 1024 : 512] }), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await io.write(`public/props/${id}.glb`, d); console.log(id, n, (fs.statSync(`public/props/${id}.glb`).size / 1e3 | 0) + 'KB');
}
if (want('props')) for (const [id, ratio] of Object.entries({ boulder_01: .28, namaqualand_cliff_02: .2, quiver_tree_02: .3 })) { // lighter copies for phones
  const d = await io.read(`public/props/${id}.glb`); await d.transform(dequantize(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio, error: 1 }), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512] }), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await io.write(`public/props/${id}.lod.glb`, d);
}
