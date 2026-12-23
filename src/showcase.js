// The six second film of a transformation, for the garage: seven shots, the same machine as in a race, only told more slowly. Numbers only, so it can be tested without a picture.
const { max, min, PI } = Math, mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
export const LENGTH = 6, HOLD = 2.4; // seconds of film, then of standing there
/** Seconds of film against shares of the real transformation (stageAt in riotProfiles.js). */
const WARP = [[0, 0], [.45, .03], [1.1, .15], [2.3, .42], [3.3, .6], [4.1, .77], [5, 1], [6, 1.3], [9, 1.6]];
const line = (l, x, i, j) => { let n = 1; while (n < l.length - 1 && l[n][i] < x) n++; const a = l[n - 1], b = l[n]; return mix(a[j], b[j], min(1, max(0, (x - a[i]) / (b[i] - a[i])))); };
export const warp = t => line(WARP, t, 0, 1), when = share => line(WARP, share, 1, 0);
export const SHOTS = [['Silence', 0], ['Awakening', .45], ['Structural reconfiguration', 1.1], ['Core', 2.3], ['Mechanical lock', 3.3], ['Power release', 4.1], ['Hero shot', 5]];
/** Where the signature part of each archetype is (turn round the car, height, along the car) and how its film differs. */
const SITE = { overdrive: [2.55, .95, -1.6], juggernaut: [.4, .55, 2.1], phantom: [1.15, .85, -.2], tempest: [2.2, 1.35, -.9], inferno: [2.3, 1.15, -.8], gravity: [2.45, 1.1, -1.5], chaos: [.8, 1.2, 0] };
const site = p => p.arch === 'inferno' && p.sig.at === 'hood' ? [.6, 1.1, 1.3] : p.arch === 'gravity' && p.sig.at === 'front' ? [.55, .95, 1.3] : SITE[p.arch];
/** t = seconds into the film. Returns { n: shot, a: turn, r: distance, h: height, ly, lz: what it looks at, fov, roll, light: 1 = the room as it is, glow }. still = one quiet camera, no cuts. */
export function shotAt(p, t, still = false) {
  const [a, y, z] = site(p), big = p.lid === 'petal' || p.lid === 'none' ? 1.25 : 1, n = SHOTS.findLastIndex(s => t >= s[1]), from = SHOTS[n][1], k = min(1, (t - from) / ((SHOTS[n + 1]?.[1] ?? LENGTH + HOLD) - from)), e = ease(k), L = [.3, mix(.3, .55, e), .75, .7, .8, mix(1.9, 1, e), 1][n];
  if (still) return { n, a: a + .35, r: 7.6 * big, h: 1.4, ly: .7, lz: 0, fov: 34, roll: 0, light: 1, glow: 0 };
  const s = p.arch === 'chaos' ? -1 : 1, S = [
    { a: mix(.35, .16, k) * s, r: mix(4.4, 3.9, k), h: .55, ly: .55, lz: 1.4, fov: 30 }, // a lamp in the dark
    { a: mix(1.35, 1.6, k), r: mix(3.9, 3.5, k), h: .5, ly: .5, lz: mix(.9, -.3, e), fov: 34, roll: .03 }, // along the wheels while pressure builds
    { a: a + mix(.75, .2, e), r: mix(6.9, 5.9, e), h: mix(2.3, 1.35, e), ly: .65, lz: z * .25, fov: 36 }, // everything moves
    { a: a - mix(.1, .45, k), r: mix(3.9, 3.3, e), h: y + mix(.75, .3, k), ly: y, lz: z, fov: 33, roll: -.03 }, // the machine itself
    { a: a + mix(.55, .4, k), r: mix(4.3, 4.6, k), h: .42, ly: y * .85, lz: z * .8, fov: 34 }, // from the floor: bolts go home
    { a: a + mix(.15, .3, e), r: mix(4.8, 8.2, e), h: mix(.7, 1.1, e), ly: .75, lz: z * (1 - e) * .5, fov: mix(46, 34, e) }, // thrown back
    { a: a + mix(.3, -.25, k), r: mix(8.2, 7.4, e), h: mix(1.1, .75, e), ly: .8, lz: 0, fov: 31 },
  ][n]; return { n, roll: 0, ...S, r: S.r * big, h: S.h * (n > 4 ? big : 1), ly: S.ly * big, light: L, glow: n === 3 || n === 4 ? .6 + k : n === 5 ? 2.5 * (1 - e) : 0 };
}
