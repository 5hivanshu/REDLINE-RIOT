// What can happen to a track during a race, and the second way round it. The plan depends only on the map and a number everybody in the match shares, so nothing is sent while driving.
const { abs, sin, min, max, sign, floor } = Math, H12 = 12;
/** solid = what lies on the road afterwards, skin = what covers it; say = first line of the warning. Every one of them takes one half of the road and leaves the other half free. */
export const EVENTS = {
  slide: { n: 'Rockslide', say: 'Rocks are coming down', solid: 'rock', hold: 38 }, avalanche: { n: 'Avalanche', say: 'Snow is breaking loose', skin: 'snow', solid: 'ice', hold: 40 }, container: { n: 'Container Shift', say: 'The crane has lost its load', solid: 'box', hold: 42 },
  storm: { n: 'Coastal Storm', say: 'Big waves over the wall', skin: 'water', hold: 34, shuts: true }, bridge: { n: 'Bridge Event', say: 'Steel is falling from the bridge', solid: 'beam', hold: 40 },
  tram: { n: 'Tram off the Rails', say: 'A goods tram has jumped its rails', solid: 'tram', hold: 40 }, mud: { n: 'Mudslide', say: 'The slope is moving', skin: 'mud', solid: 'rock', hold: 40 }, tower: { n: 'Tower Down', say: 'A wind turbine is falling', solid: 'blade', hold: 42 },
};
export const WARN = 5.5, FALL = 1.3, CLEAR = 2.5;
const rnd = (n, k) => { const s = sin(n * 91.17 + k * 47.31) * 43758.5453; return s - floor(s); };
/** The list for one race: [{ i, k, at, end, s, side, len, solids, skin }]. Never in the first half minute, never two at once. */
export function planEvents(T, n = 0) {
  const d = T.def.event; if (!d) return []; const e = EVENTS[d.k], out = []; let at = 30 + 14 * rnd(n, 1);
  for (let i = 0; i < 4; i++) {
    const [u, side] = d.sites[(i + (i ? n : 0)) % d.sites.length], s = u * T.L, solids = []; // the first one is always beside the second road
    const put = (ds, q, o) => { const S = s + ds, p = T.at(S, side * q); solids.push({ s: S, lat: side * q, x: p.x, y: p.y, z: p.z, h: p.h, ...o }); };
    if (e.solid === 'rock') for (let j = 0; j < 5; j++) { const r = 1 + .7 * rnd(n + i, j + 5); put(j * 6, T.half * (.42 + .5 * rnd(n + i, j + 20)), { r, hx: r * .8, hy: r * .75, hz: r * .8 }); }
    else if (e.solid === 'ice') for (let j = 0; j < 3; j++) put(6 + j * 11, T.half * (.62 + .3 * rnd(n + i, j)), { r: 1.1, hx: .95, hy: .8, hz: .95 });
    else if (e.solid === 'box') for (let j = 0; j < 2; j++) put(j * 17, T.half * .6, { r: 6, hx: 1.22, hy: 1.3, hz: 6, turn: (j ? 1 : -1) * .1 });
    else if (e.solid === 'tram') for (let j = 0; j < 2; j++) put(j * 11.4, T.half * .62, { r: 5.6, hx: 1.25, hy: 1.6, hz: 5.4, turn: (j ? 1 : -1) * .06 });
    else if (e.solid === 'beam') for (let j = 0; j < 3; j++) put(j * 13, T.half * (.5 + .16 * j), { r: 4.5, hx: .45, hy: .5, hz: 4.5, turn: .16 * (j - 1) });
    else if (e.solid === 'blade') put(12, T.half * .62, { r: 15, hx: 1.1, hy: .8, hz: 15, turn: .05 }), put(-10, T.half * .66, { r: 2, hx: 1.6, hy: 1.3, hz: 2.2 });
    out.push({ i, k: d.k, at, end: at + e.hold, s, side, len: 34, solids, skin: e.skin ? { k: e.skin, s: s - 4, len: 42, lat: side * T.half * .52, w: T.half * .47 } : null }); at += e.hold + 32 + 16 * rnd(n, i + 9);
  }
  return out;
}
/** Runs the plan inside a race. block(x, y, z, hx, hy, hz, yaw) makes a fixed collider and returns it. on = events wanted; without them the second road is simply open. */
export function createStage(race, block, n, on) {
  const T = race.track, R = T.route, list = on && !T.open ? planEvents(T, n) : [], shuts = !!EVENTS[T.def.event?.k]?.shuts, st = { list, live: [], open: true, said: {}, n: 0 }, gate = []; let first = true;
  if (R) { for (let i = R.a + 3; i < R.b; i += 3) { const p = T.at(i * T.DS, R.side * (T.wall + .7)); block(p.x, p.y + .4, p.z, .35, .7, T.DS * 1.6, p.h); } for (let i = R.from; i < R.a + 3; i += 3) { const p = T.at((i + 1.5) * T.DS, R.side * (T.wall + .3)), c = block(p.x, p.y + 1, p.z, .2, 1.4, T.DS * 1.62, p.h); c.setEnabled(false); gate.push(c); } }
  const near = (x, z, r, all) => race.cars.some(c => (all || c.local) && !c.out && Math.hypot(c.x - x, c.z - z) < r);
  st.phase = e => race.t < e.at - WARN ? '' : race.t < e.at ? 'warn' : race.t < e.end ? 'on' : race.t < e.end + CLEAR ? 'going' : '';
  st.tick = () => {
    if (!first && ++st.n % H12) return; first = false; st.live = list.filter(e => st.phase(e));
    for (const e of st.live) { const p = st.phase(e), was = st.said[e.i]; if (was !== p) { st.said[e.i] = p; race.emit('event', null, { e, p, late: !was && p === 'on' && race.t > e.at + 2 }); if (p === 'on' && !e.late) for (const c of race.cars) if (c.local && !c.out && race.t < e.at + 1) for (const o of e.solids) { const d = Math.hypot(c.x - o.x, c.z - o.z); if (d < min(o.r, 3) + 2) { const v = c.body.linvel(), k = 5 * -e.side; c.body.setLinvel({ x: v.x - c.loc.tz * k, y: v.y + 1.5, z: v.z + c.loc.tx * k }, true); race.hurt(c, 8, [0, .4, 0]); break; } } }
      if (p === 'on') for (const o of e.solids) { if (!o.body && !near(o.x, o.z, min(o.r, 6) + 2.6)) o.body = block(o.x, o.y + o.hy * .9, o.z, o.hx, o.hy, o.hz, o.h + (o.turn || 0)); } else if (p === 'going') drop(e); }
    for (const e of list) if (!st.phase(e)) drop(e);
    if (!R) return; const now = !list.length ? true : shuts ? !st.live.some(e => st.phase(e) !== 'going') : list.some(e => race.t >= e.at); // a storm shuts the low road; everywhere else the first event opens it, and it stays
    if (now !== st.open) { const p = T.at((R.from + R.a) / 2 * T.DS, R.side * T.wall); if (!now && near(p.x, p.z, (R.a - R.from) * T.DS * .5 + 8, true)) return; /* never shut in somebody's face */ st.open = now; for (const c of gate) c.setEnabled(!now); race.emit('route', null, now); }
  };
  const drop = e => { for (const o of e.solids) if (o.body) { race.world.removeCollider(o.body, false); o.body = null; } };
  /** Extra slippery ground lying on the road now. */
  st.zone = (s, lat) => { for (const e of st.live) { const z = e.skin; if (!z || race.t < e.at || race.t > e.end) continue; const d = T.wrap(s - z.s); if (d > 0 && d < z.len && abs(lat - z.lat) < z.w) return z; } };
  /** Where the outer wall is for a car here: a shut second road ends at the ordinary barrier. */
  st.wall = (i, lat) => R && !st.open && sign(lat) === R.side && i >= R.from && i < R.a && abs(lat) < T.wall ? T.wall : T.wallAt(i, lat);
  return st;
}
