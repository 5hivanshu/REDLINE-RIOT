// Skill points: link drifts, near misses, big air and speed into one chain. Different moves raise the multiplier; a hard crash loses the chain.
const HOLD = 2.6, TOP = 6;
export function createFlow() {
  const f = {
    total: 0, best: 0, pts: 0, mult: 1, t: 0, name: '', kinds: new Set(), was: new Map(),
    reset() { Object.assign(f, { total: 0, best: 0 }); f.was.clear(); f.drop(); },
    drop() { const had = f.pts; Object.assign(f, { pts: 0, mult: 1, t: 0, name: '' }); f.kinds.clear(); return had; },
    add(name, n) { f.pts += n; f.t = HOLD; f.name = name; f.kinds.add(name); f.mult = Math.min(TOP, f.kinds.size); },
    /** Bank the chain now. Returns the points won. */
    bank() { const won = Math.round(f.pts) * f.mult; f.total += won; f.best = Math.max(f.best, won); f.drop(); return won; },
    /** Watch one frame of driving. Returns the points banked this frame, or 0. */
    tick(dt, me, cars, wrap, live) {
      const v = Math.hypot(me.vx, me.vz); if (!live || me.out) return 0;
      if (me.drifting && v > 14 && !me.air) f.add('Drift', v * 5 * dt); else if (me.draft > .5) f.add('Slipstream', 70 * dt); if (v > 66) f.add('Speed', 90 * dt);
      for (const o of cars) if (o !== me) { const gap = wrap(o.s - me.s), side = Math.abs(o.loc.lat - me.loc.lat), was = f.was.get(o.id); f.was.set(o.id, gap); if (was > 0 && was < 12 && gap <= 0 && gap > -12 && !o.out && v - Math.hypot(o.vx, o.vz) > 3 && !(me.hitCd > 0) && !me.ghost) side < 3.4 ? f.add('Near miss', 220) : f.add('Clean pass', 120); }
      return f.pts && (f.t -= dt) <= 0 ? f.bank() : 0;
    },
  }; return f;
}
