// Highlights: the last seconds of the race are kept as numbers in a ring that never grows, the best moment is copied out, and played back with film cameras.
// Playback only moves pictures. The race itself goes on underneath, no rules run twice and nothing is sent to friends.
const { min, max, sin, cos, hypot, sqrt, floor, sign, PI } = Math, mix = (a, b, k) => a + (b - a) * k, cl = (v, a, b) => min(b, max(a, v)), turn = (a, b, k) => a + (((b - a) % (2 * PI) + 3 * PI) % (2 * PI) - PI) * k;
export const HZ = 30, SECS = 6, WIDE = 16, SHOTS = 4, EVENTS = 240;
/** x y z | q | heading vx vz | wheel hp riot stage out flags */
const put = (a, o, c) => { const p = c.vis, q = p.q; a[o] = p.x; a[o + 1] = p.y; a[o + 2] = p.z; a[o + 3] = q.x; a[o + 4] = q.y; a[o + 5] = q.z; a[o + 6] = q.w; a[o + 7] = c.h; a[o + 8] = c.vx; a[o + 9] = c.vz; a[o + 10] = c.wheel || 0; a[o + 11] = c.hp; a[o + 12] = max(0, c.riot || 0); a[o + 13] = c.stage || 0; a[o + 14] = max(0, c.out || 0); a[o + 15] = (c.boosting ? 1 : 0) | (c.drifting ? 2 : 0) | (c.titan > 0 ? 4 : 0) | (c.air > .12 ? 8 : 0) | (c.nitro ? 16 : 0) | (c.ghost > 0 ? 32 : 0); };
export function createTape(n, secs = SECS) {
  const FR = secs * HZ, size = n * WIDE + SHOTS * 4, a = new Float32Array(FR * size), T = new Float64Array(FR); let head = 0, len = 0; const ix = i => (head - len + i + FR * 2) % FR;
  const tape = {
    get length() { return len; }, get bytes() { return a.byteLength + T.byteLength; }, get from() { return len ? T[ix(0)] : 0; }, get to() { return len ? T[ix(len - 1)] : 0; },
    /** Keep a picture of the race, 30 times a second at most and never out of order. */
    push(t, cars, shots = []) { if (len && t - tape.to < 1 / HZ - 1e-4) return false; const o = head * size; for (let i = 0; i < n; i++) put(a, o + i * WIDE, cars[i]); for (let i = 0, p = o + n * WIDE; i < SHOTS; i++, p += 4) { const m = shots[i], on = m?.x !== undefined; a[p] = on ? m.x : NaN; a[p + 1] = on ? m.y : 0; a[p + 2] = on ? m.z : 0; a[p + 3] = on ? m.h || 0 : 0; } T[head] = t; head = (head + 1) % FR; len = min(FR, len + 1); return true; },
    /** Fill ghosts with the race at time t, between the two nearest pictures. */
    at(t, ghosts, shots) {
      if (!len) return; let lo = 0, hi = len - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; T[ix(m)] <= t ? lo = m : hi = m; } const A = ix(lo), B = ix(hi), k = hi === lo ? 0 : cl((t - T[A]) / (T[B] - T[A] || 1), 0, 1);
      ghosts.forEach((g, i) => { const p = A * size + i * WIDE, q = B * size + i * WIDE, near = hypot(a[q] - a[p], a[q + 2] - a[p + 2]) < 12 ? k : k < .5 ? 0 : 1 /* a reset is a jump, not a flight */, v = j => mix(a[p + j], a[q + j], near); const s = a[p + 3] * a[q + 3] + a[p + 4] * a[q + 4] + a[p + 5] * a[q + 5] + a[p + 6] * a[q + 6] < 0 ? -1 : 1, Q = [3, 4, 5, 6].map(j => mix(a[p + j], s * a[q + j], near)), l = sqrt(Q[0] ** 2 + Q[1] ** 2 + Q[2] ** 2 + Q[3] ** 2) || 1;
        g.vis.x = g.x = v(0); g.vis.y = g.y = v(1); g.vis.z = g.z = v(2); g.vis.q.x = Q[0] / l; g.vis.q.y = Q[1] / l; g.vis.q.z = Q[2] / l; g.vis.q.w = Q[3] / l; g.h = turn(a[p + 7], a[q + 7], near); g.vx = v(8); g.vz = v(9); g.wheel = v(10); const w = k < .5 ? p : q; g.hp = a[w + 11]; g.riot = a[w + 12]; g.stage = a[w + 13]; g.out = a[w + 14]; const f = a[w + 15]; g.boosting = !!(f & 1); g.drifting = !!(f & 2); g.titan = f & 4 ? 1 : 0; g.air = f & 8 ? 1 : 0; g.nitro = !!(f & 16); g.ghost = f & 32 ? 1 : 0; });
      if (shots) { shots.length = 0; for (let i = 0, p = (k < .5 ? A : B) * size + n * WIDE; i < SHOTS; i++, p += 4) if (!Number.isNaN(a[p])) shots.push({ x: a[p], y: a[p + 1], z: a[p + 2], h: a[p + 3] }); }
    },
    /** Take over another tape's pictures. */
    copy(o) { const r = o.raw; a.set(r.a); T.set(r.T); head = r.head; len = r.len; }, get raw() { return { a, T, head, len }; }, clear() { head = len = 0; },
  }; return tape;
}
/** The angles a viewer can choose; the first is the director's own cut. */
export const ANGLES = ['Film', 'Chase', 'Orbit', 'Above'];
/** race, me = your car. low = weak machine: shorter clips. */
export function createReplay(race, me, { low = false } = {}) {
  const n = race.cars.length, live = createTape(n), kept = createTape(n), log = [], T = race.track; let best = null, open = null, play = null;
  const ghosts = race.cars.map(c => ({ id: c.id, cfg: c.cfg, slot: c.slot, st: c.st, top: c.top, live: c, susp: [0, 0, 0, 0], loc: c.loc, slip: 0, steer: 0, vy: 0, emp: 0, rail: 0, well: 0, shield: 0, hook: 0, eng: c.eng, vis: { x: 0, y: 0, z: 0, q: { x: 0, y: 0, z: 0, w: 1 } } })), shots = [];
  const R = {
    ghosts, /** Which of ANGLES is on. */ angle: 0, get playing() { return !!play; }, get clip() { return best; }, log, get bytes() { return live.bytes + kept.bytes; },
    /** Something visible happened; it is shown again at the same moment. */
    note(k, c, d) { log.push({ t: race.t, k, id: c.id, d }); if (log.length > EVENTS) log.shift(); },
    /** A moment worth keeping. The clip is cut once what follows it is on tape too. */
    mark(name, score, a, b) { if (play || best && score < best.score || open && score < open.score) return; open = { name, score, t: race.t, a: a.id, b: (b || a).id }; },
    tick() { if (play || !race.live) return; live.push(race.t, race.cars, race.missiles); if (open && race.t > open.t + (low ? 1 : 1.7)) { kept.copy(live); best = { ...open, from: max(kept.from, open.t - (low ? 2 : 3.2)), to: kept.to, log: log.filter(e => e.t <= kept.to) }; open = null; } },
    start() { if (!best || play) return false; play = { t: best.from, at: 0, hold: 0 }; kept.at(best.from, ghosts, shots); for (const g of ghosts) g.loc = T.locate(g.x, g.z, -1, g.y); return true; },
    stop() { play = null; },
    /** What happened to the cars before the clip begins, so they start as battered as they were. */
    before: t => best.log.filter(e => e.t <= t),
    /** One frame. show(event) plays what happened since the last one. Returns the seconds of race time shown, or -1 at the end. */
    step(dt, show, calm) {
      const near = play.t - best.t, pace = calm ? 1 : near > -.25 && near < .55 ? .28 : near >= .55 ? .7 : 1, was = play.t; play.t += dt * pace; play.at += dt; if (play.t >= best.to) { play.t = best.to; play.hold += dt; if (play.hold > .5) return -1; }
      kept.at(play.t, ghosts, shots); for (const g of ghosts) { g.loc = T.locate(g.x, g.z, g.loc.i, g.y); g.slip = g.drifting ? 6 : 0; g.bang = 0; } for (const e of best.log) if (e.t > was && e.t <= play.t) show(e, ghosts.find(g => g.id === e.id)); return play.t - was;
    },
    /** The race as the scenery sees it, with the doubles and shots of the clip. */ items: Object.create(race, { missiles: { value: shots }, cars: { value: ghosts } }),
    /** From the roadside, behind the attacker, then slowly round the impact. */
    camera(cam, calm) {
      const a = ghosts.find(g => g.id === best.a), b = ghosts.find(g => g.id === best.b), near = play.t - best.t, lead = best.t - best.from, safe = (x, y, z, i, of = a) => { if (T.open) { const p = of.vis; let k = 1; for (; k > .25; k -= .15) if (!T.inside(p.x + (x - p.x) * k, y, p.z + (z - p.z) * k)) break; cam.position.set(p.x + (x - p.x) * k, y, p.z + (z - p.z) * k); return; } const q = T.locate(x, z, i), w = T.wall - 1.2, s = Math.abs(q.lat) > w ? T.at(q.s, cl(q.lat, -w, w)) : { x, z, y: q.y }; cam.position.set(s.x, max(y, s.y + .7), s.z); };
      const f = near < 0 ? a : b; if (R.angle === 1) { safe(f.vis.x - sin(f.h) * 7.5, f.vis.y + 2.4, f.vis.z - cos(f.h) * 7.5, f.loc.i, f); cam.fov = 60; cam.lookAt(f.vis.x + sin(f.h) * 6, f.vis.y + .9, f.vis.z + cos(f.h) * 6); return; }
      if (R.angle === 2) { const w = f.h + 2 + (calm ? 0 : play.at * .5); safe(f.vis.x + sin(w) * 8, f.vis.y + 2.1, f.vis.z + cos(w) * 8, f.loc.i, f); cam.fov = 50; cam.lookAt(f.vis.x, f.vis.y + .7, f.vis.z); return; }
      if (R.angle === 3) { cam.position.set(f.vis.x - sin(f.h) * 9, f.vis.y + 21, f.vis.z - cos(f.h) * 9); cam.fov = 50; cam.lookAt(f.vis.x, f.vis.y, f.vis.z); return; }
      if (near < -lead * .52) { play.post ??= (() => { if (T.open) { for (let i = 0; i < 9; i++) { const w = a.h + 1.1 + i * .7, x = a.x + sin(w) * 13, z = a.z + cos(w) * 13; if (!T.inside(x, a.y + 2, z, 1)) return { x, y: a.y + 2.2, z }; } return { x: a.x, y: a.y + 5, z: a.z + 5 }; } const v = hypot(a.vx, a.vz), q = T.at(a.loc.s + v * lead * .34, (a.loc.lat > 0 ? -1 : 1) * (T.wall - 1.4)); return { x: q.x, y: q.y + 1.3, z: q.z }; })(); cam.position.set(play.post.x, play.post.y, play.post.z); cam.fov = cl(1500 / max(12, hypot(a.x - play.post.x, a.z - play.post.z)), 22, 60); cam.lookAt(a.vis.x, a.vis.y + .7, a.vis.z); }
      else if (near < -.25) { const s = a.loc.i % 2 ? 1 : -1; safe(a.vis.x - sin(a.h) * 5.6 + cos(a.h) * 1.5 * s, a.vis.y + 1.25, a.vis.z - cos(a.h) * 5.6 - sin(a.h) * 1.5 * s, a.loc.i); cam.fov = 62; cam.lookAt(mix(a.vis.x, b.vis.x, .5) + sin(a.h) * 3, a.vis.y + .8, mix(a.vis.z, b.vis.z, .5) + cos(a.h) * 3); }
      else { play.o ??= { a: a.h + 2.3, t: play.at }; const w = play.o.a + (calm ? 0 : (play.at - play.o.t) * .42), r = 6.6; safe(b.vis.x + sin(w) * r, b.vis.y + 1.2, b.vis.z + cos(w) * r, b.loc.i, b); cam.fov = 48; cam.lookAt(b.vis.x, b.vis.y + .8, b.vis.z); }
    },
  }; return R;
}
