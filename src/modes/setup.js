// What the host (or a lone player) chooses before a match. Everything that arrives from storage or a friend is checked here.
import { HOUR_CHOICES, SKY_CHOICES } from '../weather.js';
import { ARENAS } from '../arenas.js';
import { FIELDS } from '../fields.js';
import { MODES, modeOf } from './index.js';
export const PLACES = [...ARENAS, ...FIELDS], place = id => PLACES.find(a => a.id === id) || ARENAS[0];
export const venues = mode => modeOf(mode).on === 'field' ? FIELDS : ARENAS;
/** The arena itself when the mode can be played there, else the first one that fits. */
export const suits = (mode, id) => (venues(mode).find(a => a.id === id) || venues(mode)[0]).id;
const one = (v, l, d) => l.includes(v) ? v : d;
export const TEAMS = ['infection', 'juggernaut', 'copsAndRunners'];
export function cleanPlay(p) {
  p = p && typeof p === 'object' ? p : {}; const mode = MODES.some(m => m.id === p.mode) ? p.mode : 'classic', d = modeOf(mode);
  return { mode, time: one(p.time, [.7, 1, 1.4], 1), pick: one(p.pick, [.6, 1, 1.8], 1), rounds: one(p.rounds, [3, 5], 3), duo: p.duo === true, size: p.duo === true ? 2 : one(p.size, [3, 4, 5, 6], 6), bots: p.duo === true ? 0 : Math.max(0, Math.min(5, Number.isInteger(p.bots) ? p.bots : 5)), level: one(p.level, [0, 1, 2], 1), riot: p.riot !== false, ff: p.ff === true, events: p.events !== false, random: p.random === true, sky: one(p.sky, SKY_CHOICES, 'map'), hour: one(p.hour, HOUR_CHOICES, 'map') };
}
/** Cars on the grid: people first, then bots as asked for, never more than the room was made for. */
export const carsFor = (p, people) => Math.max(people, Math.min(p.size, people + p.bots));
export const problem = (p, people) => { const d = modeOf(p.mode), n = carsFor(p, people); if (p.duo) return d.min > 2 ? `${d.name} needs ${d.min} cars. Pick another mode for 1v1.` : people < 2 ? 'Waiting for your friend. Send them the code.' : ''; return p.size < d.min ? `${d.name} needs ${d.min} cars. Make the room bigger or pick another mode.` : n < d.min ? `${d.name} needs ${d.min} cars. Add ${d.min - n} more ${d.min - n === 1 ? 'bot' : 'bots'}.` : ''; };
/** What goes into the race besides the cars. m = { play, match, turn, series } */
export const raceOptions = (m, host) => { const p = cleanPlay(m.play), d = modeOf(p.mode); return { laps: m.laps || d.laps || 3, sky: { sky: p.sky, hour: p.hour }, turn: (m.turn | 0) + (m.match | 0) * 5, rules: { riot: p.riot, ff: p.ff, pick: p.pick, level: p.level, events: p.events && !m.lab }, mode: d.id === 'classic' ? null : { id: d.id, host, match: m.match | 0, opt: { time: d.opts.includes('time') ? p.time : 1, turn: m.turn | 0, series: m.series } } }; };
