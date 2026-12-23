// Pure track maths for one arena (no DOM/WebGL) so physics, bots and tests can share it.
// Heading h points along (sin h, cos h). Lateral offset is + to the right, so +x is the driver's left.
import { CatmullRomCurve3, Vector3 } from 'three';

export const N = 1200;
export const angDiff = (a, b) => { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
const lerp = (a, b, f) => a + (b - a) * f;
const cache = new Map();

export function makeTrack(def) {
  if (cache.has(def.id)) return cache.get(def.id);
  const curve = new CatmullRomCurve3(def.pts.map(p => new Vector3(...p)), true, 'centripetal'); curve.arcLengthDivisions = 6000;
  const L = curve.getLength(), DS = L / N, pts = curve.getSpacedPoints(N).slice(0, N), w = i => (i % N + N) % N;
  const X = pts.map(p => p.x), Y = pts.map(p => p.y), Z = pts.map(p => p.z), TX = [], TZ = [], SL = [];
  for (let i = 0; i < N; i++) { const a = pts[w(i - 1)], b = pts[w(i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); TX.push(dx / l); TZ.push(dz / l); SL.push((b.y - a.y) / l); }
  const H = TX.map((x, i) => Math.atan2(x, TZ[i])), smooth = (arr, r) => arr.map((_, i) => { let s = 0; for (let k = -r; k <= r; k++) s += arr[w(i + k)]; return s / (2 * r + 1); });
  const K = smooth(H.map((_, i) => angDiff(H[w(i + 1)], H[w(i - 1)]) / (2 * DS)), 8); // curvature, + = left turn
  const BANK = smooth(K.map(k => Math.max(-.13, Math.min(.13, k * 7))), 16);             // tan(bank), + raises the right side
  const ramps = def.ramps.map(r => ({ ...r, s: r.u * L }));
  const gap = ramps.filter(r => r.gap).map(r => ({ s: r.s + r.len, len: r.gap, end: r.s + r.len + r.gap }))[0] || null; // the hole in the road, if this arena has one
  const rampY = s => { if (gap && s >= gap.s && s < gap.end) return -15; return bump(s); }, bump = s => { for (const r of ramps) { const d = s - r.s; if (d >= 0 && d < r.len) { const t = d / r.len; return t * t * (1.6 - .6 * t) * r.h; } } return 0; };
  const sample = (j, f) => {
    const k = (j + 1) % N; let tx = lerp(TX[j], TX[k], f), tz = lerp(TZ[j], TZ[k], f); const l = Math.hypot(tx, tz); tx /= l; tz /= l;
    return { i: j, s: (j + f) * DS, cx: lerp(X[j], X[k], f), cy: lerp(Y[j], Y[k], f), cz: lerp(Z[j], Z[k], f), tx, tz, h: Math.atan2(tx, tz), slope: lerp(SL[j], SL[k], f), bank: lerp(BANK[j], BANK[k], f), k: lerp(K[j], K[k], f), lat: 0, y: 0 };
  };
  const finish = (o, lat) => { o.lat = lat; const r = rampY(o.s); o.y = o.cy + lat * o.bank + r; if (r > 0) o.slope += (rampY(o.s + .4) || r) / .4 - r / .4; return o; };
  // The second road: the barrier swings out by EX metres, eases back at the end, and an island keeps the two apart in between. It shares the lap's own metres, so laps, places and recovery need nothing new.
  const EX = 9.2, r0 = def.route, route = r0 && { ...r0, from: Math.round(r0.u[0] * N), to: Math.round(r0.u[1] * N) }, ext = new Float32Array(N); if (route) { const q = Math.round(46 / DS), e = t => t * t * (3 - 2 * t); route.a = route.from + q; route.b = route.to - q; route.lat = route.side * (def.wall + 5.1); for (let i = route.from; i <= route.to; i++) ext[i] = EX * e(Math.min(1, (i - route.from) / q, (route.to - i) / q)); }
  const T = {
    route, /** Barrier distance on the side of lat at a sample. */ wallAt: (i, lat) => def.wall + (route && Math.sign(lat) === route.side ? ext[w(i)] : 0), /** On the second road, or on the way in or out of it? */ lane: (i, lat) => !!route && i > route.from && i < route.to && lat * route.side > (i > route.a && i < route.b ? def.wall : def.half + .6),
    def, half: def.half, wall: def.wall, L, DS, X, Y, Z, TX, TZ, SL, K, BANK, ramps, gap, wrap: d => d > L / 2 ? d - L : d < -L / 2 ? d + L : d,
    /** Road frame at distance s along the lap and lateral offset lat. */
    at(s, lat = 0) { s = ((s % L) + L) % L; const q = s / DS, j = Math.min(N - 1, Math.floor(q)), o = finish(sample(j, q - j), lat); o.x = o.cx - o.tz * lat; o.z = o.cz + o.tx * lat; return o; },
    /** Like at(), for things that stand outside the barrier: beside the second road they move out with it. */
    beyond(s, lat) { const i = Math.floor((((s % L) + L) % L) / DS); return T.at(s, Math.abs(lat) >= def.wall - .01 ? lat + Math.sign(lat) * (T.wallAt(i, lat) - def.wall) : lat); },
    /** Nearest road frame to a world point. hint = last sample index, or -1 to search the whole lap. */
    locate(x, z, hint = -1) {
      let b = 0, bd = 1e18; const n = hint < 0 ? N : 31, st = hint < 0 ? 0 : hint - 15;
      for (let k = 0; k < n; k++) { const j = w(st + k), d = (X[j] - x) ** 2 + (Z[j] - z) ** 2; if (d < bd) { bd = d; b = j; } }
      let f = ((x - X[b]) * TX[b] + (z - Z[b]) * TZ[b]) / DS; if (f < 0) { b = w(b - 1); f += 1; }
      const o = sample(b, Math.max(0, Math.min(1, f))); return finish(o, -(x - o.cx) * o.tz + (z - o.cz) * o.tx);
    },
    /** Is this sample index over the hole? */
    hole: i => !!gap && w(i) * DS >= gap.s && w(i) * DS < gap.end,
    inTunnel: i => def.tunnel.some(([a, b]) => w(i) >= a * N && w(i) <= b * N),
    /** Triangle strip along the lap through [lateral, height] profile points, for physics colliders. */
    strip(prof, step = 1) {
      const v = [], f = [], c = N / step, n = prof.length;
      for (let i = 0; i < c; i++) { const j = i * step; for (const [l, dy] of prof) { const lat = Math.abs(l) >= def.wall - .01 ? l + Math.sign(l) * (T.wallAt(j, l) - def.wall) : l; v.push(X[j] - TZ[j] * lat, Y[j] + lat * BANK[j] + dy - (dy < 50 && T.hole(j) ? 15 : 0), Z[j] + TX[j] * lat); } }
      for (let i = 0; i < c; i++) for (let k = 0; k < n - 1; k++) { const a = i * n + k, b = (i + 1) % c * n + k; f.push(a, a + 1, b, a + 1, b + 1, b); }
      return [new Float32Array(v), new Uint32Array(f)];
    },
  };
  T.zones = def.zones.map(([u, len, q, k]) => ({ s: u * L, len, lat: q * def.half, w: def.half * .46, k }));
  /** Slippery patch under a point on the lap, if any. */
  T.zone = (s, lat) => T.zones.find(z => s > z.s && s < z.s + z.len && Math.abs(lat - z.lat) < z.w);
  T.pads = def.pads.map(([u, lat]) => ({ s: u * L, lat }));
  T.cans = def.orbs.map((u, i) => { const e = def.orbs[(i + 1) % def.orbs.length], s = (u + ((e - u + 1) % 1 || 1) / 2) % 1 * L, lat = (i % 2 ? .6 : -.6) * def.half, p = T.at(s, lat); return { s, lat, x: p.x, y: p.y, z: p.z }; }); // petrol, halfway between orb rows
  if (route) { const s = (route.a + route.b) / 2 * DS, p = T.at(s, route.lat); T.cans.push({ s, lat: route.lat, x: p.x, y: p.y, z: p.z }); } // something to find on the second road
  T.orbs = def.orbs.flatMap(u => [-.68, -.23, .23, .68].map(q => { const p = T.at(u * L, q * def.half); return { s: u * L, lat: q * def.half, x: p.x, y: p.y, z: p.z }; }));
  // Things to knock over: cones on corner entries, barrels and tyres on the verges. Same spots for everyone.
  const KIND = { cone: { r: .19, h: .66, m: 5 }, barrel: { r: .3, h: .87, m: 24 }, tyre: { r: .32, h: .24, m: 9 }, crate: { r: .44, h: .8, m: 14 } }; T.props = [];
  const put = (k, s, lat, up = 0) => { const p = T.at(s, lat); if (T.lane(p.i, lat)) return; /* nothing in the mouth of the second road */ T.props.push({ k, ...KIND[k], x: p.x, y: p.y + up, z: p.z }); };
  for (let i = 0, last = -99; i < N; i++) if (Math.abs(K[i]) > .011 && Math.abs(K[w(i - 12)]) <= .011 && i - last > 45) { last = i; const o = Math.sign(K[i]), s = i * DS; for (let q = 0; q < 5; q++) put('cone', s - 34 + q * 5, o * (def.half + 1.1)); put('barrel', s + 6, -o * (def.half + 1.6)); put('barrel', s + 7.2, -o * (def.half + 1.4)); put('crate', s + 22, -o * (def.half + .9)); put('crate', s + 23.2, -o * (def.half + 1.7)); put('crate', s + 22.6, -o * (def.half + 1.3), .82); for (let h = 0; h < 3; h++) put('tyre', s + 14, -o * (def.half + 1.5), h * .25); }
  T.props = T.props.slice(0, 112); cache.set(def.id, T); return T;
}
