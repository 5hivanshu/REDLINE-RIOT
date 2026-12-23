// Cars built from code: the brainrot bodies, wheel styles, toppers and body kits. Forward is +z, wheels touch y=0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LIGHT, paint, time } from './paint.js';
import { MEME0 } from './cfg.js';
import { lite } from './tier.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const { sin, cos, PI, sign, abs, pow, min, max } = Math;
const C = c => new THREE.Color(c);

/* ---------- materials ---------- */
const std = (color, rough = .5, metal = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...o });
const glowMat = (color, k = 3) => new THREE.MeshBasicMaterial({ color: C(color).multiplyScalar(k) });
const M = {
  black: std('#0d0c12', .45, .3), rubber: std('#141318', .85), dark: std('#26242e', .4, .6), chrome: std('#e8ecf5', .08, 1), white: std('#f6f3ee', .35),
  glass: new THREE.MeshPhysicalMaterial({ color: '#0a0b14', roughness: .04, metalness: .3, clearcoat: 1 }), pupil: std('#050508', .05), gold: std('#ffb52e', .16, 1),
  red: glowMat('#ff1a1a', 5), head: glowMat('#fff1d0', 6), teeth: std('#fffbe8', .25), pink: std('#ff7f9f', .5), orange: std('#ff8a1c', .45), brown: std('#5a3218', .7), green: std('#2f8a35', .6),
};
/* ---------- geometry helpers ---------- */
const crm = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/** Smooth organic hull through sections [z, cy, halfW, halfH, squareness]. `belly` paints the underside. */
function loft(sec, { belly, back = '#ffffff', edge = -.25, rings = 44, seg = 36 } = {}) {
  const pos = [], col = [], idx = [], n = sec.length - 1, cb = C(belly || back), ct = C(back), c = new THREE.Color();
  for (let r = 0; r <= rings; r++) {
    const q = r / rings * n, i = min(n - 1, Math.floor(q)), t = q - i, g = k => sec[max(0, min(n, k))];
    const v = [0, 1, 2, 3, 4].map(k => crm(g(i - 1)[k] ?? 2.4, g(i)[k] ?? 2.4, g(i + 1)[k] ?? 2.4, g(i + 2)[k] ?? 2.4, t));
    for (let s = 0; s <= seg; s++) {
      const a = s / seg * 2 * PI, e = 2 / max(1.6, v[4]), x = max(.004, v[2]) * sign(cos(a)) * pow(abs(cos(a)), e), yn = sign(sin(a)) * pow(abs(sin(a)), e);
      pos.push(x, v[1] + max(.004, v[3]) * yn, v[0]);
      c.copy(cb).lerp(ct, THREE.MathUtils.smoothstep(yn, edge - .12, edge + .12)); col.push(c.r, c.g, c.b);
    }
  }
  const w = seg + 1, flip = sec[0][0] > sec[n][0];
  for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) { const a = r * w + s, b = a + 1, d = a + w, e = d + 1; flip ? idx.push(a, d, b, b, d, e) : idx.push(a, b, d, b, e, d); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  const N = geo.attributes.normal; // weld the seam
  for (let r = 0; r <= rings; r++) { const a = r * w, b = a + seg, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
  // Close both ends: a hull whose last section is wide was open there, and you could look right through the car.
  const P = [...geo.attributes.position.array], Q = [...N.array], K = [...col]; for (const r of [0, rings]) { const a = r * w, o = P.length / 3, s = Math.sign(P[a * 3 + 2] - P[(r ? 0 : rings) * w * 3 + 2]) || 1, mid = sec[r ? n : 0]; P.push(0, mid[1], mid[0]); Q.push(0, 0, s); K.push(...K.slice(a * 3, a * 3 + 3)); for (let q = 0; q <= seg; q++) { P.push(...P.slice((a + q) * 3, (a + q) * 3 + 3)); Q.push(0, 0, s); K.push(...K.slice((a + q) * 3, (a + q) * 3 + 3)); } for (let q = 1; q <= seg; q++) idx.push(o, ...(s > 0 ? [o + q, o + q + 1] : [o + q + 1, o + q])); }
  for (const [k, l] of [['position', P], ['normal', Q], ['color', K]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(l, 3)); geo.setIndex(idx); return geo;
}
const box = (x, y, z, r = .06) => new RoundedBoxGeometry(x, y, z, 4, min(r, x / 2.01, y / 2.01, z / 2.01));
const sph = (r, a = 28, b = 20) => new THREE.SphereGeometry(r, a, b);
const cyl = (a, b, h, s = 32) => new THREE.CylinderGeometry(a, b, h, s);
const tor = (R, r, a = 2 * PI) => new THREE.TorusGeometry(R, r, 16, 48, a);
const lathe = p => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), 48);
const tube = (p, r, s = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(...q))), s, r, 12);
/** Flat fin drawn in the z/y plane, given a bevelled thickness along x. */
function fin(p, th = .05) {
  const s = new THREE.Shape(); s.moveTo(...p[0]); s.splineThru(p.slice(1).map(q => new THREE.Vector2(...q))); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelThickness: th * .6, bevelSize: th * .6, bevelSegments: 3, curveSegments: 14 });
  g.translate(0, 0, -th / 2); g.rotateY(-PI / 2); return g;
}
class Kit extends THREE.Group {
  /** Fuse still parts that share a material, so a car costs a handful of draw calls instead of dozens. Moving parts are marked live. */
  fuse() {
    for (const c of [...this.children]) c.fuse?.();
    const by = new Map(); for (const m of this.children) if (m.isMesh && !m.userData.live && !m.children.length) by.set(m.material, [...(by.get(m.material) || []), m]);
    for (const [mat, l] of by) if (l.length > 1) {
      const g = mergeGeometries(l.map(m => { m.updateMatrix(); const s = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const k in s.attributes) if (k !== 'position' && k !== 'normal' && !(k === 'color' && mat.vertexColors)) s.deleteAttribute(k); s.applyMatrix4(m.matrix); return s; }));
      for (const m of l) { m.geometry.dispose(); this.remove(m); } this.add_(g, mat);
    }
    return this;
  }
  live(m) { for (const x of [m].flat()) x.userData.live = true; return m; }
  add_(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz); m.castShadow = true; m.receiveShadow = true; this.add(m); return m;
  }
  both(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, ...s) { return [this.add_(geo, mat, x, y, z, rx, ry, rz, ...s), this.add_(geo, mat, -x, y, z, rx, -ry, -rz, ...s)]; }
  eyes(x, y, z, r, lid) {
    for (const s of [1, -1]) {
      this.add_(sph(r), M.white, s * x, y, z); this.add_(sph(r * .62), M.pupil, s * (x + r * .12), y - r * .02, z + r * .52); this.add_(sph(r * .16), M.head, s * x + r * .2, y + r * .35, z + r * 1.02);
      if (lid) this.add_(new THREE.SphereGeometry(r * 1.08, 24, 12, 0, 2 * PI, 0, PI * .45), lid, s * x, y, z, -.12);
    }
  }
}
const two = m => { const k = m.clone(); k.onBeforeCompile = m.onBeforeCompile; k.customProgramCacheKey = m.customProgramCacheKey; k.vertexColors = true; return k; };

/* ---------- anything: puffy 3D balloon from an emoji, word or picture ---------- */
export function puff(src, size = 2, onReady) {
  const g = new THREE.Group(), cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d', { willReadFrequently: true });
  const done = () => {
    const G = 72, d = new Float32Array((G + 1) ** 2), px = x.getImageData(0, 0, 512, 512).data, A = (i, j) => i < 1 || j < 1 || i >= G || j >= G ? 0 : px[(Math.floor(j / G * 511) * 512 + Math.floor(i / G * 511)) * 4 + 3];
    const w = G + 1; for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) d[j * w + i] = A(i, j) > 100 ? 99 : 0;
    const rel = (k, o, c) => { if (d[k + o] + c < d[k]) d[k] = d[k + o] + c; };
    for (let j = 1; j < G; j++) for (let i = 1; i < G; i++) { const k = j * w + i; rel(k, -1, 1); rel(k, -w, 1); rel(k, -w - 1, 1.41); rel(k, -w + 1, 1.41); }
    for (let j = G - 1; j > 0; j--) for (let i = G - 1; i > 0; i--) { const k = j * w + i; rel(k, 1, 1); rel(k, w, 1); rel(k, w + 1, 1.41); rel(k, w - 1, 1.41); }
    const R = 11, pos = [], uv = [], idx = [], id = {};
    const h = (i, j) => { let s = 0, n = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = d[max(0, min(G, j + b)) * w + max(0, min(G, i + a))]; s += q; n++; } const t = min(1, s / n / R); return d[j * w + i] ? .02 + .17 * Math.sqrt(1 - (1 - t) ** 2) : 0; };
    const v = (i, j, s) => id[`${i},${j},${s}`] ??= (pos.push((.5 - i / G) * size, (.5 - j / G) * size, s * h(i, j) * size), uv.push(i / G, 1 - j / G), pos.length / 3 - 1);
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      if (!(d[j * w + i] || d[j * w + i + 1] || d[(j + 1) * w + i] || d[(j + 1) * w + i + 1])) continue;
      for (const s of [-1, 1]) { const a = v(i, j, s), b = v(i + 1, j, s), c = v(i, j + 1, s), e = v(i + 1, j + 1, s); s < 0 ? idx.push(a, c, b, b, c, e) : idx.push(a, b, c, b, e, c); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map, alphaTest: .4, roughness: .3, clearcoat: 1, clearcoatRoughness: .08, side: THREE.DoubleSide }));
    m.castShadow = m.receiveShadow = true; g.add(m); onReady?.();
  };
  if (src.startsWith('data:image/')) {
    const im = new Image(); im.onload = () => { const s = 500 / max(im.width, im.height); x.drawImage(im, 256 - im.width * s / 2, 256 - im.height * s / 2, im.width * s, im.height * s); done(); }; im.src = src;
  } else {
    const word = /[\p{L}\p{N}]/u.test(src); let f = 420; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    const font = () => x.font = word ? `${f}px "Bowlby One", Impact, sans-serif` : `${f}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
    font(); let m = x.measureText(src); f *= min(1.5, 440 / max(m.width, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent)); font(); m = x.measureText(src);
    const gr = x.createLinearGradient(0, 100, 0, 420); gr.addColorStop(0, '#fff04a'); gr.addColorStop(.5, '#ff7a1a'); gr.addColorStop(1, '#ff2f8e'); x.fillStyle = gr;
    const y = 256 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, cx = 256 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2;
    if (word) { x.lineJoin = 'round'; x.lineWidth = 36; x.strokeStyle = '#2a0f3d'; x.strokeText(src, cx, y); }
    x.fillText(src, cx, y); done();
  }
  return g;
}

/* ---------- bodies. Each returns the y/z spot where toppers sit; animated bits go in k.anim ---------- */
const crown = (y, z, s = 1) => ({ y, z, s });
const BODY = [
  function anything(k, p, a, cfg) { const m = puff(cfg.any, 2.9); m.position.set(0, 1.95, -.1); k.add(m); k.anim.push((t, v) => { m.rotation.z = sin(t * 5) * .03 * (1 + v); m.scale.y = 1 + sin(t * 10) * .015; }); return crown(3.25, -.1, 1.1); },
  function gt(k, p, a) {
    k.add_(loft([[2.42, .4, .3, .06, 3], [2.36, .42, .82, .12, 3.4], [1.95, .48, .98, .2, 3.6], [1.2, .55, 1, .28, 3.6], [.2, .57, .95, .31, 4], [-.8, .6, 1.02, .34, 4], [-1.7, .66, 1.08, .34, 3.6], [-2.2, .7, 1.02, .28, 3.4], [-2.36, .72, .8, .18, 3]], { rings: 60 }), p);
    k.add_(loft([[1.25, .78, .5, .04, 3], [.7, .84, .72, .2, 3], [0, .87, .76, .36, 3], [-.7, .88, .72, .34, 3], [-1.5, .86, .55, .18, 3], [-2, .84, .4, .05, 3]]), M.glass);
    k.add_(loft([[.2, 1.235, .5, .012, 3], [-.1, 1.245, .56, .014, 3], [-.7, 1.232, .5, .012, 3], [-1.2, 1.14, .38, .02, 3]]), p);
    k.both(loft([[2.1, .5, .05, .05], [1.8, .62, .2, .2], [1.45, .66, .24, .26], [1.05, .62, .2, .2], [.7, .52, .05, .05]]), p, .84, 0, 0); k.both(loft([[-.8, .55, .05, .05], [-1.1, .68, .22, .24], [-1.5, .74, .26, .3], [-1.95, .7, .2, .22], [-2.25, .6, .05, .06]]), p, .88, 0, 0);
    k.add_(box(1.9, .05, .5), M.black, 0, .24, 2.25); k.add_(box(1.7, .14, .3), M.black, 0, .36, -2.3); for (let i = -3; i < 4; i++) k.add_(box(.03, .2, .5, .01), M.black, i * .2, .32, -2.35);
    k.both(box(.06, .12, 2, .03), a, 1.0, .3, -.1); k.both(box(.46, .045, .1, .02), M.head, .62, .57, 2.2, 0, .5); k.add_(box(1.7, .05, .06, .02), M.red, 0, .78, -2.36); k.both(cyl(.08, .08, .2), M.chrome, .3, .5, -2.4, PI / 2);
    k.add_(box(.22, .012, 1.0, .005), a, .28, .835, 1.55, .13); k.add_(box(.22, .012, 1.0, .005), a, -.28, .835, 1.55, .13);
    k.add_(box(2, .05, .42, .02), a, 0, 1.28, -2.1, -.12); k.both(box(.05, .4, .3, .02), M.black, .6, 1.05, -2.08, -.2);
    return crown(1.24, -.35, .8);
  },
  function shark(k, p, a) {
    k.add_(loft([[2.75, 1.34, .05, .04], [2.6, 1.32, .3, .18], [2.1, 1.25, .62, .46], [1.2, 1.2, .84, .7], [.1, 1.2, .88, .76], [-.9, 1.24, .7, .6], [-1.8, 1.36, .36, .34], [-2.4, 1.48, .16, .2], [-2.6, 1.5, .03, .06]], { belly: '#f2f4f7', rings: 64 }), two(p));
    k.add_(fin([[-.7, 0], [-.55, .5], [-.75, 1.05], [-.2, .8], [.55, 0]]), p, 0, 1.8, 0);
    const t = k.live(k.add_(fin([[.1, 0], [-.35, .55], [-.75, 1.15], [-.6, .4], [-.55, 0], [-.6, -.35], [-.6, -.7], [-.25, -.35]]), p, 0, 1.5, -2.35)); k.anim.push((s, v) => t.rotation.y = sin(s * 9) * (.15 + .2 * v));
    k.both(fin([[-.3, 0], [-.55, .5], [-.7, 1], [-.1, .7], [.35, 0]], .06), p, .72, .95, .3, 0, 0, -2.0);
    k.eyes(.55, 1.5, 1.95, .17); for (let i = 0; i < 3; i++) k.both(box(.02, .42, .05, .01), M.dark, .85 - i * .012, 1.2, .95 - i * .16, 0, 0, .12);
    k.add_(sph(1), std('#7a1026', .5), 0, 1.0, 2.05, .1, 0, 0, .5, .2, .42);
    for (let i = -4; i <= 4; i++) { const u = i / 4; k.add_(new THREE.ConeGeometry(.06, .17, 5), M.teeth, sin(u * 1.35) * .5, 1.09, 1.98 + cos(u * 1.35) * .45, PI); k.add_(new THREE.ConeGeometry(.05, .12, 5), M.teeth, sin(u * 1.35) * .45, .88, 1.95 + cos(u * 1.35) * .4); }
    return crown(1.72, 1.35, .85);
  },
  function throne(k, p, a) {
    k.add_(loft([[1.2, .75, .3, .2, 2.6], [.9, .72, .55, .3, 2.6], [0, .68, .6, .3, 2.6], [-1, .72, .62, .34, 3], [-1.2, .74, .5, .3, 3]]), p);
    k.add_(lathe([[.38, 0], [.42, .1], [.62, .4], [.88, .72], [.98, .92], [.96, 1], [.82, 1], [.76, .9], [.5, .55], [.05, .45]]), p, 0, .62, .5, 0, 0, 0, 1, 1, 1.18);
    k.add_(tor(.86, .13), a, 0, 1.66, .5, PI / 2, 0, 0, 1, 1.18, .7); k.add_(new THREE.CircleGeometry(.78, 40), new THREE.MeshPhysicalMaterial({ color: '#4fd6ff', roughness: .03, metalness: .1, emissive: '#0a5a88' }), 0, 1.48, .5, -PI / 2, 0, 0, 1, 1.15, 1);
    k.add_(box(1.75, 1.35, .62, .14), p, 0, 1.95, -1.1); k.add_(box(1.9, .16, .76, .07), p, 0, 2.7, -1.1); k.add_(cyl(.86, .86, .1, 40), a, 0, 2.4, -.68, PI / 2 - .12, 0, 0, 1, 1, 1.05);
    k.add_(sph(.07), M.chrome, .62, 2.3, -.76); k.add_(box(.34, .07, .07, .03), M.chrome, .5, 2.3, -.72);
    const d = new Kit(); d.add_(sph(.3), std('#ffd21c', .3), 0, .2, 0, 0, 0, 0, 1, .8, 1.25); d.add_(sph(.2), std('#ffd21c', .3), 0, .5, .2); d.add_(sph(.1), M.orange, 0, .47, .4, 0, 0, 0, 1.1, .5, 1); d.both(sph(.035), M.pupil, .1, .56, .36); d.position.set(0, 1.45, .6); k.add(d);
    k.anim.push((t) => { d.position.y = 1.46 + sin(t * 3) * .05; d.rotation.y = sin(t * .8) * .8; });
    return crown(2.78, -1.1, .9);
  },
  function banana(k, p, a) {
    k.add_(loft([[2.75, 2.15, .1, .1, 2], [2.45, 1.85, .2, .19, 2.6], [1.8, 1.3, .55, .48, 2.7], [.9, .98, .74, .6, 2.8], [0, .9, .78, .63, 2.8], [-.9, 1, .72, .58, 2.8], [-1.8, 1.4, .5, .44, 2.7], [-2.4, 1.9, .22, .2, 2.5], [-2.8, 2.35, .13, .12, 2]], { rings: 64 }), p);
    k.add_(sph(.13), M.brown, 0, 2.2, 2.76); k.add_(cyl(.12, .16, .34, 8), M.brown, 0, 2.44, -2.88, -.7);
    for (const [x, y, z, s] of [[.62, 1.2, .5, .12], [-.68, 1.05, -.3, .15], [.7, .95, -1, .1], [-.5, 1.42, 1.0, .09], [.3, 1.5, -.5, .13]]) k.add_(sph(s, 12, 8), M.brown, x, y, z, 0, 0, 0, .5, .8, 1);
    k.eyes(.32, 1.62, 1.75, .2, p); k.add_(tor(.3, .045, PI), M.brown, 0, 1.28, 2.25, -.5, 0, PI); k.add_(loft([[.5, 1.5, .3, .05], [.2, 1.52, .5, .1], [-.6, 1.55, .52, .1], [-.9, 1.55, .3, .05]]), M.black);
    return crown(1.5, .1, .9);
  },
  function croc(k, p, a) {
    k.add_(loft([[1.2, 1.35, .6, .5], [.4, 1.35, .74, .64], [-.8, 1.38, .7, .6], [-1.8, 1.5, .42, .4], [-2.7, 1.7, .1, .14]], { belly: '#d9d5a0', rings: 50 }), two(p));
    k.add_(loft([[3.05, 1.35, .1, .06], [2.9, 1.36, .34, .14, 3], [2.2, 1.38, .34, .15, 3], [1.5, 1.5, .52, .28], [.9, 1.55, .56, .34], [.5, 1.5, .3, .2]]), p);
    const jaw = k.live(k.add_(loft([[2.95, 0, .08, .04], [2.8, 0, .3, .08, 3], [2.1, 0, .32, .1, 3], [1.4, 0, .48, .16], [.9, .05, .4, .15]], { belly: '#d9d5a0', edge: .2 }), two(p), 0, 1.02, 0, .08)); k.anim.push((t, v) => jaw.rotation.x = .1 + abs(sin(t * 4)) * .07 * (1 + v));
    for (let i = 0; i < 9; i++) { const z = 1.45 + i * .17; k.both(new THREE.ConeGeometry(.045, .17, 5), M.teeth, .3, 1.2, z, PI); k.both(new THREE.ConeGeometry(.04, .14, 5), M.teeth, .27, 1.12 - (z - .9) * .07, z + .08); }
    k.eyes(.32, 1.88, 1.2, .16, p); k.both(sph(.06), M.black, .13, 1.52, 2.85);
    k.add_(box(5, .1, .95, .05), p, 0, 1.55, -.1); k.both(box(.7, .115, .97, .05), a, 2.05, 1.55, -.1); k.add_(box(2, .08, .5, .04), p, 0, 1.75, -2.45); k.add_(fin([[-.3, 0], [-.55, .9], [0, .9], [.5, 0]]), a, 0, 1.75, -2.4);
    for (const s of [1, -1]) { k.add_(loft([[.75, 0, .08, .08], [.5, 0, .22, .22], [-.4, 0, .2, .2], [-.7, 0, .05, .05]]), M.dark, s * 1.4, 1.45, .1); const r = new Kit(); for (let i = 0; i < 3; i++) r.add_(box(.1, 1.1, .03, .01), M.gold, sin(i * 2.094) * .3, cos(i * 2.094) * .3, 0, 0, 0, -i * 2.094, .8, .55, 1); r.position.set(s * 1.4, 1.45, .88); k.add(r); k.anim.push((t, v) => r.rotation.z = t * (14 + v * 26)); }
    for (let i = 0; i < 6; i++) k.add_(new THREE.ConeGeometry(.09, .22, 4), p, 0, 2.02 - i * .03, .3 - i * .36);
    return crown(1.92, .55, .7);
  },
  function capy(k, p, a) {
    k.add_(loft([[1.3, 1.3, .3, .3], [1, 1.25, .72, .66, 2.6], [.2, 1.18, .86, .74, 2.6], [-.9, 1.16, .92, .78, 2.6], [-1.75, 1.12, .7, .62, 2.5], [-2.1, 1.1, .2, .25]]), p);
    k.add_(loft([[2.5, 1.62, .3, .22, 3], [2.38, 1.64, .45, .36, 3.4], [1.9, 1.72, .5, .42, 3.2], [1.3, 1.84, .54, .48, 2.7], [.8, 1.8, .4, .42, 2.4], [.6, 1.75, .1, .1]]), p);
    k.add_(box(.7, .34, .1, .05), M.brown, 0, 1.76, 2.44, -.1); k.both(sph(.055), M.pupil, .17, 1.8, 2.5); k.add_(box(.4, .03, .06, .01), M.black, 0, 1.48, 2.45);
    k.both(sph(.15, 16, 12), p, .42, 2.3, .95, 0, 0, 0, 1, 1.1, .6); k.both(sph(.1), M.pupil, .5, 1.98, 1.62); k.both(box(.1, .06, .28, .03), p, .53, 2.05, 1.62, 0, .1, -.3);
    const o = k.live(k.add_(sph(.26), M.orange, 0, 2.52, 1.3)); k.add_(sph(.1), M.green, .06, 2.78, 1.3, 0, 0, .5, 1.5, .25, .7); k.anim.push(t => o.rotation.z = sin(t * 2) * .1);
    k.add_(box(1.3, .08, 1.1, .04), a, 0, 1.93, -.6);
    return crown(1.96, -.6, 1);
  },
  function cup(k, p, a) {
    k.add_(lathe([[.05, 0], [.62, .02], [.68, .12], [1.0, .75], [1.17, 1.6], [1.2, 1.7], [1.13, 1.72], [1.08, 1.6], [1.05, 1.45]]), p, 0, .75, 0); k.add_(lathe([[.05, .05], [.7, 0], [1.3, .08], [1.62, .22], [1.6, .28], [1.25, .16], [.05, .1]]), a, 0, .6, 0);
    k.add_(tor(.42, .12), p, 0, 1.65, -1.35, 0, PI / 2); k.add_(new THREE.CircleGeometry(1.08, 48), std('#8a5228', .25), 0, 2.32, 0, -PI / 2);
    const s = new THREE.Shape(); s.moveTo(0, -.55); s.bezierCurveTo(-.9, .1, -.5, .75, 0, .3); s.bezierCurveTo(.5, .75, .9, .1, 0, -.55); k.add_(new THREE.ExtrudeGeometry(s, { depth: .04, bevelSize: .04, bevelThickness: .03 }), std('#fff3dd', .4), 0, 2.31, 0, -PI / 2);
    k.eyes(.38, 1.75, .96, .2); k.add_(tor(.2, .035, PI), M.black, 0, 1.5, 1.05, .1, 0, PI); k.both(sph(.13), M.pink, .72, 1.5, .85, 0, 0, 0, 1, .6, .4);
    k.add_(cyl(.32, .32, .09, 24), std('#c98a46', .8), .9, .95, .95, .2, 0, .3); for (let i = 0; i < 5; i++) k.add_(sph(.045), M.brown, .9 + sin(i * 2) * .17, 1.0, .95 + cos(i * 2) * .17);
    return crown(2.4, 0, 1);
  },
  function duck(k, p, a) {
    k.add_(loft([[1.6, 1.15, .1, .1], [1.3, 1.1, .7, .5], [.5, 1.05, 1, .66], [-.6, 1.1, 1, .68], [-1.4, 1.35, .6, .5], [-2, 1.75, .2, .2], [-2.15, 1.85, .03, .04]]), p);
    k.add_(sph(.78, 40, 28), p, 0, 2.2, .75); k.add_(loft([[.9, 0, .28, .03], [.7, 0, .36, .1], [.2, .02, .36, .16], [0, 0, .3, .1]]), M.orange, 0, 2.08, 1.35); k.add_(loft([[.72, 0, .2, .03], [.4, 0, .28, .06], [0, 0, .28, .08]]), M.orange, 0, 1.92, 1.32, .15);
    k.eyes(.36, 2.42, 1.3, .17); const w = k.live(k.both(loft([[.7, 0, .06, .1], [.3, 0, .16, .36], [-.5, .12, .14, .32], [-1.1, .35, .03, .05]]), p, .98, 1.2, -.1)); k.anim.push((t, v) => w.forEach((m, i) => m.rotation.z = (i ? 1 : -1) * -(.1 + abs(sin(t * 8)) * .25 * v)));
    k.add_(tor(.5, .1), a, 0, 1.68, .62, PI / 2 - .2);
    return crown(2.92, .7, .9);
  },
  function loaf(k, p, a) {
    k.add_(loft([[1.15, 1.25, .84, .66, 3.6], [1.05, 1.26, .94, .74, 3.4], [0, 1.28, .96, .78, 3.4], [-1.6, 1.26, .95, .75, 3.4], [-1.72, 1.25, .82, .64, 3.6]], { belly: '#f6e3bd', edge: -.5 }), two(p));
    for (let i = 0; i < 4; i++) k.add_(loft([[.08, 0, .7, .02], [0, .05, .72, .04], [-.08, 0, .7, .02]]), std('#f8e6c0', .8), 0, 2.02, .6 - i * .62);
    k.add_(sph(.72, 36, 26), p, 0, 1.75, 1.35, 0, 0, 0, 1.08, .92, .85); k.both(new THREE.ConeGeometry(.27, .5, 4), p, .45, 2.42, 1.28, 0, PI / 4, -.28); k.both(new THREE.ConeGeometry(.15, .32, 4), M.pink, .45, 2.4, 1.37, 0, PI / 4, -.28);
    k.eyes(.3, 1.88, 1.82, .17); k.add_(sph(.07), M.pink, 0, 1.68, 1.98, 0, 0, 0, 1.3, .8, 1); k.both(tor(.1, .022, PI), M.black, .1, 1.6, 1.95, 0, 0, PI);
    for (const s of [1, -1]) for (let i = -1; i < 2; i++) k.add_(cyl(.012, .012, .7, 6), M.white, s * .72, 1.66 + i * .07, 1.75, 0, s * -.35, PI / 2 + i * s * .16);
    k.both(sph(.2), M.white, .4, .75, 1.3, 0, 0, 0, 1, .8, 1.3);
    const t = new Kit(); t.add_(tube([[0, 0, 0], [.1, .4, -.4], [-.1, .9, -.5], [.1, 1.35, -.3]], .11), p); t.position.set(0, 1.5, -1.7); k.add(t); k.anim.push(s => t.rotation.z = sin(s * 3) * .35);
    return crown(2.38, 1.3, .8);
  },
  function glizzy(k, p, a) {
    const bun = std('#d8904a', .6); k.both(loft([[2.1, 1, .1, .1], [1.9, 1, .4, .4], [1, .98, .48, .5], [-1, .98, .48, .5], [-1.9, 1, .4, .4], [-2.1, 1, .1, .1]], { belly: '#f4d9a6', edge: .55 }), two(std('#ffffff', .6)), .52, 0, 0).forEach(m => m.geometry = loft([[2.1, 1, .1, .1], [1.9, 1, .4, .4], [1, .98, .48, .5], [-1, .98, .48, .5], [-1.9, 1, .4, .4], [-2.1, 1, .1, .1]], { belly: '#d8904a', back: '#f6dcae', edge: .72 }));
    k.add_(box(1.1, .3, 3.6, .12), bun, 0, .72, 0); k.add_(loft([[2.75, 1.42, .06, .06], [2.6, 1.4, .3, .3], [2.1, 1.32, .4, .4], [0, 1.28, .42, .42], [-2.1, 1.32, .4, .4], [-2.6, 1.4, .3, .3], [-2.75, 1.42, .06, .06]]), p);
    k.add_(tube(Array.from({ length: 19 }, (_, i) => [sin(i * PI / 2) * .24, 1.71 - abs(i - 9) * .003, 2 - i * .222]), .075, 140), a);
    k.eyes(.2, 1.68, 2.3, .15); k.add_(tor(.13, .03, PI), M.black, 0, 1.42, 2.69, 0, 0, PI);
    return crown(1.78, .5, .9);
  },
  function moai(k, p, a) {
    const g = loft([[-1.35, -.1, .85, .72, 3.6], [-1.25, 0, .92, .82, 3.6], [-.75, .06, .86, .84, 3.4], [-.3, 0, .82, .74, 3.4], [.3, -.05, .84, .72, 3.6], [.75, -.02, .88, .76, 3.8], [1.2, -.12, .84, .66, 3.6], [1.4, -.14, .7, .52, 3.4]]); g.rotateX(-PI / 2); g.scale(1, 1, -1); g.index.array.reverse(); g.computeVertexNormals(); k.add_(g, p, 0, 1.95, -.2);
    k.add_(box(1.62, .3, .4, .13), p, 0, 2.62, .52, .1); k.add_(loft([[-.5, .28, .3, .22, 3], [-.1, .2, .22, .24, 3], [.5, 0, .13, .12, 3]]), p, 0, 2.06, .66, -PI / 2); k.both(sph(.23), M.black, .42, 2.36, .5, 0, 0, 0, 1.2, .6, .5);
    k.add_(box(.8, .13, .24, .06), p, 0, 1.38, .72); k.add_(box(.72, .12, .22, .06), p, 0, 1.22, .7); k.add_(box(.7, .03, .24, .01), M.black, 0, 1.3, .73); k.add_(box(1.2, .34, .42, .15), p, 0, .92, .6); k.both(box(.16, .95, .42, .08), p, .9, 2.1, -.05);
    k.add_(tor(.72, .07), M.gold, 0, .82, .1, PI / 2 + .25, 0, 0, 1.25, 1.1, 1); k.add_(cyl(.26, .26, .08), M.gold, 0, .62, 1.0, PI / 2 - .2);
    return crown(3.36, -.1, 1.1);
  },
  function toaster(k, p, a) {
    k.add_(box(1.75, 1.45, 3, .32), p, 0, 1.35, 0); k.add_(box(1.8, .2, 3.05, .09), M.black, 0, .7, 0); k.both(box(.28, .04, 2.3, .02), M.black, .36, 2.07, 0);
    const t = [1, -1].map(s => { const q = new Kit(); q.add_(box(.2, 1.05, 1.5, .09), std('#a8642a', .85)); q.add_(box(.22, .86, 1.3, .06), std('#f0c98a', .9)); q.add_(sph(.33, 14, 8, 0, PI), std('#a8642a', .85), 0, .44, .42, 0, 0, 0, .3, .6, 1); q.position.set(s * .36, 2.2, 0); k.add(q); return q; });
    k.anim.push((s, v) => t.forEach((q, i) => q.position.y = 2.2 + pow(abs(sin(s * 2.4 + i * 1.3)), 3) * .5 * (.35 + v)));
    k.add_(box(.42, .12, .2, .05), M.chrome, 0, 1.65, -1.6); k.add_(cyl(.14, .14, .1), a, .45, 1.1, -1.52, PI / 2); k.both(box(.03, .1, 2.2, .01), a, .885, 1.5, 0); k.both(box(.03, .05, 2.2, .01), a, .885, 1.3, 0);
    k.eyes(.4, 1.6, 1.45, .22); k.add_(tor(.26, .045, PI), M.black, 0, 1.25, 1.51, 0, 0, PI); k.add_(new THREE.CircleGeometry(.12, 20, PI, PI), M.pink, .08, 1.01, 1.54);
    return crown(2.1, -.95, 1);
  },
];

/* ---------- toppers ---------- */
const TOP = [
  () => null,
  (k, a, cfg) => { const m = puff(cfg.hat, 1.5); m.position.y = .72; k.add(m); k.anim.push(t => m.rotation.y = sin(t * 2) * .25); },
  k => { const s = []; for (let i = 0; i <= 60; i++) s.push([i / 60 * 2 * PI, i % 12 < 6 ? i % 12 / 6 : 2 - i % 12 / 6]); const g = new THREE.CylinderGeometry(.5, .42, .5, 60, 1, true), P = g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) P.setY(i, .02 + s[i % 61][1] * .42); g.computeVertexNormals(); k.add_(g, std('#ffb52e', .14, 1, { side: 2 }), 0, .28); k.add_(tor(.43, .06), M.gold, 0, .05, 0, PI / 2); for (let i = 0; i < 5; i++) { const b = (i * 12 + 6) / 60 * 2 * PI; k.add_(sph(.07), glowMat(['#ff2060', '#20d0ff', '#40ff60'][i % 3], 1.6), sin(b) * .52, .74, cos(b) * .52); } },
  (k, a) => { k.add_(new THREE.SphereGeometry(.45, 28, 14, 0, 2 * PI, 0, PI / 2), a); k.add_(cyl(.03, .03, .3), M.chrome, 0, .55); const r = new Kit(); r.add_(box(1.5, .03, .16, .01), M.orange); r.position.y = .7; k.add(r); k.anim.push((t, v) => r.rotation.y = t * (6 + 30 * v)); },
  (k, a) => { k.add_(cyl(.72, .72, .05), M.black, 0, .03); k.add_(cyl(.46, .4, .8), M.black, 0, .43); k.add_(cyl(.425, .415, .16), a, 0, .16); },
  (k, a) => { k.both(box(.08, .9, .3, .03), M.black, .6, .4, -.4); k.add_(box(2.6, .07, .62, .03), a, 0, .88, -.45, -.18); k.add_(box(2.4, .05, .3, .02), a, 0, 1.08, -.72, -.4); k.both(box(.05, .5, .85, .02), M.black, 1.3, .92, -.5); },
  (k, a) => k.both(loft([[1, 0, .02, .02], [.6, 0, .2, .2], [-.6, 0, .22, .22], [-.7, 0, .16, .16]]), a, .5, .24, -.3).forEach(m => { m.add(new THREE.Mesh(cyl(.17, .1, .16).rotateX(PI / 2), M.dark)); m.children[0].position.z = -.76; const f = new THREE.Mesh(new THREE.ConeGeometry(.12, .7, 16).rotateX(-PI / 2), glowMat('#ff8a2a', 5)); f.position.z = -1.15; m.add(f); k.anim.push((t, v) => f.scale.set(1, 1, .35 + v + sin(t * 40) * .15)); }),
  k => { for (const s of [1, -1]) k.add_(box(.52, .3, .08, .08), M.glass, s * .31, .18, .42); k.add_(box(1.2, .07, .1, .03), M.black, 0, .31, .42); k.both(box(.05, .06, .7, .02), M.black, .58, .3, .1); },
];

/* ---------- wheels: built round +x axle, radius .5 ---------- */
function wheel(type, a) {
  const k = new Kit(), R = (g) => g.rotateZ(PI / 2), ring = (r, t, m, x = 0) => k.add_(new THREE.TorusGeometry(r, t, lite ? 8 : 14, lite ? 26 : 40), m, x, 0, 0, 0, PI / 2);
  if (type === 1) { const dough = std('#d9954e', .6), ice = std('#ff6fb0', .22); ring(.31, .19, dough); ring(.31, .165, ice, .06); for (let i = 0; i < 16; i++) { const q = i * 2.4, r = .22 + (i % 3) * .08; k.add_(new THREE.CapsuleGeometry(.018, .06, 3, 6), glowMat(['#fff04a', '#4affd4', '#ffffff', '#7a5aff'][i % 4], .9), .215, sin(q) * r, cos(q) * r, i, 0, 0); } }
  else if (type === 2) { k.add_(R(cyl(.48, .5, .16, 36)), std('#d99a4a', .8)); ring(.46, .07, std('#c07c34', .8)); k.add_(R(cyl(.42, .42, .19, 36)), std('#ffc64a', .45)); for (let i = 0; i < 6; i++) k.add_(R(cyl(.09, .09, .22, 18)), std('#c9281e', .4), 0, sin(i * 1.05 + .3) * (i % 2 ? .15 : .3), cos(i * 1.05 + .3) * (i % 2 ? .15 : .3)); }
  else if (type === 3) { k.shoe = true; const w = std('#f7f7fa', .45); k.add_(loft([[.52, -.34, .08, .06], [.4, -.31, .17, .11, 3], [.1, -.27, .19, .15, 3], [-.2, -.2, .17, .24, 3], [-.36, -.18, .13, .22, 3], [-.42, -.2, .04, .1]]), a); k.add_(loft([[.56, -.44, .08, .03, 3], [.4, -.44, .2, .06, 4], [-.3, -.44, .19, .06, 4], [-.46, -.43, .08, .04, 3]]), w); for (let i = 0; i < 4; i++) k.add_(box(.22, .025, .035, .01), w, 0, -.11 - i * .035, .06 + i * .075, .5); k.both(box(.02, .06, .3, .01), w, .175, -.24, -.02, .35); k.add_(cyl(.09, .1, .5, 14), std('#f0efe8', .8), 0, .12, -.22); }
  else if (type === 4) { k.add_(R(cyl(.5, .5, .26, 40)), std('#1f7a33', .35)); k.add_(R(cyl(.45, .45, .275, 40)), std('#eaf5cf', .4)); k.add_(R(cyl(.42, .42, .29, 40)), std('#ff3b4a', .3)); for (let i = 0; i < 9; i++) k.add_(sph(.03, 8, 6), M.black, 0, sin(i * .7) * .27, cos(i * .7) * .27, 0, 0, 0, 5, 1.4, 1); }
  else if (type === 5) { k.add_(new THREE.IcosahedronGeometry(.5, 3), std('#ffffff', .08, 1, { flatShading: true }), 0, 0, 0, 0, 0, 0, .5, 1, 1); ring(.5, .05, glowMat('#ff4dff', 1.6)); }
  else { ring(.37, .13, M.rubber, .07); ring(.37, .13, M.rubber, -.07); k.add_(R(cyl(.47, .47, .18, 40)), M.rubber); k.add_(R(cyl(.36, .36, .3, 40, 1)), M.dark); for (let i = 0; i < 10; i++) { const q = i / 10 * 2 * PI; k.both(box(.03, .3, .045, .01), M.chrome, .155, cos(q) * .18, sin(q) * .18, q); } ring(.345, .022, a, .16); ring(.345, .022, a, -.16); k.add_(R(cyl(.06, .06, .36)), M.gold); }
  return k;
}

/* ---------- body kits, sized to the car: s = [width, height, length] ---------- */
const disc = c => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, ...LIGHT, uniforms: { uT: time, uC: { value: C(c) } }, vertexShader: 'varying vec2 vq; void main(){ vq=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 vq; uniform float uT; uniform vec3 uC; float h(float n){ return fract(sin(n)*43758.5); } void main(){ float r=length(vq),a=atan(vq.y,vq.x),t=clamp((r-2.75)/.75,0.,1.); float w=fract(a/6.2832+.12*r-uT*(.22+.2*(1.-t))); float b=0.; for(int i=0;i<5;i++){ float k=float(i),s=fract(w*(1.+k)+k*.37); b+=smoothstep(.0,.5,s)*smoothstep(1.,.6,s)*(.5+.5*sin(r*(22.+k*13.)+k)); } float e=smoothstep(0.,.12,t)*smoothstep(1.,.35,t); gl_FragColor=vec4(mix(uC,vec3(1.,.95,.85),pow(1.-t,3.))*b*.55*e,1.); }` });
const KIT = [
  () => {},
  (k, a, [w, h, l], g) => { const z = -l / 2 + .16, y = h + .1; k.both(box(.05, y - h * .62, .26, .02), M.black, w * .28, (y + h * .62) / 2, z + .1, -.12); k.add_(box(w * .92, .045, .4, .02), M.black, 0, y, z, -.13); k.add_(box(w * .88, .03, .16, .012), a, 0, y + .1, z - .2, -.42); k.both(box(.03, .26, .5, .012), a, w * .465, y + .02, z); k.add_(box(w * .74, .025, .5, .01), M.black, 0, .15, l / 2 - .42); for (const x of [-.36, -.12, .12, .36]) k.add_(box(.025, .13, .5, .01), M.black, x, .26, -l / 2 + .3); k.add_(box(w * .74, .025, .55, .01), M.black, 0, .33, -l / 2 + .28); },
  (k, a, [w, h, l]) => { k.add_(fin([[-l / 2 + .02, h * .72], [-l * .3, h * .8], [-.35, h * .98], [-.75, h + .16], [-l / 2 + .1, h + .24]], .03), a); k.both(box(.36, .02, .22, .008), M.black, w * .42, .42, l / 2 - .42, -.25, 0, .2); k.both(box(.3, .02, .18, .008), M.black, w * .43, .56, l / 2 - .55, -.3, 0, .2);  },
  (k, a, [w, h, l], g) => { k.both(fin([[-l / 2, h * .6], [-l * .35, h * .63], [-l * .41, h * .82], [-l / 2 - .1, h + .04], [-l / 2 - .13, h * .84]], .055), M.black, w * .38, 0, 0, 0, 0, -.12); k.both(box(.03, .035, l * .5, .012), g, w * .5, .25, 0); k.both(box(.05, .1, l * .5, .02), M.black, w * .49, .19, 0); k.add_(box(w * .6, .025, .03, .01), g, 0, h * .62, -l / 2 - .03); },
  (k, a, [w, h, l], g, cfg) => { const r = new THREE.Mesh(new THREE.RingGeometry(2.42, 2.78, 96, 2), disc(cfg.accent)); r.rotation.x = PI / 2 - .1; r.position.y = .4; r.renderOrder = 5; k.add(r); for (let i = 0; i < 3; i++) { const m = k.live(k.add_(sph(.05 + i * .03, 18, 12), i === 1 ? M.chrome : g)); k.anim.push(t => { const q = t * (.9 - i * .2) + i * 2.3, R = 2.5 + i * .1; m.position.set(cos(q) * R, .4 + sin(q) * R * .1, sin(q) * R); }); } },
  (k, a, [w, h, l], g) => { k.add_(box(w * .62, .05, 1.1, .02), M.black, 0, h + .07, -.35); for (const x of [-.45, -.15, .15, .45]) { k.add_(cyl(.1, .08, .12, 20), M.black, x, h + .12, .3, PI / 2); k.add_(cyl(.085, .085, .02, 20), M.head, x, h + .12, .37, PI / 2); } k.both(box(.3, .34, .02, .008), a, w * .4, .32, -l / 2 + .55); k.add_(box(.7, .1, .14, .03), M.black, 0, .5, l / 2 + .02); k.both(cyl(.075, .075, .03, 18), M.head, .2, .5, l / 2 + .1, PI / 2); k.add_(box(.5, .16, .5, .05), M.dark, 0, h + .17, -.55); },
];
export function buildKit(cfg, size, accent, glow) { const k = new Kit(); k.anim = []; KIT[cfg.spoil && cfg.kit === 1 ? 0 : cfg.kit](k, accent, size, glow, cfg); return k.fuse(); }
export function buildTop(cfg, accent) { const k = new Kit(); k.anim = []; TOP[cfg.top](k, accent, cfg); return k.fuse(); }
export const buildWheel = (type, accent) => wheel(type, accent).fuse();
/** A brainrot body on its go-kart chassis. crown = where a topper sits. */
export function buildMeme(cfg, u) {
  const k = new Kit(), body = new Kit(), i = cfg.body - MEME0, p = paint(cfg, u), a = std(cfg.accent, .35, .2); k.anim = body.anim = []; k.crown = BODY[i](body, p, a, cfg); body.fuse(); for (const o of body.children) if (o instanceof Kit) k.live(o); /* turns on its own: cutting the body into panels must leave it alone */ k.add(body);
  if (i !== 1) { // everything that is not a car gets a chassis
    const ch = new Kit(); ch.add_(box(1.5, .16, 3.9, .07), M.black, 0, .46, 0); ch.both(box(.1, .1, 3.6, .04), a, .8, .46, 0); ch.add_(box(1.9, .1, .4, .04), a, 0, .38, 2.05); ch.add_(box(1.8, .22, .16, .06), M.dark, 0, .52, -2);
    ch.both(cyl(.1, .1, .22), M.head, .62, .54, 2.12, PI / 2); ch.add_(box(1.5, .07, .05, .02), M.red, 0, .56, -2.1); ch.both(cyl(.09, .11, .5), M.chrome, .45, .4, -2.15, PI / 2 + .1); k.add(ch.fuse()); for (const z of [1.45, -1.45]) { const ax = new THREE.Mesh(cyl(.05, .05, 1.96), M.dark); ax.rotation.z = PI / 2; ax.position.set(0, .5, z); k.add(ax); }
  }
  return k;
}
export { loft, box, sph, cyl, fin, Kit, glowMat, std, C, M };
