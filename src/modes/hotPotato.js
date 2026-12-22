// A bomb rides on one car. Hit somebody to hand it over; whoever has it at zero is out.
import { byLasting } from './index.js';
const HIT = 2.5, FUSE = 20, LEAST = 10, REST = 3, KEEP = 1.2, RETURN = 2.5;
const next = M => M.act('hand', { id: M.pick(M.alive.filter(c => !c.out).length ? M.alive.filter(c => !c.out) : M.alive).id, fuse: Math.max(LEAST, FUSE - 2.5 * M.S.dead.length) * M.opt.time });
export default {
  id: 'hotPotato', name: 'Hot Potato', line: 'You have the bomb. Make it somebody else\'s problem.', tip: ['The bomb is on one car', 'Hit a rival to hand it over', 'At zero it goes off. Last car wins'], min: 2, max: 6, on: 'field', length: '1 to 2 min', opts: ['time', 'pick'], stats: { held: 0, passes: 0, late: 0 },
  init(M) { Object.assign(M.S, { hold: -1, boom: 0, lock: 0, from: -1, at: 4 }); },
  mods: (M, c) => ({ armor: .5, ...(M.S.hold === c.id && { top: 1.07, acc: 1.12 }) }),
  does: {
    hand(M, d) { Object.assign(M.S, { hold: d.id, boom: M.S.t + d.fuse, lock: M.S.t + KEEP, from: -1, at: 0 }); },
    pass(M, d) { const S = M.S; M.add(d.by, 'passes'); if (S.boom - S.t < 3) M.add(d.by, 'late'); Object.assign(S, { hold: d.id, from: d.by, lock: S.t + KEEP }); }, // the countdown goes on: a late hand-over is the best one
    bang(M, d) { const h = M.get(d.id); Object.assign(M.S, { hold: -1, from: -1, at: M.S.t + REST }); if (h) for (const o of M.race.cars) if (o !== h && !o.out && M.dist(o, h) < 13) { const X = o.x - h.x, Z = o.z - h.z, q = Math.hypot(X, Z) || 1; M.race.strike(o, X / q * 6, 3, Z / q * 6, 8, h.id, 'bomb'); } M.apply('dead', { id: d.id }); },
  },
  step(M, dt) {
    const S = M.S, l = M.alive; if (l.length < 2) return M.act('end', { win: l.map(c => c.id), why: 'Last car standing' }); if (S.hold < 0) { if (S.t >= S.at) next(M); return; }
    M.add(S.hold, 'held', dt); if (S.t >= S.boom) M.act('bang', { id: S.hold });
  },
  contact(M, a, b, v) { const S = M.S, h = S.hold === a.id ? a : S.hold === b.id ? b : null, o = h === a ? b : a; if (!h || v < HIT || S.t < S.lock || o.id === S.from && S.t < S.lock - KEEP + RETURN) return; M.act('pass', { id: o.id, by: h.id }); },
  goal(M, c) { const S = M.S, h = M.get(S.hold); if (!h) return { roam: true }; if (h === c) { const o = M.closest(c, M.alive.filter(o => !o.out && !(o.id === S.from && S.t < S.lock - KEEP + RETURN))); return o && { chase: o, ram: true }; } return M.dist(c, h) < 60 ? { flee: [h] } : { roam: true }; },
  rank: M => byLasting(M, c => M.S.n[c.id].passes),
  hud(M, c) { const S = M.S, h = M.get(S.hold), t = Math.max(0, S.boom - S.t); return { t: h ? t : null, hot: h && t < 4, say: !h ? (S.t < 4 ? 'Get ready' : 'Next bomb is coming') : h === c ? 'You have the bomb. Hit somebody!' : `${h.cfg.name} has the bomb. Stay away!`, me: h === c, left: M.alive.length, marks: h ? [{ id: h.id, icon: 'bomb', c: '#ff5a2a', text: Math.ceil(t) }] : [] }; },
  awards: M => [M.most('passes', 'Bomb Delivery Expert', ' handed over'), M.most('late', 'Last Second Save', ' in the last 3 s'), M.most('held', 'Hot Hands', ' s with the bomb')],
};
