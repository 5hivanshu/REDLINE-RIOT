// Riot Mode and combat rules, stepped with the physics: energy, activation, what an active car does, who took down whom. No drawing.
import { ARCH, POINTS, RIOT, archOf, profileOf, stageOf } from './riotProfiles.js';
import { hueOf } from './cosmetics.js';
const { hypot, abs, min, max, floor, sin, cos } = Math, speed = c => hypot(c.vx, c.vz), int = v => Number.isInteger(v);
const STAT = { dealt: 0, taken: 0, downs: 0, assists: 0, revenge: 0, shutdowns: 0, doubles: 0, triples: 0, riots: 0, deaths: 0, points: 0, chain: 0, top: 0, best: 0, passes: 0, misses: 0 };
/** Everything Riot Mode keeps about one car. */
export const riotState = c => Object.assign(c, { arch: archOf(c.cfg.body), prof: { ...profileOf(c.cfg.body), hue: hueOf(c.cfg, profileOf(c.cfg.body).hue) }, energy: 0, stage: 0, riot: 0, riotCd: 0, riotN: 0, beat: 0, warned: 0, guard: 0, hitN: 0, fires: 0, numb: 0, stat: { ...STAT }, foes: new Map(), gaps: new Map(), seen: new Map(), nemesis: null, streak: 0, streakT: -99, lapAt: 0, scare: 0, kind: '' });

export function createRiot(race) {
  const emit = (...a) => race.emit(...a), T = race.track, alive = c => race.live && !c.out && !c.finish;
  const level = c => { const s = c.riot > 0 ? 5 : stageOf(c.energy); if (s !== c.stage) { const up = s > c.stage; c.stage = s; if (s < 5) emit('stage', c, { s, up }); } };
  const end = (c, why) => { if (!(c.riot > 0)) return; c.riot = 0; c.energy = 0; c.riotCd = RIOT.rest; race.mass(c); level(c); emit('riotEnd', c, { why }); };
  /** Did this already count a moment ago? One key per deed, and per rival where there is one. */
  const fresh = (c, kind, foe) => { const k = foe ? `${kind}${foe.id}` : kind, t = c.seen.get(k); if (t !== undefined && race.t - t < (RIOT.again[kind] || 0)) return false; c.seen.set(k, race.t); return true; };
  const R = {
    end,
    /** Add energy for a deed. Only the player's own machine does this; friends get the number in the packets. */
    gain(c, n, kind = '', foe = null) {
      if (!race.rules.riot || !c.local || !alive(c) || c.riot > 0 || c.riotCd > 0 || c.energy >= RIOT.max || !(n > 0) || !Number.isFinite(c.x + c.vx) || kind && !fresh(c, kind, foe)) return 0; const was = c.energy; c.energy = min(RIOT.max, was + n); level(c); if (kind) emit('energy', c, { kind, n: c.energy - was }); return c.energy - was;
    },
    /** A skill chain was banked. */
    chain(c, pts) { c.stat.chain = max(c.stat.chain, pts); return pts > 600 ? R.gain(c, min(RIOT.chainMax, pts * RIOT.chain), 'chain') : 0; },
    ready: c => alive(c) && c.energy >= RIOT.max && !(c.riot > 0) && !(c.guard > 0) && Number.isFinite(c.x + c.vx),
    activate(c) { if (!c.local || !R.ready(c)) return false; const e = { k: 'riot', id: c.id, n: c.riotN + 1 }; R.start(c); race.send(e); return true; },
    start(c) { c.riot = RIOT.time; c.riotN++; c.riotAt = race.t; c.energy = RIOT.max; c.beat = c.warned = 0; c.stat.riots++; race.mass(c); level(c); emit('riot', c, c.prof); },
    /** A friend says they went into Riot Mode. Old, repeated or impossibly quick ones are ignored. */
    heard(c, e) { if (c.local || c.out || c.finish || !int(e.n) || e.n <= c.riotN || race.t - (c.riotAt ?? -99) < RIOT.time + RIOT.rest) return; R.start(c); c.riotN = e.n; },
    /** Numbers from a friend's packet. */
    sync(c, energy, left) {
      if (c.riot > 0) { if (left > 0) { if (abs(left - c.riot) > .35) c.riot = min(RIOT.time, left); } else if (race.t - c.riotAt > 1) end(c, 'over'); } else if (left > 1 && !c.out && race.t - (c.riotAt ?? -99) > RIOT.time + RIOT.rest) { R.start(c); c.riot = min(RIOT.time, left); /* its event got lost or came late */ }
      if (!(c.riot > 0)) { c.energy = energy; level(c); }
    },

    /** One physics step. */
    step(dt) {
      for (const c of race.cars) {
        const v = speed(c), s = c.stat; if (c.numb > 0) c.numb -= dt; if (c.guard > 0) c.guard -= dt; if (c.riotCd > 0) c.riotCd = max(0, c.riotCd - dt);
        if (!alive(c)) { if (c.finish) end(c, 'finish'); continue; } s.top = max(s.top, v);
        const lap = floor(c.prog / T.L); if (lap > (c.lapN ?? 0)) { const t = race.t - c.lapAt; s.best = s.best ? min(s.best, t) : t; c.lapN = lap; c.lapAt = race.t; }
        if (c.scare > 0 && (c.scare -= dt) <= 0 && c.hp < 45) emit('escaped', c);
        if (c.riot > 0) { R.act(c, dt); continue; } if (!c.local) continue;
        const on = T.open ? c.vx * sin(c.h) + c.vz * cos(c.h) > 6 ? 1 : 0 : v ? (c.vx * c.loc.tx + c.vz * c.loc.tz) / v : 0; // only driving along the lap earns anything: no circles on the spot
        if (on > .5 && !c.off) { if (c.drifting && v > 14 && c.slip > 2.4) R.gain(c, RIOT.drift * dt); if (v > c.top * (T.def.vmax || 1) * RIOT.fast) R.gain(c, RIOT.speed * dt); }
        for (const o of race.cars) if (o !== c) {
          const gap = T.wrap(o.s - c.s), was = c.gaps.get(o.id); c.gaps.set(o.id, gap); if (!(was > 0 && was < 12 && gap <= 0 && gap > -12) || o.out || o.finish || on < .5 || v < 12 || v - speed(o) < 1.5 || c.hitCd > 0 || c.ghost > 0 || race.t < 4) continue;
          const side = abs(o.loc.lat - c.loc.lat), close = side < 3.2 && v - speed(o) > 4; if (close) { if (R.gain(c, RIOT.miss, 'miss', o)) s.misses++; } else if (o.prog <= c.prog + 1 && speed(o) > 8) { if (R.gain(c, RIOT.pass, 'pass', o)) s.passes++; } // a parked or lapped car is not an overtake
        }
      }
    },
    /** Riot Mode running: count down, announce and do what this archetype does. */
    act(c, dt) {
      const was = RIOT.time - c.riot, B = c.arch.beats; if (c.riot <= dt) return end(c, 'over'); c.riot -= dt; const t = RIOT.time - c.riot; if (t < was - .5) return;
      while (c.warned < B.length && t >= B[c.warned].at - (B[c.warned].warn || 0)) emit('warn', c, B[c.warned++]);
      while (c.beat < B.length && t >= B[c.beat].at) { const b = B[c.beat++]; if (t - b.at < 1) R.beat(c, b); }
      if (c.fires > 0) c.fires -= dt;
    },
    beat(c, b) {
      const near = r => race.cars.filter(o => o !== c && !o.out && !o.finish && !race.mates(c, o) && abs(o.y - c.y) < 6 && hypot(o.x - c.x, o.z - c.z) < r); emit('beat', c, b);
      if (b.do === 'boost') c.boost = max(c.boost, b.t); else if (b.do === 'phase') c.ghost = max(c.ghost, b.t); else if (b.do === 'fire') { c.blaze = max(c.blaze, b.t); c.fires = b.t + 5; }
      else if (b.do === 'puddle') { const p = race.spot(c, -7); race.hazard({ k: 'oil', own: c.id, x: p.x, y: p.y, z: p.z, r: 2.6, life: 9, riot: 1 }); }
      else if (b.do === 'pulse') { for (const o of near(b.r)) if (!(o.numb > 0) && !race.blocked(o)) { o.emp = max(o.emp, b.t); o.numb = 4; race.blame(o, c.id, 'pulse'); emit('zapped', o, c); } } // the same rival is safe from the next pulse
      else for (const o of near(b.r)) { const X = o.x - c.x, Z = o.z - c.z, d = hypot(X, Z) || 1, p = b.p * (1 - .5 * d / b.r); race.strike(o, X / d * p, 1.5, Z / d * p, b.dmg, c.id, b.do); }
    },

    /* ---------- who did what to whom ---------- */
    /** by hurt c: remembered for the takedown and for assists. */
    hit(c, a, by) { const o = race.get(by); c.stat.taken += a; if (!o || o === c) return; o.stat.dealt += a; const f = c.foes.get(by) || { a: 0 }; f.a += a; f.t = race.t; c.foes.set(by, f); if (c.hp < 20 && c.hp > 0) c.scare = 6; },
    /** c is destroyed on this machine: say who gets it. */
    died(c) {
      const by = c.byT > 0 && c.by !== c.id && race.get(c.by) ? c.by : -1, e = { k: 'down', id: c.id, by, n: c.stat.deaths + 1, how: by < 0 ? 'crash' : c.byT < RIOT.blame - .4 && c.kind !== 'fire' ? 'wall' : c.kind || 'ram', as: [...c.foes].filter(([id, f]) => id !== by && race.t - f.t < RIOT.assist && f.a >= 6).map(([id]) => id).slice(0, 5), shut: c.riot > 0 || c.energy >= RIOT.max ? 1 : 0 };
      c.byT = 0; R.down(e); race.send(e);
    },
    /** A destruction, own or a friend's. Counted once per life; every machine works out the same rewards from it. */
    down(e) {
      const c = race.get(e.id); if (!c || !int(e.n) || e.n <= c.stat.deaths || e.n > c.stat.deaths + 50) return; c.stat.deaths = e.n; end(c, 'destroyed'); c.energy = 0; level(c); c.foes.clear(); c.scare = 0; const a = race.get(e.by), as = Array.isArray(e.as) ? [...new Set(e.as)] : [];
      for (const id of as) { const o = race.get(id); if (o && o !== c && o !== a) { o.stat.assists++; o.stat.points += POINTS.assist; emit('assist', o, c, { pts: POINTS.assist }); } }
      race.mode?.wreck(c, a && a !== c ? a : null);
      if (!a || a === c) return emit('lost', c, { how: 'crash' }); const s = a.stat, rev = a.nemesis?.id === c.id && race.t < a.nemesis.t; if (rev) a.nemesis = null; c.nemesis = { id: a.id, t: race.t + RIOT.grudge };
      a.streak = race.t - a.streakT < RIOT.streak ? a.streak + 1 : 1; a.streakT = race.t; const last = !a.finish && race.laps * T.L - a.prog < 260, pts = POINTS.down + (rev ? POINTS.revenge : 0) + (a.streak === 2 ? POINTS.double : a.streak > 2 ? POINTS.triple : 0) + (e.shut ? POINTS.shutdown : 0);
      s.downs++; s.points += pts; s.revenge += rev; s.shutdowns += e.shut ? 1 : 0; s.doubles += a.streak === 2; s.triples += a.streak > 2; if (a.local && !a.out) { a.tank = 1; race.heal(a, 30); } // attackers get their nitro and some health back
      R.gain(a, RIOT.down + (rev ? RIOT.revenge : 0), 'down'); emit('down', a, c, { how: String(e.how).slice(0, 8), rev, streak: a.streak, shut: !!e.shut, last, pts });
    },
    /** A friend left: their car keeps energy and state, the bots go on with it. */
    adopt(c) { c.riotCd = max(c.riotCd, c.riot > 0 ? 0 : 1); c.gaps.clear(); },
  };
  for (const c of race.cars) riotState(c); return R;
}
/** One title per race, from what really happened. */
export function titleOf(c, cars) {
  const s = c.stat, best = k => cars.every(o => o === c || o.stat[k] <= s[k]); if (s.downs >= 2 && best('downs')) return 'The Wrecking Ball'; if (c.worst - c.place >= 3 && c.place <= 2) return 'The Comeback'; if (s.riots >= 2 && best('riots') && s.dealt > 40) return 'The Chaos Engineer';
  if (!s.deaths && s.taken < 3) return 'The Untouchable'; if (!s.deaths && s.taken >= 60) return 'The Escape Artist'; if (best('top')) return 'The Speed Demon'; if (!s.deaths && s.dealt < 8) return 'The Clean Driver'; return '';
}
export { ARCH, RIOT, POINTS };
