// One armoured boss against everybody else. Its big attacks are announced, so they can be dodged.
import { byLasting } from './index.js';
const EVERY = [10, 8.5, 7, 5.5], LIVES = 3;
const phase = hp => hp <= 25 ? 3 : hp <= 50 ? 2 : hp <= 75 ? 1 : 0;
export default {
  id: 'juggernaut', name: 'Juggernaut', line: 'One monster, five hunters. Bring it down together.', tip: ['One car is the Juggernaut', 'Hunters have three lives. Leave the red circles', 'Bring it down before time runs out'], min: 2, max: 6, on: 'field', time: 180, length: 'Up to 3 min', opts: ['time', 'pick'], stats: { boss: 0, downs: 0 },
  init(M) { const L = M.race.cars, b = L[M.opt.turn % L.length]; Object.assign(M.S, { boss: b.id, lives: Object.fromEntries(L.filter(c => c !== b).map(c => [c.id, LIVES])), ph: 0, next: 9, zones: [] }); },
  team: (M, c) => c.id === M.S.boss ? 'boss' : 'hunt',
  mods(M, c) { const n = M.race.cars.length - 1; return c.id === M.S.boss ? { armor: 1 / (1 + .42 * n), mass: 1.9, acc: 1.12, top: 1.02 + M.S.ph * .015, dmg: 1.35, heal: 0, size: 1.28 } : { armor: .85 }; }, // tougher with every extra hunter
  does: {
    phase(M, d) { M.S.ph = d.ph; },
    aim(M, d) { M.S.zones = d.z.map(z => ({ ...z, at: M.S.t + d.warn })); },
    slam(M) { const b = M.get(M.S.boss); for (const z of M.S.zones) for (const c of M.race.cars) if (c.local && c !== b && !c.out && Math.abs(c.y - z.y) < 4) { const X = c.x - z.x, Z = c.z - z.z, d = Math.hypot(X, Z) || 1; if (d < z.r) M.race.strike(c, X / d * 9, 4, Z / d * 9, 16, b.id, 'quake'); } M.S.zones = []; },
  },
  step(M) {
    const S = M.S, b = M.get(S.boss), hunt = M.alive.filter(c => c !== b); if (!hunt.length) return M.act('end', { win: [b.id], team: 'boss', why: 'The Juggernaut wins' });
    for (const c of M.race.cars) M.add(c.id, 'boss', 0); const p = phase(b.hp); if (p > S.ph) M.act('phase', { id: b.id, ph: p }); if (S.zones.length && S.t >= S.zones[0].at) M.act('slam', { id: b.id }); if (S.t < S.next || b.out) return; S.next = S.t + EVERY[S.ph];
    const z = [{ x: b.x + b.vx * .9, y: b.y, z: b.z + b.vz * .9, r: 13 + S.ph }]; if (S.ph >= 1) for (const c of hunt.filter(c => !c.out).slice(0, S.ph)) z.push({ x: c.x + c.vx * .5, y: c.y, z: c.z + c.vz * .5, r: 6 }); // one ring around the boss, from phase two also where hunters are heading
    M.act('aim', { id: b.id, warn: 1.3, z: z.map(q => ({ x: +q.x.toFixed(1), y: +q.y.toFixed(1), z: +q.z.toFixed(1), r: q.r })) });
  },
  wreck(M, c, by) { const S = M.S; if (c.id === S.boss) return M.act('end', { win: M.race.cars.filter(o => o.id !== S.boss).map(o => o.id), team: 'hunt', why: by ? `${by.cfg.name} brought it down` : 'The Juggernaut is down' }); if (by) M.add(by.id, 'downs'); if (--S.lives[c.id] <= 0) M.act('dead', { id: c.id }); },
  timeUp(M) { M.act('end', { win: [M.S.boss], team: 'boss', why: 'The Juggernaut survived' }); },
  goal(M, c) { const S = M.S, b = M.get(S.boss); for (const z of S.zones) if (c !== b && Math.hypot(c.x - z.x, c.z - z.z) < z.r + 3) return { flee: [z] }; if (c === b) { const o = M.closest(c, M.alive.filter(o => o !== b && !o.out)); return o ? { chase: o, ram: true } : { roam: true }; } return c.hp < 25 || M.S.ph > 1 && c.slamCd > 2.5 && M.dist(c, b) < 14 ? { flee: [b] } : { chase: b, ram: true }; },
  rank(M) { const l = byLasting(M, c => c.stat?.dealt || 0), b = M.get(M.S.boss), won = M.S.over?.team === 'boss' || !M.S.over; return won ? [b, ...l.filter(c => c !== b)] : [...l.filter(c => c !== b), b]; },
  hud(M, c) { const S = M.S, b = M.get(S.boss), me = b === c; return { t: Math.max(0, M.limit - S.t), hot: S.zones.length > 0, say: S.zones.length && !me ? 'Leave the red circles!' : me ? 'You are the Juggernaut. Wreck them all' : c.gone ? 'You are out' : `Bring it down. ${S.lives[c.id]} ${S.lives[c.id] === 1 ? 'life' : 'lives'} left`, me, left: M.alive.length - 1, unit: 'hunters', bar: { k: b.out && !S.over ? 0 : b.hp / 100, text: `Juggernaut, phase ${S.ph + 1}`, c: '#ff3b2f' }, zones: S.zones, marks: me ? [] : [{ id: b.id, icon: 'skull', c: '#ff3b2f' }] }; },
  awards: M => [{ ...best(M), name: 'Giant Slayer' }, M.most('downs', 'Most Dangerous', ' destroyed')],
};
const best = M => { const c = M.race.cars.filter(c => c.id !== M.S.boss).sort((a, b) => b.stat.dealt - a.stat.dealt)[0]; return c?.stat.dealt > 0 ? { id: c.id, text: `${Math.round(c.stat.dealt)} damage dealt` } : {}; };
