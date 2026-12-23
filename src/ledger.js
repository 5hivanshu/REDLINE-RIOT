// Keeps the books on one player during one match and hands over a plain report at the end. It only watches: the race does not know it is there.
import { profileOf } from './riotProfiles.js';
let runs = 0; const boot = Math.random().toString(36).slice(2, 8);
export function createLedger(race, me, { mode, at, event = '' }) {
  const n = { secs: 0, dist: 0, drift: 0, hard: 0, hits: 0, hpMin: 100, worst: 1, riotSecs: 0, riotDowns: 0, air: 0 }, id = `${Date.now().toString(36)}-${boot}-${++runs}`; let riots0 = 0, rankT = 0;
  const L = {
    id, n, event,
    /** After every step of the race. Standing eliminated or watching counts for nothing. */
    tick(dt) { const c = me; if (!race.live || c.finish || c.gone || race.mode?.S.over) return; n.secs += dt; if (c.out > 0) return; const v = Math.hypot(c.vx, c.vz); n.dist += v * dt; if (c.drifting && v > 9) n.drift += dt; if (c.riot > 0) n.riotSecs += dt; if (c.air > .3) n.air += dt; n.hpMin = Math.min(n.hpMin, c.hp); if ((rankT -= dt) < 0) { rankT = .5; if (race.t > 4) n.worst = Math.max(n.worst, race.rank().indexOf(c) + 1); } },
    note(k, c, d, info) { if (k === 'crash' && c === me) { n.hits++; if (d.a > 14) n.hard++; } if (k === 'down' && c === me && me.riot > 0) n.riotDowns++; },
    report(extra = {}) {
      const M = race.mode, S = M?.S, rank = race.rank(), place = rank.indexOf(me) + 1, s = me.stat, own = S?.n?.[me.id] || {}, over = S?.over, plain = !M || M.def.plain, won = over ? over.win.includes(me.id) : !!me.finish && place === 1, id = M?.def.id || mode || 'classic', cop = !!S?.cops?.includes(me.id), inf = S?.inf && me.id in S.inf;
      return { id: L.id, event, mode: id, at, sky: race.sky?.key || '', car: me.cfg.body, arch: profileOf(me.cfg.body).arch, field: !!race.track.open, place, of: race.cars.length, won, finished: !!me.finish || !plain && !!over, ...n, secs: Math.round(n.secs), dist: Math.round(n.dist), drift: Math.round(n.drift), top: Math.round(s.top * 3.6), downs: s.downs, assists: s.assists, revenge: s.revenge, riots: s.riots, passes: s.passes, dealt: Math.round(s.dealt), taken: Math.round(s.taken), deaths: s.deaths, misses: s.misses, chain: Math.round(s.chain), lap: race.track.open ? 0 : +s.best.toFixed(2), time: +(me.finish || 0).toFixed(2), hp: Math.max(0, Math.round(me.hp)),
        bombs: own.passes || 0, infected: own.hits || 0, survived: id === 'infection' && !!over && !inf, boss: id === 'juggernaut' && S?.boss === me.id, bossId: S?.boss, caught: own.caught || 0, escaped: id === 'copsAndRunners' && !cop && !!over && (S.free.includes(me.id) || !S.dead.includes(me.id)), order: rank.map(c => c.id), alive: S ? race.cars.filter(c => !S.dead.includes(c.id)).map(c => c.id) : race.cars.map(c => c.id), ...extra };
    },
  }; return L;
}
