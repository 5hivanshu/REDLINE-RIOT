// The part of a transformation that changes the car itself: it squats and widens, bumpers run out on rails, arches sweep over the wheels, an engine core rises through the opened lids. One way per archetype.
import { ACC, BR, DK, HOT, MID, PAINT, SEG, ST, arc, both, bx, cn, cy, fin, mir, rad, sp, to } from './shapes.js';
const { PI, sin, cos, max, abs } = Math;

/** drop = body height, rake = nose down, track = how far each wheel moves out, camber = wheels lean in, wide = tyre width, front / rear = how far the bumpers run out. Metres and radians, when locked. */
export const STANCE = {
  overdrive: { drop: -.055, rake: .022, track: .07, camber: .05, wide: 1.12, front: .1, rear: .16 },
  juggernaut: { drop: .07, rake: 0, track: .15, camber: 0, wide: 1.32, front: .13, rear: .1 },
  phantom: { drop: -.075, rake: .012, track: .05, camber: .1, wide: 1, front: .07, rear: .12 },
  tempest: { drop: .015, rake: .01, track: .08, camber: .03, wide: 1.1, front: .09, rear: .12 },
  inferno: { drop: -.03, rake: .035, track: .11, camber: .05, wide: 1.24, front: .09, rear: .14 },
  gravity: { drop: .09, rake: 0, track: .1, camber: -.06, wide: 1.08, front: .1, rear: .1 },
  chaos: { drop: .05, rake: -.03, track: .1, camber: .08, wide: 1.2, front: .12, rear: .12 },
};
/** Which end of the car moves first: delay of every group, as a share of the opening. */
export const SEQ = {
  nose: { front: 0, side: .07, rear: .15, heart: .2 }, tail: { rear: 0, side: .08, front: .15, heart: .2 }, heart: { heart: 0, front: .08, rear: .1, side: .18 },
  flanks: { side: 0, rear: .1, front: .13, heart: .19 }, snap: { front: .03, rear: .03, side: 0, heart: .08 }, spiral: { front: 0, side: .1, rear: .2, heart: .06 },
};

const LOOK = {
  overdrive: (x0, x1, r, a, b, back) => [arc(PAINT, r, .11, x0, x1, a, b), arc(DK, r - .015, .03, x1 - .05, x1 + .012, a, b), ...(back ? [arc(HOT, r + .055, .02, x1 - .1, x1 - .02, -.9, -.45, 6, .012), fin(ACC, [[.02, 0], [.3, .02], [.36, .17], [.2, .13]], .022, x1 - .05, r * .72, -r * .78)] : [])],
  juggernaut: (x0, x1, r, a, b) => [arc(PAINT, r, .17, x0, x1, a, b, 2, .13), arc(DK, r - .03, .06, x1 - .06, x1 + .03, a, b, 2, .05), ...[.25, .75].map(k => rad(cy(ST, .03, .03, .06, x1 + .005, r + .085, 0, 0, 0, PI / 2), a + (b - a) * k))],
  phantom: (x0, x1, r, a, b, back) => [arc(PAINT, r, .05, x0, x1 - .07, a, b, 12, .03), arc(DK, r + .035, .035, x1 - .055, x1, a, b, 12, .01), ...(back ? [arc(HOT, r + .04, .012, x1 - .068, x1 - .058, a, b, 12, .01)] : [])],
  tempest: (x0, x1, r, a, b) => [arc(PAINT, r, .07, x0, x1, a, b), ...[.2, .5, .8].map(k => arc(BR, r - .012, .11, (x0 + x1) / 2 - .02, x1 + .02, a + (b - a) * k - .06, a + (b - a) * k + .06, 1, .07)), arc(HOT, r + .028, .02, x1 - .012, x1 + .008, a + .1, b - .1, 10, .012)],
  inferno: (x0, x1, r, a, b) => [arc(DK, r, .06, x0, x1, a, b), arc(HOT, r + .055, .012, x0 + .03, x1 - .05, a + .08, b - .08, 8, .008), ...[0, 1, 2, 3, 4].map(i => arc(PAINT, r + .03, .1, x0 + .02, x1 + .015, a + (b - a) * (i + .12) / 5, a + (b - a) * (i + .72) / 5, 1, .06))],
  gravity: (x0, x1, r, a, b) => [arc(PAINT, r, .06, x0, x1 - .03, a, b), arc(ST, r + .075, .02, x1 - .07, x1 + .03, a, b, 12, .016), ...[.15, .85].map(k => rad(bx(DK, .05, .06, .05, x1 - .04, r + .06, 0), a + (b - a) * k)), arc(HOT, r + .05, .012, x1 - .02, x1, a + .15, b - .15, 10, .01)],
  chaos: (x0, x1, r, a, b, back, s) => (s > 0 ? LOOK.juggernaut : LOOK.inferno)(x0, x1, r, a, b, back),
};
/** Arches over the four wheels, each in two halves that lie folded inside the wing and sweep out over the tyre. B = body measures, W = wheels. */
export function flares(B, W, arch, simple) {
  const look = LOOK[arch], S = STANCE[arch], out = [];
  for (const [i, [wx, wy, wz, wr]] of W.entries()) {
    const s = wx > 0 ? 1 : -1, hx = abs(wx), r = wr * 1.13, body = max(B.R.side(wy + wr * 1.2, wz), hx + .08), x0 = body - .13 - hx, x1 = body + S.track + .015 - hx;
    for (const [j, a, b, turn] of simple ? [[0, -1.3, 1.3, 0]] : [[0, .015, 1.3, -.55], [1, -1.3, -.015, .55]]) out.push({ id: `${i}${j}`, side: s, make: () => { const l = look(x0, x1, r, a, b, j === 1 || simple, s); return s > 0 ? l : mir(l); }, p: [wx, wy, wz], p0: [s * (hx - .24), wy, wz], r0: [turn, 0, 0], r: [0, 0, 0], t: [.24 + j * .07, .62 + j * .07], g: wz > 0 ? 'front' : 'rear', wheel: 1 });
  } return out;
}

const gear = (c, r, w, n) => [cy(c, r, r, w, 0, 0, 0, 0, 0, PI / 2), cy(DK, r * .45, r * .45, w * 1.3, 0, 0, 0, 0, 0, PI / 2), ...Array.from({ length: n }, (_, i) => rad(bx(c, w * .9, r * .3, r * .34, 0, r * 1.08, 0), i / n * 2 * PI))];
/** The machine that rises through the opened lid. pump = goes up and down, roll / spin = turns, faster with speed. */
export const CORES = {
  overdrive: () => [{ make: () => [bx(DK, .5, .1, .34, 0, -.1, 0), ...both([to(ST, .125, .05, .17, .02, 0, 0, PI / 2), cy(DK, .05, .07, .16, .17, .1, .12, .9)])] }, { make: () => both([cn(MID, .05, .1, .13, 0, 0, 0, 0, PI / 2), ...Array.from({ length: SEG > 10 ? 9 : 5 }, (_, i, n = SEG > 10 ? 9 : 5) => rad(bx(HOT, .05, .1, .02, .17, .055, 0), i / n * 2 * PI))]), y: .02, tumble: 14 }],
  juggernaut: () => [{ make: () => [bx(DK, .56, .16, .4, 0, -.08, 0), ...both([bx(MID, .1, .1, .44, .3, -.04, 0)]), ...both([cy(BR, .062, .07, .16, .13, .06, .1), cy(BR, .062, .07, .16, .13, .06, -.1)])] }, ...[0, 1].map(i => ({ id: i, make: () => [cy(ST, .036, .036, .26, .13, 0, i ? -.1 : .1), cy(HOT, .042, .042, .025, .13, .14, i ? -.1 : .1), cy(ST, .036, .036, .26, -.13, 0, i ? .1 : -.1), cy(HOT, .042, .042, .025, -.13, .14, i ? .1 : -.1)], y: .1, pump: i ? 1 : -1 }))],
  phantom: () => [{ make: () => [bx(DK, .42, .05, .42, 0, -.12, 0), ...[-.15, -.05, .05, .15].map(x => fin(MID, [[-.18, 0], [.18, 0], [.1, .15], [-.06, .15]], .012, x, -.09, 0))] }, { make: () => [sp(HOT, .06, 1, 1.5, 1), ...[0, 1, 2].map(i => fin(ST, [[.09, -.05], [.2, .0], [.09, .08]], .012, 0, 0, 0)).map(([g, c], i) => [g.rotateY(i * PI * 2 / 3), c])], y: .08, spin: 5 }],
  tempest: () => [{ make: () => [cy(DK, .24, .27, .1, 0, -.09, 0), ...Array.from({ length: 6 }, (_, i) => cy(BR, .036, .036, .16, sin(i * PI / 3) * .2, .02, cos(i * PI / 3) * .2)), ...Array.from({ length: 6 }, (_, i) => sp(ST, .042, 1, .7, 1, sin(i * PI / 3) * .2, .11, cos(i * PI / 3) * .2))] }, { make: () => [to(HOT, .1, .014, 0, .04, 0, PI / 2), to(ST, .1, .026, 0, -.02, 0, PI / 2), bx(MID, .26, .02, .03, 0, .01, 0), bx(MID, .03, .02, .26, 0, .01, 0), cy(ST, .025, .03, .2)], y: .05, spin: 11 }],
  inferno: () => [{ make: () => [bx(DK, .5, .14, .42, 0, -.1, 0), bx(HOT, .4, .03, .34, 0, -.02, 0), ...[-.15, -.05, .05, .15].map(z => bx(ST, .48, .02, .08, 0, .02, z, .7)), ...both([cy(BR, .034, .034, .3, .2, .06, .02, .5), cy(BR, .034, .034, .3, .2, .06, -.14, .5)])] }, { make: () => [bx(MID, .3, .03, .05, 0, 0, .1), bx(MID, .3, .03, .05, 0, 0, -.06), ...both([cy(ST, .014, .014, .16, .12, -.06, .02)])], y: .13, pump: .5 }],
  gravity: () => [{ make: () => [cy(DK, .2, .26, .08, 0, -.11, 0), ...both([bx(MID, .04, .22, .06, .22, 0, 0)])] }, { id: 1, make: () => [to(ST, .2, .016), to(BR, .2, .006, 0, 0, .02)], y: .06, tumble: 2.4 }, { id: 2, make: () => [to(HOT, .14, .012, 0, 0, 0, 0, PI / 2), sp('#050507', .08, 1, 1, 1), to(ST, .1, .008, 0, 0, 0, PI / 2)], y: .06, spin: 3.6 }],
  chaos: () => [{ id: 0, make: () => gear(BR, .16, .06, 10), x: -.1, y: .05, tumble: 3 }, { id: 1, make: () => gear(ACC, .1, .05, 8), x: -.1, y: .08, z: .27, tumble: -4.7 }, { id: 2, make: () => [...[0, 1, 2, 3, 4].map(i => to(ST, .07, .014, .14, -.08 + i * .05, 0, PI / 2 + .12)), sp(HOT, .06, 1, 1, 1, .14, .18, 0)], pump: 1.4, y: .02 }],
};
/** Cars that are one solid piece get what carries their wheels out instead: arms, springs and hubs. */
export const ARMS = B => [1, -1].flatMap(s => [B.za, B.zr].map((z, i) => ({ id: `${s}${i}`, side: s, make: () => { const l = [bx(DK, .42, .045, .09, -.12, .1, .13, 0, 0, -.08), bx(DK, .42, .045, .09, -.12, .1, -.13, 0, 0, -.08), cy(MID, .1, .1, .1, .09, .02, 0, 0, 0, PI / 2), cy(DK, .032, .032, .42, -.13, .24, 0, 0, 0, .8), ...[0, 1, 2, 3].map(k => to(HOT, .055, .011, -.05 - k * .055, .17 + k * .053, 0, PI / 2, 0, .8))]; return s > 0 ? l : mir(l); }, p: [s * .92, .5, z], p0: [s * .45, .5, z], t: [.3 + i * .08, .7 + i * .08], g: i ? 'rear' : 'front', wheel: 1 })));
/** What holds the turbines of a solid car: a boom from its chassis up to each of them. */
export const BOOMS = (B, tails) => tails.map(q => { const y = q.p[1] - .42, z = .55, l = Math.hypot(y, z); return { id: q.id ?? 0, side: q.id, make: () => [bx(DK, .09, .07, l, 0, .42 - q.p[1] + y / 2, z / 2 + .08, Math.atan2(y, z)), cy(ST, .022, .022, l * .8, .06, .42 - q.p[1] + y / 2 - .05, z / 2 + .08, PI / 2 + Math.atan2(y, z)), bx(MID, .16, .12, .16, 0, 0, .12)], p: q.p, p0: [q.p[0], .4, q.p[2] + .9], r0: [-.5, 0, 0], t: [.28, .62], g: 'rear', set: 'tail' }; });
/** Hydraulic ram between body and lid: a sleeve below, a rod that slides in it. */
export const rods = { sleeve: () => [cy(DK, .026, .03, .17, 0, .085, 0), cy(MID, .034, .034, .03, 0, .16, 0)], rod: () => [cy(ST, .014, .014, .3, 0, -.15, 0), sp(MID, .026, 1, 1, 1)],
  /** Three-stage link of a signature part: it carries weight, so it is thicker, and every stage slides in the one before. */
  link: [() => [cy(DK, .036, .042, .24, 0, .1, 0), cy(BR, .044, .044, .025, 0, .21, 0), sp(MID, .055, 1, 1, 1)], () => [cy(MID, .026, .026, .24, 0, 0, 0), cy(ST, .031, .031, .02, 0, .11, 0)], () => [cy(ST, .017, .017, .24, 0, -.1, 0), sp(MID, .036, 1, 1, 1)]] };
