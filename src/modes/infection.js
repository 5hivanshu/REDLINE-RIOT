// One car starts infected. Every touch makes one more.
const HIT = 2.5, WAIT = 6, HEAD = 8;
const sick = (M, c) => c.id in M.S.inf;
export default {
  id: 'infection', name: 'Infection', line: 'One is infected. Then two. Do not be touched.', tip: ['One car starts infected', 'Its touch infects you too', 'Stay clean until time runs out'], min: 3, max: 6, on: 'field', time: 75, length: 'Up to 75 s', opts: ['time', 'pick'], stats: { hits: 0, clean: 0 },
  init(M) { Object.assign(M.S, { inf: {}, first: -1, last: 0 }); },
  team: (M, c) => sick(M, c) ? 'inf' : 'ok', mods: (M, c) => sick(M, c) ? { top: .94, acc: .95, armor: .6 } : { armor: .7 },
  does: { inf(M, d) { const S = M.S; if (d.id in S.inf) return; S.inf[d.id] = S.t; if (d.by === undefined) S.first = d.id; else { M.add(d.by, 'hits'); (S.fed ??= {})[d.by] = S.t; } } },
  step(M, dt) {
    const S = M.S, L = M.race.cars, ok = L.filter(c => !sick(M, c)); if (S.first < 0) { if (S.t > HEAD) M.act('inf', { id: L[(M.opt.turn + Math.floor(M.rand() * L.length)) % L.length].id }); return; }
    for (const c of ok) M.add(c.id, 'clean', dt); if (!ok.length) M.act('end', { win: L.map(c => c.id).filter(id => S.n[id].hits || id === S.first), team: 'inf', why: 'Everyone is infected' });
  },
  timeUp(M) { M.act('end', { win: M.race.cars.filter(c => !sick(M, c)).map(c => c.id), team: 'ok', why: 'Survivors made it' }); },
  contact(M, a, b, v) { const x = sick(M, a), y = sick(M, b); if (x === y || v < HIT) return; const i = x ? a : b, o = x ? b : a; if (M.S.t < Math.max(M.S.inf[i.id], M.S.fed?.[i.id] || 0) + WAIT || o.guard > 0) return; M.act('inf', { id: o.id, by: i.id }); }, // just turned, just fed or just back on track: no touch yet
  wreck(M, c, by) { if (by && sick(M, by) && !sick(M, c)) M.act('inf', { id: c.id, by: by.id }); },
  spawn(M, c) { return sick(M, c) ? null : M.race.track.safe(M.race.cars.filter(o => o !== c && sick(M, o))); }, // clean cars come back far from the infected ones
  goal(M, c) { const L = M.race.cars, bad = L.filter(o => sick(M, o) && !o.out), ok = L.filter(o => !sick(M, o) && !o.out); if (!bad.length) return { roam: true }; if (sick(M, c)) { const o = M.closest(c, ok); return o && { chase: o, ram: true }; } return { flee: bad }; },
  rank: M => [...M.race.cars].sort((a, b) => { const S = M.S; if (S.over?.team === 'inf') return S.over.win.includes(b.id) - S.over.win.includes(a.id) || S.n[b.id].hits - S.n[a.id].hits || a.id - b.id; const A = S.inf[a.id] ?? 1e6, B = S.inf[b.id] ?? 1e6; return B - A || a.id - b.id; }),
  hud(M, c) { const S = M.S, ok = M.race.cars.filter(o => !sick(M, o)), me = sick(M, c); return { t: Math.max(0, M.limit - S.t), hot: ok.length === 1 && S.first >= 0, say: S.first < 0 ? 'Somebody is about to turn' : me ? 'Infect the rest' : ok.length === 1 ? 'You are the last one clean!' : 'Stay clean', me, left: ok.length, unit: 'clean', marks: M.race.cars.filter(o => o !== c && (me ? !sick(M, o) : sick(M, o))).map(o => ({ id: o.id, icon: me ? 'target' : 'bio', c: me ? '#f3f1ea' : '#9be03a' })) }; },
  awards: M => [M.most('hits', 'Patient Zero', ' infected'), M.most('clean', 'Last Survivor', ' s clean')],
};
