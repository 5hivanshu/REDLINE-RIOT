// What tyres leave behind, for every car in the race: rubber on tar, ruts in sand and snow, scratches on ice, a clear line through water. One ring of strips; the oldest go first.
import * as THREE from 'three';
import { SHADE, time } from './paint.js';
import { lite } from './tier.js';
const { min, max, hypot, sin, cos } = Math;
/** What a wheel is standing on. */
export const surface = (map, c) => c.zone === 'sand' || c.zone === 'ice' || c.zone === 'water' ? c.zone : c.off ? map === 'frost' ? 'snow' : map === 'canyon' || map === 'pit' ? 'sand' : map === 'neon' ? 'metal' : map === 'coast' ? 'gravel' : 'road' : map === 'neon' ? 'metal' : map === 'pit' ? 'sand' : 'road';
/** Colour, how dark, half the width in m, seconds it stays, and whether rolling alone leaves it. */
const MARK = { road: ['#050506', .62, .115, 46, false], metal: ['#0a0b0e', .4, .08, 26, false], sand: ['#4a2c16', .55, .16, 40, true], snow: ['#5d6d86', .6, .17, 50, true], gravel: ['#2e2417', .5, .15, 34, true], ice: ['#e8f2ff', .5, .05, 30, false], water: ['#0a0d12', .5, .15, 4, true] };
/** How strong a mark is, 0..1. Nothing in the air, nothing standing still. */
export function press(kind, c, v) { if (c.air > .05 || c.out > 0 || v < 3) return 0; const slip = min(1, max(0, (c.slip - 2.2) / 5)), lock = c.braking && v > 9 ? .28 : 0; return max(slip, lock, MARK[kind][4] ? .42 : 0); }
const X = [.8, -.8, .8, -.8], Z = [-1.42, -1.42, 1.42, 1.42];
export function createTyreMarks(scene) {
  const N = lite ? 1400 : 3600, p = new Float32Array(N * 12), q = new Float32Array(N * 16), b = new Float32Array(N * 8), g = new THREE.BufferGeometry(), ix = []; for (let i = 0; i < N; i++) { const o = i * 4; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  const P = new THREE.BufferAttribute(p, 3), Q = new THREE.BufferAttribute(q, 4), B = new THREE.BufferAttribute(b, 2); for (const a of [P, Q, B]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', P); g.setAttribute('color', Q); g.setAttribute('aB', B); g.setAttribute('e', new THREE.BufferAttribute(Float32Array.from({ length: N * 4 }, (_, i) => i % 2 ? 1 : -1), 1)); g.setIndex(ix);
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...SHADE, uniforms: { uT: time }, vertexShader: 'attribute vec4 color; attribute vec2 aB; attribute float e; uniform float uT; varying vec4 c; varying float x; varying vec2 w; void main(){ float a=(uT-aB.x)/aB.y; c=color; c.a*=a<0.||a>1.?0.:1.-a*a*a; x=e; w=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec4 c; varying float x; varying vec2 w; void main(){ float rib=.62+.38*smoothstep(-.3,.5,sin(x*13.)),n=.78+.22*sin(w.x*5.1+sin(w.y*4.3)*2.); float a=c.a*rib*n*smoothstep(1.,.6,abs(x)); gl_FragColor=vec4(c.rgb*a,a); }', premultipliedAlpha: true })); mesh.frustumCulled = false; mesh.renderOrder = 1; scene.add(mesh);
  const last = new Map(), col = new THREE.Color(); let head = 0, from = -1, wrote = 0; const flush = () => { if (!wrote) return; const n = min(wrote, N); for (const [a, k] of [[P, 12], [Q, 16], [B, 8]]) { a.clearUpdateRanges(); if (from + n <= N) a.addUpdateRange(from * k, n * k); a.needsUpdate = true; } wrote = 0; from = -1; };
  return {
    mesh, get size() { return N; }, get head() { return head; }, flush,
    lay(c, map) {
      const v = hypot(c.vx, c.vz), kind = surface(map, c), k = press(kind, c, v); let L = last.get(c.id); if (!k || !c.loc) { if (L) L.on = 0; return; } if (!L) last.set(c.id, L = { on: 0, w: X.map(() => new Float32Array(7)) });
      const h = c.vis, s = sin(c.h), z = cos(c.h), l = c.loc, nl = hypot(l.slope || 0, 1), nx = l.tz * l.bank - l.slope * l.tx / nl || 0, nz = -l.tx * l.bank - l.slope * l.tz / nl || 0, dx = h.x - (L.x ?? 0), dz = h.z - (L.z ?? 0), gap = hypot(dx, dz), [hue, dark, wide, life, rolls] = MARK[kind]; if (L.on && gap < (rolls ? .9 : .55) + v * .008) return;
      const on = L.on && gap < 7 && L.kind === kind, wheels = k > .45 || c.braking ? 4 : 2, a = dark * k, px = gap ? -dz / gap : z, pz = gap ? dx / gap : -s; col.set(hue); L.x = h.x; L.z = h.z; L.on = 1; L.kind = kind;
      for (let i = 0; i < 4; i++) { const o = L.w[i], ox = X[i] * z + Z[i] * s, oz = -X[i] * s + Z[i] * z, cx = h.x + ox, cz = h.z + oz, y = r => l.y - (nx * (cx + px * r - c.x) + nz * (cz + pz * r - c.z)) * nl + .03, A = [cx - px * wide, y(-wide), cz - pz * wide, cx + px * wide, y(wide), cz + pz * wide], al = i < wheels ? a * (i > 1 ? .6 : 1) : 0;
        if (on && (al || o[6])) { const j = head; if (from < 0) from = j; p.set(o.subarray(0, 6), j * 12); p.set(A, j * 12 + 6); for (let m = 0; m < 4; m++) { q[j * 16 + m * 4] = col.r; q[j * 16 + m * 4 + 1] = col.g; q[j * 16 + m * 4 + 2] = col.b; q[j * 16 + m * 4 + 3] = m < 2 ? o[6] : al; b[j * 8 + m * 2] = time.value; b[j * 8 + m * 2 + 1] = life; } head = (head + 1) % N; wrote++; } o.set(A); o[6] = al; }
    },
    clear() { b.fill(0); q.fill(0); B.clearUpdateRanges(); Q.clearUpdateRanges(); B.needsUpdate = Q.needsUpdate = true; last.clear(); wrote = 0; from = -1; },
  };
}
