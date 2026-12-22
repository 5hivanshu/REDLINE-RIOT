// What the game says and plays when a mode decides something. h = { pop, big, sfx, say, kick, flash, me, name(id), near(id) }
import { modifier } from './modes/modifiers.js';
const LOOT = { repair: 'Repaired', nitro: 'Nitro refilled', armor: 'Armour plate on', riot: 'Riot energy' };
export function modeCall(M, d, h) {
  const { pop, big, sfx, say, kick, name } = h, me = h.me.id, S = M.S, mine = d.id === me, loud = h.near(d.id ?? me);
  switch (d.k) {
    case 'hand': if (mine) { big('Bomb!', 1100); sfx('alarm'); say('You have the bomb'); kick(.3); } else { pop(`${name(d.id)} has the bomb`, 'bad'); sfx('alarm', .4); } break;
    case 'pass': sfx('pass', mine || d.by === me ? 1 : loud * .7); if (mine) { big('Bomb!', 900); kick(.45); pop(`${name(d.by)} gave you the bomb`, 'bad'); } else if (d.by === me) pop(`Bomb goes to ${name(d.id)}`, 'good'); else pop(`${name(d.by)} to ${name(d.id)}`); break;
    case 'bang': h.blast(d.id); if (!mine) pop(`${name(d.id)} blew up`); break;
    case 'inf': sfx('infect', mine || d.by === me ? 1 : .35 + loud * .5); if (mine) { big('Infected', 1100); say('You are infected'); kick(.35); } else if (d.by === me) pop(`You infected ${name(d.id)}`, 'good'); else pop(d.by === undefined ? `${name(d.id)} is patient zero` : `${name(d.id)} is infected`, 'bad'); { const ok = M.race.cars.filter(c => c.team === 'ok'); if (ok.length === 1 && M.race.cars.length > 2) { sfx('sting'); if (ok[0].id === me) { big('Last one clean', 1400); say('You are the last survivor'); } else pop(`${name(ok[0].id)} is the last one clean`); } } break;
    case 'ring': pop('The ring is closing', 'bad'); sfx('alarm', .8); break;
    case 'phase': big(`Phase ${d.ph + 1}`, 1100); sfx('sting'); kick(.4); break;
    case 'aim': sfx('warn', .5 + loud * .5); break;
    case 'slam': sfx('boom', Math.max(.25, loud)); kick(.7 * loud); h.quake(); break;
    case 'soon': sfx('roll'); break;
    case 'now': { const m = modifier(d.mod); if (m) { big(m.name, 1300); sfx('sting'); } break; }
    case 'flag': sfx('bank'); break;
    case 'exit': pop('The exit is open', M.get(me)?.team === 'run' ? 'good' : 'bad'); sfx('go', .6); break;
    case 'dead': if (M.def.id === 'elimination') { if (mine) big('Eliminated', 1500); else pop(`${name(d.id)} is out`, 'bad'); sfx('drain', mine ? 1 : .5); } else if (M.def.id === 'copsAndRunners') { if (d.out) { mine ? big('Got away', 1500) : pop(`${name(d.id)} got away`); sfx('cheer'); } else { mine ? big('Caught', 1500) : pop(`${name(d.id)} was caught`); sfx('siren'); } } else if (mine) { big('You are out', 1500); } else if (M.def.id !== 'hotPotato') pop(`${name(d.id)} is out`); break;
    case 'end': { const won = d.win.includes(me); big(won ? 'You won' : d.team || d.win.length !== 1 ? 'You lost' : `${name(d.win[0])} wins`, 2600); sfx(won ? 'win' : 'drain', .8); say(won ? 'You win!' : 'Match over'); break; }
  }
}
export const looted = b => LOOT[b.k];
/** Sounds that go with the state, not with an event: the bomb's pulse, the closing gate, sirens. */
export function createBeat() {
  let next = 0, siren = 0;
  return { reset() { next = siren = 0; }, tick(M, me, t, sfx, near) {
    const S = M.S; if (S.over) return; if (S.hold >= 0) { const left = S.boom - S.t; if (t > next && left > 0) { next = t + (left < 3 ? .16 : left < 7 ? .34 : .75); sfx('tick', S.hold === me.id ? 1 : left < 3 ? .5 : .25 * near(S.hold)); } }
    else if (S.cut) { const left = S.cut - S.t; if (left < 5 && left > 0 && t > next) { next = t + (left < 2 ? .25 : .5); sfx('tick', .7); } }
    else if (S.cops && t > siren) { siren = t + 1.25; const v = Math.max(0, ...M.race.cars.filter(c => c.team === 'cop' && !c.gone && c !== me).map(c => near(c.id))); if (v > .1) sfx('siren', v * .8); }
    else if (S.boss !== undefined && t > siren) { siren = t + (S.ph > 1 ? .62 : .95); const v = S.boss === me.id ? .5 : near(S.boss); if (v > .15) sfx('stomp', v); }
  } };
}
