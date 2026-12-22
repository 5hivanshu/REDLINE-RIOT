// One life each, damage stays, and the safe ground gets smaller.
import { byLasting } from './index.js';
const STAGES = [[20, 20, .72], [55, 18, .5], [88, 16, .32], [116, 14, .17], [142, 12, 0]], LOOT = ['repair', 'nitro', 'armor', 'riot']; // starts at, takes, share of the first size
export default {
  id: 'lastEngine', name: 'Last Engine Standing', line: 'One life. Damage stays. The safe ground shrinks.', tip: ['You have one life', 'Stay inside the ring, outside it your car burns', 'Pick up repairs. Last engine running wins'], min: 2, max: 6, on: 'field', length: '2 to 3 min', opts: ['time', 'pick'], stats: { downs: 0 },
  init(M) { const T = M.race.track, r = Math.hypot(T.HX, T.HZ); Object.assign(M.S, { x: 0, z: 0, r, x0: 0, z0: 0, r0: r, x1: 0, z1: 0, r1: r, t0: 0, t1: 0, stage: 0, loot: 0 }); M.full = r; },
  mods: () => ({ heal: 1, armor: .8 }), back: () => false,
  does: {
    ring(M, d) { const S = M.S; Object.assign(S, { x0: S.x, z0: S.z, r0: S.r, x1: d.x, z1: d.z, r1: d.r, t0: S.t, t1: S.t + d.len, stage: d.stage }); },
    drop(M, d) { if (M.race.drops.some(b => b.n === d.n)) return; const p = M.race.track.drops[d.at]; if (p) M.race.drops.push({ k: d.what, n: d.n, x: p.x, y: p.y, z: p.z, at: d.at, off: 0 }); if (M.race.drops.length > 24) M.race.drops.shift(); },
  },
  tick(M, dt) {
    const S = M.S, k = S.t1 > S.t0 ? Math.min(1, (S.t - S.t0) / (S.t1 - S.t0)) : 1; S.x = S.x0 + (S.x1 - S.x0) * k; S.z = S.z0 + (S.z1 - S.z0) * k; S.r = S.r0 + (S.r1 - S.r0) * k;
    if (S.over) return; for (const c of M.race.cars) if (c.local && !c.out) { c.ringT = Math.hypot(c.x - S.x, c.z - S.z) > S.r ? (c.ringT || 0) + dt : 0; if (c.ringT > 1) { c.ringT -= .5; M.race.hurt(c, 2 + S.stage * .7, [0, 1, 0], undefined); } } // a second to turn round, then it hurts more each stage
  },
  step(M, dt) {
    const S = M.S, l = M.alive; if (l.length < 2) return M.act('end', { win: l.map(c => c.id), why: 'Last engine running' });
    const g = STAGES[S.stage]; if (g && S.t >= g[0] * M.opt.time) { const r = M.full * g[2], a = M.rand() * 6.283, q = M.rand() * Math.max(0, S.r - r) * .45, cl = (v, m) => Math.max(-m, Math.min(m, v)), T = M.race.track; M.act('ring', { x: +cl(S.x + Math.sin(a) * q, T.HX * .55).toFixed(1), z: +cl(S.z + Math.cos(a) * q, T.HZ * .55).toFixed(1), r, len: g[1] * M.opt.time, stage: S.stage + 1 }); }
    const live = M.race.drops.filter(b => !b.off); if (S.t > S.loot && live.length < 4) { S.loot = S.t + 9 / M.race.rules.pick; const D = M.race.track.drops, free = D.map((_, i) => i).filter(i => !live.some(b => b.at === i) && Math.hypot(D[i].x - S.x, D[i].z - S.z) < S.r); if (free.length) M.act('drop', { at: M.pick(free), what: LOOT[Math.floor(M.rand() * (M.race.rules.riot ? 4 : 3))], n: (M.drop = (M.drop || 0) + 1) }); }
  },
  wreck(M, c, by) { if (by) M.add(by.id, 'downs'); M.act('dead', { id: c.id, by: by?.id }); const l = M.alive; if (l.length === 1) M.act('end', { win: [l[0].id], why: 'Last engine running' }); }, // at once, so two in the same moment still leave a winner
  goal(M, c) { const S = M.S, d = Math.hypot(c.x - S.x, c.z - S.z); if (d > S.r - 7) return { to: { x: S.x, y: 0, z: S.z } }; const b = M.closest(c, M.race.drops.filter(b => !b.off && (b.k !== 'repair' || c.hp < 75) && Math.hypot(b.x - S.x, b.z - S.z) < S.r)); if (b && M.dist(c, b) < (c.hp < 45 ? 200 : 45)) return { to: b }; const o = M.closest(c, M.alive.filter(o => !o.out)); return !o ? { roam: true } : c.hp < 28 && o.hp > c.hp ? { flee: [o] } : { chase: o, ram: true }; },
  rank: M => byLasting(M, c => c.hp),
  hud(M, c) { const S = M.S, g = STAGES[S.stage], out = Math.hypot(c.x - S.x, c.z - S.z) > S.r, wait = g ? g[0] * M.opt.time - S.t : 0, going = S.t < S.t1; return { t: going ? S.t1 - S.t : g ? Math.max(0, wait) : null, hot: out, say: out ? 'Get back into the ring!' : going ? 'The ring is closing' : g ? 'Ring closes soon' : 'No safe ground left', left: M.alive.length, ring: S, marks: M.race.drops.filter(b => !b.off).map(b => ({ x: b.x, y: b.y, z: b.z, icon: b.k, c: '#7fe08a', small: true })) }; },
  awards: M => [M.most('downs', 'Most Dangerous', ' destroyed')],
};
