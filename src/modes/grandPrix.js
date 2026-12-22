// Several classic races in a row with points for every place. The host keeps the table and carries it from race to race.
export const POINTS = [12, 9, 7, 5, 3, 1];
/** Add one race to the table. order = car ids, first to last. */
export const score = (table, order) => { const t = { ...table }; order.forEach((id, i) => { const o = t[id] || { pts: 0, places: [] }; t[id] = { pts: o.pts + (POINTS[i] || 0), places: [...o.places, i + 1] }; }); return t; };
/** Best first. Level on points: more wins, then more second places and so on, then the better place in the last race. */
export const standings = t => Object.entries(t).map(([id, o]) => ({ id: +id, ...o })).sort((a, b) => { if (a.pts !== b.pts) return b.pts - a.pts; for (let p = 1; p <= 6; p++) { const d = b.places.filter(x => x === p).length - a.places.filter(x => x === p).length; if (d) return d; } return a.places.at(-1) - b.places.at(-1) || a.id - b.id; });
export default {
  id: 'grandPrix', name: 'Grand Prix', line: 'Three or five races. Points decide.', tip: ['Several races in a row', '12, 9, 7, 5, 3 and 1 points', 'Most points at the end wins the cup'], min: 1, max: 6, on: 'track', plain: true, series: true, length: '3 or 5 races', opts: ['rounds', 'pick'], stats: {},
  init(M) { const s = M.opt.series || {}; Object.assign(M.S, { round: s.round || 1, of: s.of || 3, table: s.table || {}, order: null }); },
  does: { flag(M, d) { if (M.S.order) return; M.S.order = d.order; M.S.table = score(M.S.table, d.order); } },
  /** All people are home, or the slowest had 45 s after the first one: the order stands. */
  step(M) { const S = M.S, L = M.race.cars, people = L.filter(c => !c.bot), home = L.filter(c => c.finish); if (S.order || !home.length) return; const first = Math.min(...home.map(c => c.finish)); if (people.every(c => c.finish) || M.race.t > first + 45) M.act('flag', { order: M.race.rank().map(c => c.id) }); },
  hud(M, c) { const S = M.S, l = standings(S.table), i = l.findIndex(o => o.id === c.id); return { t: null, say: `Race ${S.round} of ${S.of}${i >= 0 ? `. Cup: place ${i + 1}, ${l[i].pts} points` : ''}`, marks: [] }; },
  awards(M) { const S = M.S, l = standings(S.table); return S.order && S.round >= S.of && l[0] ? [{ id: l[0].id, name: 'Grand Prix Winner', text: `${l[0].pts} points` }] : []; },
};
