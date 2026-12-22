// Decides whether the camera may leave its place behind the car while it transforms, and how far. The player keeps driving, so the road ahead always comes first.
const { abs, max, min, sin, cos, hypot, PI } = Math, turn = (a, b) => ((a - b + PI * 3) % (2 * PI)) - PI;
export const RIOT_CAMS = { cine: 'Cinematic', comp: 'Competitive', still: 'Reduced motion' };
/** 0 = stay, up to 1 = the full swing. T = track, c = car. Everything that would make a moving camera unfair takes some away. */
export function room(c, race, since = 99) {
  const T = race.track, v = hypot(c.vx, c.vz), s = sin(c.h), q = cos(c.h); if (c.out > 0 || c.finish || c.air > .15 || c.off || c.slip > 5 || v < 6 || since < 1.2) return 0; let k = 1; // just hit, flying or sliding: hands full
  if (T.open) for (let d = 4; d < 12 + v * .7; d += 3) { if (T.inside(c.x + s * d, c.y + 1, c.z + q * d, 1)) { k -= .9 * (1 - d / (16 + v * .7)) + .15; break; } }
  else { let b = 0; for (let d = 10; d < 25 + v * 1.7; d += 10) b = max(b, abs(turn(T.at(c.s + d).h, c.loc.h)) / (1 + d / 90)); k -= b * 1.7; if (T.gap) { const g = T.wrap(T.gap.s - c.s); if (g > 0 && g < v * 3) return 0; } if (T.wall - abs(c.loc.lat) < 1.6) k -= .35; }
  for (const o of race.cars) if (o !== c && !(o.out > 0) && !o.gone) { const x = o.x - c.x, z = o.z - c.z, f = x * s + z * q, l = abs(x * q - z * s); if (l < 3.4 && f > 0 && f < 10 + v * .35) k -= .45; else if (hypot(x, z) < 6) k -= .25; }
  return k - max(0, v - 45) * .008 < .3 ? 0 : min(1, k - max(0, v - 45) * .008);
}
const ramp = (t, a, b) => { const x = min(1, max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
export function createDirector() {
  let t = 9, all = 1.5, k = 0, side = 1, last = -99, end = 9; const pose = { yaw: 0, high: 0, back: 0, fov: 0 };
  return {
    get on() { return t < end + .5; }, get strength() { return t < end + .5 ? k : 0; },
    /** Riot Mode starts. mode = the player's choice, hit = when the car last took damage. */
    start(c, race, mode, seconds, hit = -99) { all = seconds; t = 0; end = seconds * .92; k = mode === 'cine' ? room(c, race, race.t - hit) * (race.t - last < 25 ? .6 : 1) : 0; if (k) last = race.t; side = race.track.open ? (c.id % 2 ? 1 : -1) : c.loc.lat > 0 ? 1 : -1; if (mode === 'still') t = 9; pose.comp = mode === 'comp'; },
    /** Something needs the player's eyes: go back at once. */ cut() { if (t < end - .25) end = t; },
    /** Added to the driving camera this frame: turn about the car, metres up and back, degrees of view. */
    frame(dt, c) {
      t += dt; if (t > end + .5) { pose.yaw = pose.high = pose.back = pose.fov = 0; return pose; } if (c.out > 0 || c.air > .3 || c.slip > 6) this.cut(); const e = ramp(t, all * .06, all * .4) * (1 - ramp(t, end - .3, end + .45));
      pose.yaw = side * .95 * k * e; pose.high = -1.05 * k * e; pose.back = -.55 * k * e; pose.fov = (k ? -7 * k : -2) * e; return pose;
    },
    reset() { t = 9; last = -99; },
  };
}
