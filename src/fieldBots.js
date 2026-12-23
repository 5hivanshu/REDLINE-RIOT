// Computer drivers in open arenas: they ask the mode what they want, find a way there and drive it. They see what a player sees and have no extra speed.
import { angDiff } from './track.js';
import { mindFor } from './bots.js';
const { atan2, hypot, abs, min, max, sin, cos, sqrt } = Math, rnd = Math.random, cl = (v, a, b) => v < a ? a : v > b ? b : v, speed = c => hypot(c.vx, c.vz);
/** How they differ by difficulty: seconds between two looks, share of the speed they dare, how well they aim ahead of a moving rival. */
const LEVEL = [{ look: .5, dare: .8, lead: .1 }, { look: .28, dare: 1, lead: .45 }, { look: .18, dare: 1.12, lead: .75 }];

/** Where to go for this wish. */
function aim(r, c, g, a, L) {
  const T = r.track; if (g?.chase) { const o = g.chase, d = hypot(o.x - c.x, o.z - c.z), t = min(1.4, d / max(12, speed(c))) * L.lead; return { x: o.x + o.vx * t, y: o.y, z: o.z + o.vz * t, near: d }; } if (g?.to) return g.to;
  if (a.goal && r.t < a.goalT && hypot(a.goal.x - c.x, a.goal.z - c.z) > 9) return a.goal; const from = g?.flee || []; let b = null, s = -1e9;
  for (let i = 0; i < 26; i++) { const n = T.nodes[Math.floor(rnd() * T.nodes.length)], d = hypot(n.x - c.x, n.z - c.z); if (d < 14 || n.to.length < 5) continue; let q = -abs(d - 38) * .3 + rnd() * 8; for (const o of from) { const od = hypot(n.x - o.x, n.z - o.z), ahead = ((o.x - c.x) * (n.x - c.x) + (o.z - c.z) * (n.z - c.z)) / (hypot(o.x - c.x, o.z - c.z) || 1) / d; q += min(od, 60) * .9 - max(0, ahead) * 34; } if (q > s) { s = q; b = n; } }
  a.goalT = r.t + (from.length ? 1.4 : 4); return a.goal = b || T.nodes[0];
}
export function thinkField(r, c) {
  const T = r.track, a = c.ai, dt = r.H, v = speed(c), L = LEVEL[r.rules.level ?? 1], m = !a.mind || a.adapt && (a.n0 = (a.n0 || 0) + 1) % 30 === 0 ? mindFor(r, c) : a.mind, fs = sin(c.h), fc = cos(c.h), vf = c.vx * fs + c.vz * fc;
  if (c.hitCd > .1) a.stuckT = 0; a.stuckT = r.live && v < 2.2 && !(a.back > 0) ? (a.stuckT || 0) + dt : 0; if (a.stuckT > .55) { a.back = 1.1; a.stuckT = 0; a.backS = rnd() < .5 ? 1 : -1; a.eye = 0; }
  if (a.back > 0) { a.back -= dt; return { steer: a.backS * .8, gas: 0, brake: vf > 1 ? 1 : .9, drift: false, nitro: false, top: 1 }; }
  if ((a.eye = (a.eye || 0) - dt) <= 0) {
    a.eye = L.look * (.8 + rnd() * .4); const g = a.want = r.mode ? r.mode.goal(c) : { roam: true }, p = aim(r, c, g, a, L), y = p.y ?? 0; let q = null;
    if (abs(y - c.y) < 1.2 && T.walk(c.x, c.z, c.y, p.x, p.z, 1.4) !== null) q = p; else { const w = T.path(c, p); if (w) { q = w[min(1, w.length - 1)]; for (let i = min(w.length - 1, 9); i > 0; i--) if (T.walk(c.x, c.z, c.y, w[i].x, w[i].z, 1.4, true) !== null) { q = w[i]; break; } a.next = w[w.indexOf(q) + 1] || null; } } a.q = q || p; if (q === p) a.next = null;
    const foe = r.prey(c, 9); if (r.live && foe && g?.ram && !c.slamCd && c.tank > .25 && rnd() < .1 + m.slam * 5) r.slam(c);
    if (r.live && (a.use -= L.look) < 0) { a.use = (1.2 + rnd() * 3) * m.use; const close = r.prey(c, 24); if (r.riot.ready(c) && close) r.riot.activate(c); else if (c.item && (c.item !== 'repair' || c.hp < 65) && (close || c.item === 'surge' || c.item === 'repair')) r.use(c); else if (!c.cool && close) r.ability(c); }
  }
  const q = a.q; if (!q) return { steer: 0, gas: 0, brake: 0, drift: false, nitro: false, top: 1 }; const X = q.x - c.x, Z = q.z - c.z, d = hypot(X, Z), hunt = a.want?.chase; let err = angDiff(atan2(X, Z), c.h);
  // swing round cars that are only in the way
  for (const o of r.cars) if (o !== c && o !== hunt && !o.out) { const x = o.x - c.x, z = o.z - c.z, f = x * fs + z * fc, s = x * fc - z * fs; if (f > 1 && f < 6 + v * .45 && abs(s) < 2.7 && abs(o.y - c.y) < 2) err += (s > 0 ? -1 : 1) * .5 * (1 - f / (7 + v * .45)); }
  // speed for the turn: what the tyres hold on the arc to the next point, and what still stops before a wall
  const R = d / max(.05, 2 * abs(sin(cl(err, -1.5, 1.5)))), mu = c.mu * c.mod.grip * r.G * 1.05; let vm = sqrt(mu * max(7, R)); if (abs(err) > 1.4) vm = min(vm, 11); if (a.next) { const t = abs(angDiff(atan2(a.next.x - q.x, a.next.z - q.z), atan2(X, Z))); if (t > .5) vm = min(vm, sqrt((t > 1.1 ? 130 : 260) + 2 * 14 * max(0, d - 3))); }
  let wall = 99; if ((a.look = (a.look || 0) + 1) % 6 === 0) { wall = 40; const D = [5, 9, 14, 20, 28]; let y = c.y; for (const k of D) { const x = c.x + fs * k, z = c.z + fc * k; y = T.surface(x, z, y)[0]; if (T.blocked(x, z, y, .6)) { wall = k; break; } } a.wall = wall; } vm = min(vm, sqrt(60 + 2 * 17 * max(0, (a.wall ?? 40) - 5)));
  vm = max(7, vm * L.dare); if (a.want?.box && hunt && d < 9) vm = min(vm, speed(hunt) + 2); const full = c.top * T.def.vmax;
  return { steer: cl(-err * 2.6, -1, 1), gas: v < vm ? 1 : 0, brake: v > vm + 3 && vf > 4 ? 1 : 0, drift: abs(err) > .9 && v > 14, nitro: c.tank > .25 && abs(err) < .2 && vm > full && v < full * .95 && (a.want?.ram || !!a.want?.flee), top: 1 };
}
