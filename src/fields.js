// Open battle arenas: the same questions a circuit answers (track.js), but for a yard you can drive through in any direction and on more than one level.
// Pure maths, no drawing: physics, bots, tests and the scenery (battle.js) all read this one layout.
const { sin, cos, abs, min, max, hypot, PI } = Math, cl = (v, a, b) => v < a ? a : v > b ? b : v;
const KIND = { cone: { r: .19, h: .66, m: 5 }, barrel: { r: .3, h: .87, m: 24 }, tyre: { r: .32, h: .24, m: 9 }, crate: { r: .44, h: .8, m: 14 } };
/** Box: middle, size across / along its heading, bottom and top. A ramp is a box whose top climbs from `lo` to `y1` along its heading. */
const box = (k, x, z, w, l, y1, o = {}) => ({ k, x, z, w, l, y0: 0, y1, ry: 0, ...o }), ramp = (x, z, w, l, y1, ry, o = {}) => box('ramp', x, z, w, l, y1, { ry, lo: 0, ...o });

/* IRON PIT: a raised crusher yard in the middle with four ways up, container streets around it, a container bridge to jump, a wide lane along the wall. */
const pit = () => {
  const C = (x, z, ry = 0, n = 1) => box('container', x, z, 3, 12, 3 * n, { ry, n }), s = [box('yard', 0, 0, 30, 30, 3, {}), box('crusher', 0, 0, 9, 9, 11, { y0: 3 })];
  for (const [x, z, ry] of [[0, -23, 0], [0, 23, PI], [23, 0, -PI / 2], [-23, 0, PI / 2]]) s.push(ramp(x, z, 11, 16, 3, ry));
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) s.push(C(x * 34, z * 27, x * z * .5, 2), C(x * 58, z * 24, 0, 1), C(x * 47, z * 40, PI / 2, x * z > 0 ? 2 : 1), box('pile', x * 72, z * 46, 13, 13, 5, { ry: .4 }));
  // the bridge: two container rows in line with a ramp at each outer end and a gap to fly over
  for (const q of [1, -1]) { s.push(box('deck', q * 15, 50, 16, 7, 3, { ry: 0 }), ramp(q * 31, 50, 7, 16, 3, q > 0 ? -PI / 2 : PI / 2)); s.push(box('deck', q * 15, -50, 16, 7, 3), ramp(q * 31, -50, 7, 16, 3, q > 0 ? -PI / 2 : PI / 2)); s.push(box('crane', q * 80, 0, 5, 12, 12)); }
  return s;
};
/* NEON GRID: two parking decks above the floor, joined by a bridge, with ramps at both ends of each and pillars underneath. */
const grid = () => {
  const s = [], D = 5, deck = (x, z, w, l) => s.push(box('deck', x, z, w, l, D, { y0: D - .5 }));
  deck(0, 38, 120, 32); deck(0, 2, 13, 40); deck(0, -34, 60, 32);
  for (const q of [1, -1]) { s.push(ramp(q * 46, 8, 11, 28, D, 0)); s.push(ramp(q * 44, -34, 11, 28, D, q > 0 ? -PI / 2 : PI / 2)); }
  for (let x = -52; x <= 52; x += 26) for (const z of [30, 46]) s.push(box('pillar', x, z, 1.5, 1.5, D - .5)); for (const x of [-22, 0, 22]) for (const z of [-42, -26]) s.push(box('pillar', x, z, 1.5, 1.5, D - .5));
  // parapets, open where you may leap down
  const rail = (x, z, w, l) => s.push(box('rail', x, z, w, l, D + .95, { y0: D })); rail(-26, 22.3, 26, .5); rail(26, 22.3, 26, .5); rail(0, 53.7, 120, .5); rail(59.7, 38, .5, 31); rail(-59.7, 38, .5, 31); rail(-21, -18.3, 18, .5); rail(21, -18.3, 18, .5); rail(0, -49.7, 60, .5); rail(6.3, -8, .5, 12); rail(-6.3, 12, .5, 12);
  for (const q of [1, -1]) { s.push(box('booth', q * 24, 6, 5, 9, 3.2)); s.push(box('barrier', q * 68, 20, 1, 16, 1.1), box('barrier', q * 68, -12, 1, 16, 1.1), box('barrier', q * 26, -9, 14, 1, 1.1)); }
  return s;
};
const P = (...a) => a, ring = (n, rx, rz, o = 0) => Array.from({ length: n }, (_, i) => { const a = o + i / n * 2 * PI; return [sin(a) * rx, cos(a) * rz]; });
export const FIELDS = [
  { id: 'pit', name: 'Iron Pit', line: 'Scrapyard at sunset. Four ways up, plenty of ways down', level: 2, pace: 1, wind: 0, open: true, hx: 92, hz: 66, vmax: .5, solids: pit(),
    grid: ring(6, 84, 58, .3), orbs: P([0, 11], [0, -11], [52, 50], [-52, 50], [52, -50], [-52, -50], [70, 0], [-70, 0], [15, 50], [-15, -50]), cans: P([11, 0], [-11, 0], [0, 40], [0, -40], [62, 40], [-62, -40], [-62, 40], [62, -40]), pads: P([0, 60, PI / 2], [0, -60, -PI / 2], [86, 30, PI], [-86, -30, 0]),
    drops: P([11, 11], [-11, -11], [52, 12], [-52, 12], [52, -12], [-52, -12], [28, 38], [-28, -38], [84, -52], [-84, 52]), exits: P([84, 54], [-84, 54], [84, -54], [-84, -54]),
    props: P(['barrel', 40, 8], ['barrel', 41, 9], ['barrel', 40.4, 9.6], ['barrel', -40, -8], ['barrel', -41, -9], ['tyre', 20, 36], ['tyre', 20.6, 36.8], ['tyre', -20, -36], ['tyre', -20.7, -36.5], ['barrel', 66, 30], ['barrel', 67, 31], ['barrel', -66, -30], ['barrel', -67, -31], ['cone', 26, -8], ['cone', 26, 8], ['cone', -26, -8], ['cone', -26, 8], ['crate', 29, -8], ['crate', 29, 8], ['crate', -29, -8], ['crate', -29, 8], ['tyre', 62, -52], ['tyre', 62.8, -52.4], ['tyre', -62, 52], ['tyre', -62.8, 52.4], ['barrel', 4, 38], ['barrel', -4, -38]) },
  { id: 'neon', name: 'Neon Grid', line: 'Parking decks under the city. Two levels, blind pillars, leaps off the edge', level: 3, pace: 1, wind: 0, open: true, hx: 78, hz: 62, vmax: .5, solids: grid(),
    grid: ring(6, 70, 56, .5), orbs: P([0, 38], [40, 38], [-40, 38], [0, -34], [0, 2], [34, 8], [-34, 8], [12, -34], [-12, -34], [70, 4], [-70, 4]), cans: P([20, 38], [-20, 38], [20, -34], [-20, -34], [60, -10], [-60, -10], [14, 8], [-14, 8]), pads: P([0, 58, PI / 2], [0, -57, -PI / 2], [74, -20, PI], [-74, 40, 0]),
    drops: P([50, 44], [-50, 44], [0, 30], [0, -40], [30, 14], [-30, 14], [64, 32], [-64, 32], [60, -52], [-60, -52]), exits: P([70, 54], [-70, 54], [70, -54], [-70, -54]),
    props: P(['cone', 30, -4], ['cone', 32, -4], ['cone', -30, -4], ['cone', -32, -4], ['cone', 14, 16], ['cone', -14, 16], ['crate', 35, -4], ['crate', -35, -4], ['crate', 17, 16], ['crate', -17, 16], ['barrel', 66, 30], ['barrel', 66.8, 30.6], ['barrel', -66, 30], ['barrel', -66.8, 30.6], ['tyre', 40, -54], ['tyre', 40.7, -54.6], ['tyre', -40, -54], ['tyre', -40.7, -54.6], ['barrel', 0, -56], ['barrel', 1, -56.4]) },
];
const cache = new Map(), STEP = 6;
export function makeField(def) {
  if (cache.has(def.id)) return cache.get(def.id); const S = def.solids; for (const b of S) { b.s = sin(b.ry); b.c = cos(b.ry); b.r = hypot(b.w, b.l) / 2; }
  const HX = def.hx, HZ = def.hz, wall = 1e3, local = (b, x, z) => { const X = x - b.x, Z = z - b.z; return [X * b.c - Z * b.s, X * b.s + Z * b.c]; }; // across, along
  const top = (b, v) => b.lo === undefined ? b.y1 : b.lo + (b.y1 - b.lo) * cl(v / b.l + .5, 0, 1);
  /** The surface a wheel at height y would stand on. */
  const surface = (x, z, y = 1e9) => { let h = 0, on = null; for (const b of S) { const X = x - b.x, Z = z - b.z; if (abs(X) > b.r || abs(Z) > b.r) continue; const [u, v] = local(b, x, z); if (abs(u) > b.w / 2 || abs(v) > b.l / 2) continue; const t = top(b, v); if (t > h && t <= y + .75) { h = t; on = b; } } return [h, on]; };
  const frame = (x, z, y) => { const [h, b] = surface(x, z, y), g = b?.lo !== undefined ? (b.y1 - b.lo) / b.l : 0, out = abs(x) > HX + 2 || abs(z) > HZ + 2; return { i: 0, s: 0, cx: x, cy: h, cz: z, x, z, tx: 0, tz: 1, h: 0, slope: g * (b?.c || 0), bank: -g * (b?.s || 0), k: 0, lat: out ? 2 * wall : 0, y: h }; };
  /** Is something solid here, for a car standing at height y? r = how much room it needs around it. */
  const blocked = (x, z, y, r = 1.5) => { if (abs(x) > HX - r || abs(z) > HZ - r) return true; for (const b of S) { const X = x - b.x, Z = z - b.z; if (abs(X) > b.r + r || abs(Z) > b.r + r || b.y0 > y + 1.4) continue; const [u, v] = local(b, x, z); if (abs(u) < b.w / 2 + r && abs(v) < b.l / 2 + r && top(b, v) > y + .9) return true; } return false; };
  /** Drive a straight line in the mind: the height at its end, or null when something is in the way. drop = leaps down are fine. */
  const walk = (ax, az, ay, bx, bz, r = 1.5, drop = false) => { const d = hypot(bx - ax, bz - az), n = max(1, Math.ceil(d / 1.5)); let y = ay; for (let i = 1; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n, h = surface(x, z, y)[0]; if (h > y + .8 || !drop && h < y - .8 || blocked(x, z, h, r)) return null; y = h; } return y; };
  // Where bots may go: a node every few metres on every level, joined wherever a car fits through. Built from the layout, so it can never disagree with it.
  const nodes = [], at = new Map(); for (let i = -20; i <= 20; i++) for (let j = -20; j <= 20; j++) { const x = i * STEP, z = j * STEP; if (abs(x) > HX - 3 || abs(z) > HZ - 3) continue; const seen = new Set(); for (const y of [0, 3.2, 5.2]) { const h = surface(x, z, y)[0]; if (seen.has(h) || blocked(x, z, h, 1.7)) continue; seen.add(h); const n = { id: nodes.length, x, z, y: h, to: [] }; nodes.push(n); (at.get(`${i},${j}`) || at.set(`${i},${j}`, []).get(`${i},${j}`)).push(n); } }
  for (const n of nodes) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (i || j) for (const m of at.get(`${Math.round(n.x / STEP) + i},${Math.round(n.z / STEP) + j}`) || []) { const y = walk(n.x, n.z, n.y, m.x, m.z, 1.6, true); if (y !== null && abs(y - m.y) < .3) n.to.push([m, hypot(m.x - n.x, m.z - n.z) + (n.y - m.y > 1 ? 6 : 0)]); }
  { const ok = new Set([nodes.reduce((a, n) => n.to.length > a.to.length ? n : a)]); for (const n of ok) for (const [m] of n.to) ok.add(m); for (let i = nodes.length; i--;) if (!ok.has(nodes[i])) nodes.splice(i, 1); } // container tops nobody can drive to
  const near = (x, z, y) => { let b = null, d = 1e9; for (const n of nodes) { const q = hypot(n.x - x, n.z - z) + abs(n.y - y) * 6; if (q < d) { d = q; b = n; } } return b; };
  /** Way from here to there: nodes to pass, or null. */
  const path = (a, b) => { const s = near(a.x, a.z, a.y), e = near(b.x, b.z, b.y ?? 0), g = new Map([[s, 0]]), from = new Map(), open = new Set([s]); while (open.size) { let n = null, f = 1e9; for (const o of open) { const q = g.get(o) + hypot(o.x - e.x, o.z - e.z); if (q < f) { f = q; n = o; } } if (n === e) { const p = [e]; while (from.has(p[0])) p.unshift(from.get(p[0])); return p; } open.delete(n); for (const [m, w] of n.to) { const q = g.get(n) + w; if (q < (g.get(m) ?? 1e9)) { g.set(m, q); from.set(m, n); open.add(m); } } } return null; };
  const pose = (x, z, h, y = 0) => ({ ...frame(x, z, y), h, tx: sin(h), tz: cos(h) }), high = (x, z) => surface(x, z)[0], pt = ([x, z]) => ({ s: 0, lat: 0, x, y: high(x, z), z });
  const T = {
    /** Is this point in the air free, for a camera? */
    inside(x, y, z, r = .35) { if (abs(x) > HX - r || abs(z) > HZ - r) return true; for (const b of S) { const X = x - b.x, Z = z - b.z; if (abs(X) > b.r + r || abs(Z) > b.r + r || y < b.y0 - r) continue; const [u, v] = local(b, x, z); if (abs(u) < b.w / 2 + r && abs(v) < b.l / 2 + r && y < top(b, v) + r) return true; } return false; },
    /** Height of the lowest ceiling over this point, above y. */
    roof(x, z, y) { let h = 1e9; for (const b of S) if (b.y0 > y) { const [u, v] = local(b, x, z); if (abs(u) < b.w / 2 + .5 && abs(v) < b.l / 2 + .5) h = min(h, b.y0); } return h; },
    def, open: true, route: null, wallAt: () => wall, beyond: (s, l) => T.at(s, l), lane: () => false, HX, HZ, half: wall, wall, L: 1e9, DS: 1, ramps: [], gap: null, zones: [], nodes, wrap: d => d, zone: () => undefined, hole: () => false, inTunnel: () => false, surface, blocked, walk, path, near, top, solids: S,
    locate: (x, z, _, y) => frame(x, z, y), /** Garage and cameras ask for places by a line through the first start place: s metres on, lat to the right. */
    at(s = 0, lat = 0) { const g = T.grid(0), p = { ...g, x: g.x + g.tx * s - g.tz * lat, z: g.z + g.tz * s + g.tx * lat }; p.y = surface(p.x, p.z)[0]; return p; }, grid: i => { const [x, z] = def.grid[i % def.grid.length]; return pose(x, z, Math.atan2(-x, -z)); }, pose,
    /** The free spot to come back at: far from everybody in `away`, close to (x, z) when that is given. */
    safe(away = [], from = null) { let b = null, s = -1e9; for (const n of nodes) { if (n.y > .1 || n.to.length < 6) continue; let q = min(60, ...away.map(o => hypot(o.x - n.x, o.z - n.z))); if (from) q = min(q, 12) * 5 - hypot(from.x - n.x, from.z - n.z); if (q > s) { s = q; b = n; } } const far = away.length ? away.reduce((a, o) => hypot(o.x - b.x, o.z - b.z) < hypot(a.x - b.x, a.z - b.z) ? o : a) : null; let h = Math.atan2(-b.x, -b.z); for (let i = 0; i < 8; i++) { const k = h + [0, .8, -.8, 1.6, -1.6, 2.4, -2.4, PI][i]; if (T.walk(b.x, b.z, b.y, b.x + sin(k) * 14, b.z + cos(k) * 14, 1.6) !== null) { h = k; break; } } return pose(b.x, b.z, h, b.y); },
    orbs: def.orbs.map(pt), cans: def.cans.map(pt), drops: def.drops.map(pt), exits: def.exits.map(pt), pads: def.pads.map(([x, z, h]) => ({ ...pt([x, z]), h })), props: def.props.map(([k, x, z]) => ({ k, ...KIND[k], x, y: high(x, z), z })),
  };
  cache.set(def.id, T); return T;
}
