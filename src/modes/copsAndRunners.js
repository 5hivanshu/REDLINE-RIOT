// Interceptors have to box a runner in and slow it down. Runners last out the clock or reach the way out.
const NEAR = 9, SLOW = 9, HOLD = 2.4, OPEN = 40, EXIT = 9;
const cop = (M, c) => M.S.cops.includes(c.id), free = (M, c) => !cop(M, c) && !M.S.dead.includes(c.id);
export default {
  id: 'copsAndRunners', name: 'Cops vs Runners', line: 'Box them in, or get away.', tip: ['Cops stay close and slow a runner down to catch it', 'Runners keep moving. The exit opens after 40 seconds', 'Half of the runners free: runners win'], min: 3, max: 6, on: 'field', time: 120, length: 'Up to 2 min', opts: ['time', 'pick'], stats: { caught: 0, chased: 0 },
  init(M) { const L = M.race.cars, n = L.length, k = Math.max(1, Math.floor(n / 3)); Object.assign(M.S, { cops: Array.from({ length: k }, (_, i) => L[(M.opt.turn + i * Math.ceil(n / k)) % n].id), cap: {}, free: [], exit: -1, move: OPEN * M.opt.time }); },
  team: (M, c) => cop(M, c) ? 'cop' : 'run', mods: (M, c) => cop(M, c) ? { top: 1.05, acc: 1.15, armor: .5, mass: 1.15 } : { armor: .75 },
  does: {
    exit(M, d) { M.S.exit = d.at; M.S.move = M.S.t + 28; },
    dead(M, d) { if (d.out) M.S.free.push(d.id); else if (d.by !== undefined) M.add(d.by, 'caught'); },
  },
  step(M, dt) {
    const S = M.S, L = M.race.cars, run = L.filter(c => free(M, c)), cops = L.filter(c => cop(M, c) && !c.out), E = M.race.track.exits; if (!run.length) return done(M);
    if (S.t >= S.move) M.act('exit', { at: M.pick(E.map((_, i) => i).filter(i => i !== S.exit)) });
    for (const c of run) {
      if (c.out) continue; const near = cops.filter(o => M.dist(o, c) < NEAR && Math.abs(o.y - c.y) < 2.5), v = Math.hypot(c.vx, c.vz); if (cops.some(o => M.dist(o, c) < 30)) M.add(c.id, 'chased', dt); S.cap[c.id] = Math.max(0, Math.min(1, (S.cap[c.id] || 0) + (near.length && v < SLOW && !(c.guard > 0) ? Math.min(2, near.length) / HOLD : -.25) * dt));
      if (S.cap[c.id] >= 1) M.act('dead', { id: c.id, by: M.closest(c, near)?.id }); else if (S.exit >= 0 && M.dist(c, E[S.exit]) < EXIT && Math.abs(c.y - E[S.exit].y) < 3) { c.exitT = (c.exitT || 0) + dt; if (c.exitT > 1.2) M.act('dead', { id: c.id, out: 1 }); } else c.exitT = 0;
    }
  },
  timeUp: M => done(M),
  wreck(M, c, by) { if (!cop(M, c) && by && cop(M, by)) M.act('dead', { id: c.id, by: by.id }); },
  spawn(M, c) { return cop(M, c) ? null : M.race.track.safe(M.race.cars.filter(o => cop(M, o))); },
  goal(M, c) { const S = M.S, L = M.race.cars; if (cop(M, c)) { const l = L.filter(o => free(M, o) && !o.out), pals = L.filter(o => cop(M, o) && o !== c && o.id < c.id), o = M.closest(c, l.filter(o => !pals.some(p => M.closest(p, l) === o))) || M.closest(c, l); return o ? { chase: o, ram: true, box: true } : { roam: true }; } if (S.exit >= 0 && S.t > S.move - 26 + (c.id % 3) * 2) return { to: M.race.track.exits[S.exit] }; return { flee: L.filter(o => cop(M, o) && !o.out) }; },
  rank: M => [...M.race.cars].sort((a, b) => { const S = M.S, w = S.over?.team, q = c => cop(M, c) ? (w === 'cop' ? 100 : 40) + S.n[c.id].caught : S.free.includes(c.id) ? 90 : S.dead.includes(c.id) ? 10 + S.dead.indexOf(c.id) : 80; return q(b) - q(a) || a.id - b.id; }),
  hud(M, c) { const S = M.S, me = cop(M, c), run = M.race.cars.filter(o => free(M, o)), E = M.race.track.exits, x = S.exit >= 0 ? E[S.exit] : null, k = me ? Math.max(0, ...run.map(o => S.cap[o.id] || 0)) : S.cap[c.id] || 0; return { t: Math.max(0, M.limit - S.t), hot: !me && k > .3, say: me ? 'Box a runner in and slow it down' : S.free.includes(c.id) ? 'You got away' : c.gone ? 'You were caught' : k > .1 ? 'They have you. Move!' : x ? 'The exit is open' : `Exit opens in ${Math.ceil(Math.max(0, S.move - S.t))} s`, me, left: run.length, unit: 'on the run', bar: k > .02 && !c.gone ? { k, text: me ? 'Capture' : 'Being caught', c: me ? '#4aa8ff' : '#ff5a4a' } : null, exit: x, marks: [...M.race.cars.filter(o => o !== c && !o.gone && cop(M, o) !== me).map(o => ({ id: o.id, icon: me ? 'target' : 'cop', c: me ? '#ffb43a' : '#4aa8ff' })), ...(x ? [{ x: x.x, y: x.y, z: x.z, icon: 'exit', c: '#7fe08a' }] : [])] }; },
  awards: M => [M.most('caught', 'Top Cop', ' caught'), M.most('chased', 'Best Escape', ' s under pursuit')],
};
/** Runners win when at least half of them got out or were never caught. */
function done(M) { const S = M.S, all = M.race.cars.filter(c => !cop(M, c)), ok = all.filter(c => free(M, c) || S.free.includes(c.id)), w = ok.length * 2 >= all.length; M.act('end', { team: w ? 'run' : 'cop', win: (w ? ok : M.race.cars.filter(c => cop(M, c))).map(c => c.id), why: w ? 'The runners got away' : 'The cops cleaned up' }); }
