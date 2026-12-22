// A normal race whose rules change every twenty seconds. The host draws; everyone is told three seconds ahead.
import { MODIFIERS, modifier, fits } from './modifiers.js';
const WARN = 3;
export default {
  id: 'chaosRoulette', name: 'Chaos Roulette', line: 'A race whose rules change every 20 seconds.', tip: ['A normal race over three laps', 'Every 20 seconds a new rule for everyone', 'You are warned three seconds ahead'], min: 1, max: 6, on: 'track', plain: true, length: 'About 3 min', opts: ['pick'], stats: {},
  init(M) { Object.assign(M.S, { now: '', soon: '', at: 8, till: 0, seen: [] }); },
  mods(M, c) { const m = modifier(M.S.now)?.m; return typeof m === 'function' ? m(M, c) : m; },
  does: {
    soon(M, d) { M.S.soon = d.mod; M.S.at = M.S.t + WARN; },
    now(M, d) { Object.assign(M.S, { now: d.mod, soon: '', at: M.S.t + d.len, till: M.S.t + d.len }); M.S.seen.push(d.mod); M.fresh = true; },
  },
  step(M) {
    const S = M.S; if (S.t < S.at - (S.soon ? 0 : S.now ? WARN : 0)) return; if (S.soon) return M.act('now', { mod: S.soon, len: 17 + Math.round(M.rand() * 6) });
    const last = modifier(S.now), ok = MODIFIERS.filter(m => fits(m, last) && (!m.riot || M.race.rules.riot)), fresh = ok.filter(m => !S.seen.slice(-(MODIFIERS.length - 4)).includes(m.id)); M.act('soon', { mod: M.pick(fresh.length ? fresh : ok).id });
  },
  tick(M, dt) { const m = modifier(M.S.now); if (!m) return; if (m.bounty) { const l = M.race.cars.filter(c => !c.finish && !c.out).sort((a, b) => b.prog - a.prog)[0]; if (l && l.id !== M.lead) { M.lead = l.id; M.refresh(); } } if (M.fresh) { M.fresh = false; m.start?.(M); } m.tick?.(M, dt); },
  hud(M) { const S = M.S, m = modifier(S.now), n = modifier(S.soon); return { t: S.soon || S.now ? Math.max(0, S.at - S.t) : null, hot: !!n, say: n ? `Next: ${n.name}` : m ? `${m.name}. ${m.line}` : 'First rule is coming', marks: m?.bounty && M.lead !== undefined ? [{ id: M.lead, icon: 'crown', c: '#ffc23a' }] : [] }; },
};
