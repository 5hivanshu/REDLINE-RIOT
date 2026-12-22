// A race without laps: every twenty seconds whoever is last goes out.
import { byLasting } from './index.js';
const GRACE = 25, EVERY = 20;
export default {
  id: 'elimination', name: 'Elimination', line: 'Every 20 seconds the last car is out.', tip: ['No laps to count', 'Every 20 seconds the last car goes out', 'Be the last one left'], min: 2, max: 6, on: 'track', laps: Infinity, length: 'About 2 min', opts: ['time', 'pick'], stats: { edge: 0 },
  init(M) { M.S.cut = GRACE * M.opt.time; },
  does: { dead(M, d) { if (d.cut) M.S.cut = M.S.t + EVERY * M.opt.time; } },
  step(M, dt) {
    const S = M.S, l = M.alive; if (l.length < 2) return M.act('end', { win: l.map(c => c.id), why: 'Last one on the road' }); const o = this.rank(M).slice(0, l.length), last = o.at(-1); if (S.cut - S.t < 5) M.add(last.id, 'edge', dt); if (S.t >= S.cut) M.act('dead', { id: last.id, cut: 1 });
  },
  rank: M => byLasting(M, c => c.prog),
  hud(M, c) { const S = M.S, r = this.rank(M), last = r[M.alive.length - 1], t = Math.max(0, S.cut - S.t), gap = last === c ? r[M.alive.length - 2].prog - c.prog : c.prog - last.prog; return { t, hot: t < 5 && last === c, say: last === c ? `You are last, ${Math.max(1, Math.round(gap))} m behind` : t < 5 ? `${last.cfg.name} is about to go` : `Last: ${last.cfg.name}`, me: last === c, left: M.alive.length, marks: last && last !== c ? [{ id: last.id, icon: 'skull', c: '#ff5a4a', small: true }] : [] }; },
  awards: M => [M.most('edge', 'Best Escape', ' s in the drop zone')],
};
