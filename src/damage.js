// What damage looks like on one car: panels work loose, hang, fall off and bounce down the road; at the end the wheels go too. Only pictures: nothing here can be driven into.
import { damageStage } from './riotProfiles.js';
const { abs, max, min, hypot, random: rnd, sign } = Math, R = a => (rnd() - .5) * 2 * a;
/** Which panels a hit from direction d (car space) works on, with their share. */
export const zonesOf = d => { const l = hypot(d[0], d[2]) || 1, x = d[0] / l, z = d[2] / l, o = {}; if (z > .35) Object.assign(o, { front: z, hoodL: z * .55, hoodR: z * .5 }); if (z < -.35) Object.assign(o, { rear: -z, deck: -z * .55, wing: -z * .7 }); if (x > .35) o.sideL = x; if (x < -.35) o.sideR = -x; if (d[1] > .7) Object.assign(o, { hoodL: .5, hoodR: .5, deck: .4 }); return o; };
/** Pieces in the air, shared by all cars, so there is a limit however many are wrecked at once. */
export function createScraps(scene, most = 40) {
  const list = []; const s = {
    list, most, /** Road height at x, z; the third argument is the piece, to keep a hint on. */ ground: () => 0, onLand: () => {},
    /** o keeps its shape and place and flies on with the car's speed plus a push. back() runs when it is gone. */
    throw(o, v, life = 2.4, back = () => {}) { if (list.length >= s.most) { const x = list.shift(); x.o.visible = false; x.back(); } scene.attach(o); o.visible = true; list.push({ o, vx: v[0], vy: v[1], vz: v[2], wx: R(9), wy: R(6), wz: R(9), t: life, back, n: 0 }); },
    /** Take a piece out of the air, because its car is whole again. */
    drop(o) { const i = list.findIndex(x => x.o === o); if (i >= 0) list.splice(i, 1); },
    tick(dt) {
      for (let i = list.length; i--;) { const x = list[i], p = x.o.position; x.t -= dt; if (x.t <= 0) { list.splice(i, 1); x.o.visible = false; x.back(); continue; } x.vy -= 17 * dt; p.x += x.vx * dt; p.y += x.vy * dt; p.z += x.vz * dt; x.o.rotation.x += x.wx * dt; x.o.rotation.y += x.wy * dt; x.o.rotation.z += x.wz * dt;
        const g = s.ground(p.x, p.z, x) + .1; if (p.y < g && x.vy < 0) { p.y = g; if (x.vy < -3 && x.n++ < 4) s.onLand(p, min(1, -x.vy / 12)); x.vy *= -.36; x.vx *= .66; x.vz *= .66; x.wx *= .5; x.wy *= .6; x.wz *= .5; } if (x.t < .35) x.o.scale.multiplyScalar(max(.01, 1 - dt * 7)); }
    },
    clear() { for (const x of list.splice(0)) { x.o.visible = false; x.back(); } },
  }; return s;
}
/** shell from shell.js, wheels = [{ piv }], u = paint uniforms. */
export function createDamage(shell, wheels, u, scraps) {
  const wear = {}, P = shell?.panels || {}, off = []; let stage = 0, dead = false;
  const HANG = { hoodL: [p => [p.b.max.x, p.b.min.y, p.b.min.z], [-.32, 0, 0]], hoodR: [p => [p.b.min.x, p.b.min.y, p.b.min.z], [-.26, 0, 0]], deck: [p => [0, p.b.max.y, p.b.max.z], [.2, 0, 0]], front: [p => [p.b.max.x, p.b.max.y, p.b.min.z], [.1, 0, -.09]], rear: [p => [p.b.min.x, p.b.max.y, p.b.max.z], [-.1, 0, .09]], sideL: [p => [p.b.max.x, p.c.y, p.b.max.z], [0, .16, 0]], sideR: [p => [p.b.min.x, p.c.y, p.b.max.z], [0, -.16, 0]], wing: [p => [0, p.b.min.y, p.b.min.z], [-.12, 0, .1]] };
  const fling = (k, car, push = 1) => { const p = shell.loose(k); if (!p) return; const s = Math.sin(car.h), c = Math.cos(car.h), lx = sign(p.c.x) * (abs(p.c.x) > .3 ? 4 : R(2)) * push, lz = (p.c.z > 1 ? 1.5 : p.c.z < -1 ? -4 : 0) * push; p.o.updateMatrixWorld(true); scraps.throw(p.o, [car.vx * .75 + lx * c + lz * s + R(1.5), 2.5 + rnd() * 3 * push, car.vz * .75 - lx * s + lz * c + R(1.5)], 2 + rnd() * .5); };
  const D = {
    get stage() { return stage; }, wear, get off() { return shell?.shed || 0; },
    /** A hit of `a` points from direction d. The state of the car (hp) decides how far panels may come off. */
    hit(d, a, car) {
      if (dead || !shell) return; const s = damageStage(car.hp); for (const [k, w] of Object.entries(zonesOf(d))) if (P[k]) { wear[k] = min(100, (wear[k] || 0) + a * w); if (wear[k] > 26 && s >= 2 || wear[k] > 44 && s >= 1 || s >= 3 && wear[k] > 14) { if (!P[k].flying) fling(k, car); } }
    },
    /** Every frame. busy = panels Riot Mode is holding right now. */
    tick(car, t, busy) {
      stage = dead ? 4 : damageStage(car.hp); if (!shell || dead) return; const v = min(1, hypot(car.vx, car.vz) / 50);
      for (const k in wear) if (P[k] && !P[k].flying && !busy?.has(k)) { const w = wear[k]; if (w > 11 && stage >= 1) { const [piv, r] = HANG[k], q = min(1, w / 30) * (.55 + .45 * v), j = Math.sin(t * 37 + w) * .035 * v; shell.pose(k, piv(P[k]), r[0] * q + j, r[1] * q + j * .4, r[2] * q); } else shell.shut(k); }
    },
    /** The end: everything that can come off does, wheels last. */
    wreck(car) {
      if (dead) return; dead = true; stage = 4; u.uDirt.value = 1; if (!shell) return; for (const k in P) fling(k, car, 1.8);
      for (const w of wheels) if (rnd() < .75) { const o = w.piv, home = o.parent; if (!home) continue; off.push([o, home]); const s = Math.sin(car.h), c = Math.cos(car.h), x = sign(o.position.x) * 5; o.updateMatrixWorld(true); scraps.throw(o, [car.vx * .8 + x * c + R(3), 4 + rnd() * 4, car.vz * .8 - x * s + R(3)], 2.3); }
    },
    repair() { if (dead) u.uDirt.value = .1; dead = false; stage = 0; for (const k in wear) delete wear[k]; for (const p of Object.values(P)) scraps.drop(p.o); shell?.restore(); for (const [o, home] of off.splice(0)) { scraps.drop(o); home.add(o); o.visible = true; o.scale.setScalar(1); o.rotation.set(0, 0, 0); o.position.copy(o.userData.home); } },
  }; return D;
}
