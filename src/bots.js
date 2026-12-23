// Computer drivers: they plan 12 to 20 times a second with the same car, energy and skills as a human, only what they choose differs.
import { angDiff, N } from './track.js';
const { atan2, sqrt, hypot, abs, min, max, sign, floor } = Math, rnd = Math.random, cl = (v, a, b) => v < a ? a : v > b ? b : v, speed = c => hypot(c.vx, c.vz);
/** grip = share of the tyres trusted in corners, brake = how late (m/s²), line = how much of the road is used, slam = eagerness to ram and from how far, guard = covers its line against a chaser,
    use = patience before using skills, beat = physics steps between two looks at the road, riot = what it waits for: a foe, a straight, a lead to protect. */
export const MINDS = {
  aggressive: { grip: .88, brake: 16.5, line: .9, slam: .05, reach: 5.6, guard: .25, use: .7, beat: 7, riot: 'foe' },
  defensive: { grip: .86, brake: 14, line: .95, slam: .015, reach: 4, guard: 1, use: 1.2, beat: 8, riot: 'guard' },
  technical: { grip: .885, brake: 15.5, line: 1.15, slam: .008, reach: 4, guard: .4, use: 1, beat: 6, riot: 'straight' },
  opportunistic: { grip: .87, brake: 15, line: 1, slam: .04, reach: 4.6, guard: .5, use: .85, beat: 7, riot: 'weak' },
  balanced: { grip: .87, brake: 15, line: 1, slam: .03, reach: 4.5, guard: .5, use: 1, beat: 6, riot: 'any' },
};
/** How this driver thinks right now. The champion of the career changes with the race: attacks from behind, covers in front, looks after a damaged car. */
export const mindFor = (r, c) => { const a = c.ai; if (a.adapt) { const foe = r.prey(c, 22), l = r.rank(); a.mind = MINDS[c.hp < 40 ? 'defensive' : foe && (foe.hp < 55 || foe.prog > c.prog) ? 'aggressive' : l[0] === c ? 'defensive' : foe ? 'opportunistic' : 'technical']; } return a.mind ??= MINDS[mindOf(c)]; };
export const mindOf = c => Object.keys(MINDS)[(c.id * 2 + (c.cfg.body || 0)) % 5];

/** Where on the road to be: racing line, pickups, traffic, trouble. */
function lane(r, c, k, far) {
  const T = r.track, a = c.ai, m = a.mind, v = speed(c), edge = T.half - 1;
  { // the second road: some drivers know it, nobody when it is shut
    a.gap = false; const R = T.route, d = R && T.wrap(R.from * T.DS - c.s), L = R && (R.to - R.from) * T.DS; if (R) { if (d > 60 || d < -L) a.way = undefined; else if (d < 75 && d > 0) a.way ??= r.stage.open && rnd() < [.12, .28, .42][r.rules.level ?? 1]; else if (d < 0 && T.lane(c.loc.i, c.loc.lat) && abs(c.loc.lat) > T.wall) a.way = true; if (a.way && d < 75 && d > -L + 30) { const nose = (R.a - R.from) * T.DS + d, { tx, tz } = c.loc, o = R.side * c.loc.lat, out = R.side * (c.vz * tx - c.vx * tz), on = max(6, c.vx * tx + c.vz * tz); a.gap = nose > 0; if (nose > 0 && nose < 24 && o + out / on * nose < T.wall + 1.5) a.way = false; /* too late for the gap: stay on the road, clear of the island */ else return d > 4 ? R.side * T.half * .8 : R.lat + R.side * cl(3 + d / 12, 0, 2.5); } } }
  let lat = cl(-k * 420 * m.line, -.66, .66) * T.half + a.wob * .6; if (abs(k) < .003 && abs(far) > .006) lat = cl(far * 260 * m.line, -.55, .55) * T.half + a.wob * .4; // a corner is coming: open it up from the outside
  if (!c.item) { const o = r.orbs.find(o => !o.off && T.wrap(o.s - c.s) > 8 && T.wrap(o.s - c.s) < 55 && abs(o.lat - c.loc.lat) < 4); if (o) lat = o.lat; }
  if (c.tank < .4) { const o = r.cans.find(o => !o.off && abs(o.lat) < T.half && T.wrap(o.s - c.s) > 10 && T.wrap(o.s - c.s) < 60); if (o) lat = o.lat; }
  if (!c.ghost) for (const o of r.cars) if (o !== c && !o.out && !o.ghost) {
    const d = o.prog - c.prog, dl = o.loc.lat - c.loc.lat, close = v - speed(o);
    if (d > 0 && d < 12 + max(0, close) * 1.3 && abs(o.loc.lat - lat) < 2.9 && close > -2) { // pass on the side with room, unless somebody is already there
      const free = [-3.5, 3.5].map(q => o.loc.lat + q).filter(q => abs(q) < edge && !r.cars.some(x => x !== c && x !== o && abs(x.prog - o.prog) < 6 && abs(x.loc.lat - q) < 2.2)); if (free.length) lat = free.sort((x, y) => abs(x - lat) - abs(y - lat))[0]; else a.wait = true;
    } else if (d < -3 && d > -16 && close < -1 && abs(k) < .006 && abs(dl) < 4) lat += cl(o.loc.lat - lat, -3, 3) * m.guard * .7; // cover the line against somebody faster
    else if (abs(d) < 5 && abs(dl) < 3 && abs(dl) > .01 && m.slam < .04) lat -= sign(dl) * 1.1; // side by side: leave a little room
    if (o.riot > 0 && o.id !== c.id && abs(d) < 18 && m.guard >= .4) lat -= (sign(dl) || 1) * 2.2; // respect a rival in Riot Mode
  }
  for (const z of T.zones) { const d = T.wrap(z.s - c.s); if (d > -z.len && d < 45 && abs(lat - z.lat) < z.w + .8) lat = z.lat - sign(z.lat) * (z.w + 1.6); }
  for (const h of r.hazards) if (h.own !== c.id && hypot(h.x - c.x, h.z - c.z) < 32) { const q = T.locate(h.x, h.z, c.loc.i), d = T.wrap(q.s - c.s); if (d > 0 && d < 28 && abs(q.lat - lat) < 3) lat += q.lat > 0 ? -4 : 4; }
  for (const e of r.stage.live) { const d = T.wrap(e.s - c.s); if (d > -e.len - 6 && d < 95 && lat * -e.side < T.half * .4) lat = -e.side * T.half * .52; }
  return cl(lat, -edge, edge);
}
/** Riot Mode is ready: is this a good moment for this driver? */
function riotNow(r, c, foe) {
  const a = c.ai, T = r.track, left = r.laps * T.L - c.prog, open = a.k < .004 && a.vmax > 55, near = foe && hypot(foe.x - c.x, foe.z - c.z) < 20; a.held = (a.held || 0) + 1; if (left < 250 || a.held < 2) return false; if (left < 900) return open || near; // never the moment it is ready
  const want = { foe: near, straight: open, guard: near && foe.prog < c.prog || c.hp < 45 && near, weak: near && (foe.hp < 60 || open), any: open || near }[a.mind.riot]; return want || a.held > 6; // nobody sits on it for ever
}
export function think(r, c, target) {
  const T = r.track, a = c.ai, dt = r.H, v = speed(c), n = floor(c.s / T.DS), gap = target - c.prog, band = cl(gap / 260, -.09, .1), m = !a.mind || a.adapt && (a.n || 0) % 30 === 0 ? mindFor(r, c) : a.mind, lv = r.rules.level ?? 1; a.t -= dt; if (a.t < 0) { a.t = 1 + rnd() * 2.5; a.wob = (rnd() - .5) * 5; }
  if (c.hitCd > .15) a.shy = .8; else if (a.shy > 0) a.shy -= dt; // gather the car up after a hit
  if (!((a.n = (a.n || 0) + 1) % m.beat) || !a.out) {
    let k = 0, far = 0; a.vmax = 200; a.wait = false; const mu = c.mu * r.sky.at(r.t).grip * (T.def.id === 'frost' ? .93 : 1) * m.grip * [.9, 1, 1.03][lv]; /* easy and hard only change how much of the car they dare to use */ for (let d = 6, i = 0; d < 150; d += 8, i++) { const j = (n + floor(d / T.DS)) % N, q = a.way && T.lane(j, T.route.lat) ? T.K[j] / (1 + T.K[j] * T.route.lat) * 1.3 : T.K[j]; if (i < 8) k += q / 8; else if (i < 13) far += q / 5; const vc = sqrt(mu * r.G / max(.0012, abs(q) - mu * .0022)); a.vmax = min(a.vmax, sqrt(vc * vc + 2 * m.brake * max(0, d - 8))); } a.k = abs(k);
    if (c.tank > .5 && !c.slamCd && rnd() < m.slam && r.prey(c, m.reach)) r.slam(c);
    a.lat += (lane(r, c, k, far) - a.lat) * .12 * m.beat / 6; const look = T.at(c.s + 8 + v * .38, a.lat), err = angDiff(atan2(look.x - c.x, look.z - c.z), c.h); a.out = { steer: cl(-err * 3, -1, 1), drift: false };
    if (r.live && !c.finish && (a.use -= dt * m.beat) < 0) {
      a.use = (1.5 + rnd() * 4) * m.use; const foe = r.prey(c, 26), near = !!foe && hypot(foe.x - c.x, foe.z - c.z) < 22; if (r.riot?.ready(c) && riotNow(r, c, foe)) { a.held = 0; r.riot.activate(c); }
      if (c.item && (c.item !== 'shock' || near) && (c.item !== 'repair' || c.hp < 70) && (c.item !== 'shield' || near || c.hp < 50)) r.use(c); else if (!c.cool && (!['surge', 'leap', 'titan', 'grapple', 'well', 'blaze'].includes(c.st.ab) || a.k < .003) && (near || rnd() < .4)) r.ability(c);
    }
  }
  const vm = min(a.vmax, a.way && a.gap ? 37 : 200) * (.98 + band * .6) * a.skill * [.95, 1, 1.015][lv] * T.def.pace * (a.shy > 0 ? .94 : 1); return { ...a.out, gas: v < vm && !(a.wait && v > 30 && rnd() < .25) ? 1 : 0, brake: v > vm + 4 ? 1 : 0, nitro: c.tank > .3 && a.k < .004 && gap > -20 && v < vm - 8, top: (a.skill + band) * T.def.pace };
}
