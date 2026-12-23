// The Redline Circuit: five chapters, thirty events, five rivals. Plain data plus the rules that judge an event. Rivals drive the same cars by the same physics as you.
import { CARS } from './roster.js';
import { ARCH, profileOf } from './riotProfiles.js';
import { bonus } from './progress.js';
const car = n => CARS.findIndex(c => c.name === n);
/** mind = how they drive (bots.js), helmet = how their portrait is drawn (portraits.js). */
export const RIVALS = {
  metronome: { n: 'Mira Sandoval', call: 'Metronome', type: 'Precision', car: car('Nocturne 24'), mind: 'technical', cfg: { paint: '#e9ecef', accent: '#1767c2', rim: '#c9a25a', glow: '#5a9bff', decal: 0, spoil: 2 }, helmet: { a: '#e9ecef', b: '#1767c2', visor: '#0d1b2c', cut: 'stripe' }, wants: 'She times everything, breakfast included. She wants one perfect lap, and you are in the way of it.', tactic: 'Clean lines, late braking, no contact. Use traffic and corners to break her rhythm.',
    intro: ['I have your braking points written down.', 'All eleven of them. Two are good.'], win: 'On the dot. As planned.', lose: 'Four hundredths. I will find them.' },
  anvil: { n: 'Bruno Kask', call: 'The Anvil', type: 'Heavy combat', car: car('Midas Black'), mind: 'aggressive', cfg: { paint: '#2b2d31', accent: '#e8792a', rim: '#7a4a24', glow: '#ff7a2a', finish: 1, extra: 8 }, helmet: { a: '#3a3d43', b: '#e8792a', visor: '#ffb070', cut: 'plate' }, wants: 'Runs a scrapyard. Considers every race a delivery service.', tactic: 'He rams and he does not turn well. Stay beside him, never in front of his nose.',
    intro: ['Nice car.', 'I pay by the kilo.'], win: 'Leave it there. I will bring the truck.', lose: 'Huh. That one bends back.' },
  gambit: { n: 'Ines Okonjo', call: 'Gambit', type: 'Strategist', car: car('Volt S'), mind: 'opportunistic', cfg: { paint: '#1f4d3a', accent: '#e8d9a8', rim: '#e8d9a8', glow: '#9fe8c0', finish: 4, metal: 0 }, helmet: { a: '#1f4d3a', b: '#e8d9a8', visor: '#16241d', cut: 'check' }, wants: 'Former chess prodigy. Bored of opponents who only think one move ahead.', tactic: 'She saves Riot Mode for the moment you are weakest. Keep your health up and make her use it early.',
    intro: ['You always turn left when you are scared.', 'Everybody does. That is why I am on the left.'], win: 'Mate in three laps. I was being polite.', lose: 'That was not in any book.' },
  wobble: { n: 'Pip Wobble', call: 'Wobble', type: 'Chaos', car: car('Mega Duck'), mind: 'aggressive', cfg: { paint: '#ffd21c', accent: '#1fa7a0', glow: '#ffe26a', ug: 6, exh: 6 }, helmet: { a: '#ffd21c', b: '#1fa7a0', visor: '#d9486e', cut: 'splash' }, wants: 'Nobody knows what Pip wants. Pip has asked around.', tactic: 'No plan means no pattern. Keep your distance when the machinery comes out.',
    intro: ['I forgot which pedal is which!', 'It has been SO much better since.'], win: 'Did we win? Was that winning? QUACK.', lose: 'Best crash of my life! Again?' },
  zero: { n: 'Sable Renn', call: 'Redline Zero', type: 'Adaptive champion', car: car('Event Horizon'), mind: 'adaptive', cfg: { paint: '#0b0b0d', accent: '#d8121f', rim: '#17181b', glow: '#ff2a2a', finish: 5, spoil: 5, hue: 0 }, helmet: { a: '#0f1013', b: '#d8121f', visor: '#d8121f', cut: 'edge' }, wants: 'Undefeated for so long that the champion has started leaving the door open on purpose.', tactic: 'Changes style with the situation: attacks when behind, covers when ahead. Bring everything you learned.',
    intro: ['Everyone you beat told me about you.', 'Show me the part they could not explain.'], win: 'Close. Closer than I have been in years.', lose: 'Good. Now it is worth coming back.' },
};
export const CHAPTERS = [
  { n: 1, name: 'The Rookie', line: 'Learn the car. Then learn the others.', rival: 'metronome' }, { n: 2, name: 'Street War', line: 'Some people do not overtake. They go through.', rival: 'anvil' }, { n: 3, name: 'Awakening', line: 'What is folded up in there?', rival: 'gambit' },
  { n: 4, name: 'Mayhem', line: 'The rules are more of a mood.', rival: 'wobble' }, { n: 5, name: 'The Final Redline', line: 'One name left on the board.', rival: 'zero' },
];
/* Goals: ok(r, ctx) judges the finished report, say = what is asked. ctx.rival = the rival's id in the match. */
const ahead = (r, a, b) => r.order.indexOf(a) < r.order.indexOf(b);
export const GOAL = {
  win: () => ({ say: 'Win', ok: r => r.won }), finish: () => ({ say: 'Finish the race', ok: r => r.finished }), top: n => ({ say: `Finish in the top ${n}`, ok: r => r.place <= n && r.finished }), beat: () => ({ say: 'Finish ahead of the rival', ok: (r, c) => r.finished && ahead(r, 0, c.rival) }),
  whole: () => ({ say: 'Never get wrecked', ok: r => r.deaths === 0 }), hp: n => ({ say: `Never drop below ${n} health`, ok: r => r.hpMin >= n && r.deaths === 0 }), clean: n => ({ say: n ? `At most ${n} hard hit${n > 1 ? 's' : ''}` : 'No hard hits', ok: r => r.hard <= n && r.deaths === 0 }),
  downs: n => ({ say: n === 1 ? 'Take down a rival' : `Take down ${n} rivals`, ok: r => r.downs >= n }), none: () => ({ say: 'Take nobody down', ok: r => r.downs === 0 }), assists: n => ({ say: `${n} assists or takedowns`, ok: r => r.assists + r.downs >= n }), dealt: n => ({ say: `Deal ${n} damage`, ok: r => r.dealt >= n }),
  drift: n => ({ say: `Drift for ${n} seconds`, ok: r => r.drift >= n }), chain: n => ({ say: `Bank a ${n.toLocaleString('en-US')} point skill chain`, ok: r => r.chain >= n }), speed: n => ({ say: `Reach ${n} km/h`, ok: r => r.top >= n }), passes: n => ({ say: `Overtake ${n} rivals`, ok: r => r.passes >= n }), time: n => ({ say: `Finish within ${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`, ok: r => r.time > 0 && r.time <= n }),
  riots: n => ({ say: n === 1 ? 'Use Riot Mode' : `Use Riot Mode ${n} times`, ok: r => r.riots >= n }), riotDown: () => ({ say: 'Take someone down in Riot Mode', ok: r => r.riotDowns >= 1 }), calm: () => ({ say: 'Win without Riot Mode', ok: r => r.riots === 0 && r.won }), late: () => ({ say: 'Come back from last place', ok: r => r.worst === r.of && r.won }),
  last: n => ({ say: `Last for ${n} seconds`, ok: r => r.secs >= n }), away: () => ({ say: 'Get away', ok: r => r.escaped }), healthy: () => ({ say: 'Stay clean until the end', ok: r => r.survived }), infect: n => ({ say: `Infect ${n} rivals`, ok: r => r.infected >= n }), bombs: n => ({ say: `Hand the bomb over ${n} times`, ok: r => r.bombs >= n }), caught: n => ({ say: `Catch ${n} runners yourself`, ok: r => r.caught >= n }),
  mates: n => ({ say: `At least ${n} team mates still driving at the end`, ok: r => r.alive.filter(i => i !== 0 && i !== r.bossId).length >= n }), cup: () => ({ say: 'Win the cup', ok: r => r.cup === true }), cupRival: () => ({ say: 'Finish the cup ahead of the rival', ok: (r, c) => !!r.table && r.table.indexOf(0) < r.table.indexOf(c.rival) }),
};
const E = (id, name, d, mode, at, goal, more, o = {}) => ({ id, ch: +id[0], name, d, mode, at, goals: [goal, ...more], bots: 5, level: 1, laps: 2, xp: 120, ...o });
/** goals: the first one completes the event, the other two are worth a star each. arch = only cars of this kind may enter; the organisers lend one. turn = who starts in the special role. */
export const EVENTS = [
  E('1-1', 'Paperwork', 'Your licence is still warm. Bring the car home and nobody has to fill in a form.', 'classic', 'coast', ['finish'], [['top', 3], ['whole']], { bots: 3, level: 0, riot: false, teach: 'Hold the gas, brake before the corner, not in it.' }),
  E('1-2', 'Sideways Lesson', 'Drifting fills your nitro. Nitro fills your mirrors with other people.', 'classic', 'canyon', ['top', 3], [['drift', 12], ['chain', 1500]], { bots: 4, level: 0, riot: false, teach: 'Tap drift in a corner and keep steering. Drifting refills nitro.' }),
  E('1-3', 'No Paint Swapping', 'A gentle sport for gentle people, says the sign. The sign has a dent.', 'classic', 'frost', ['clean', 2], [['top', 2], ['passes', 3]], { level: 0, riot: false, teach: 'Pass on the side with room. A lift of the gas is cheaper than a wall.' }),
  E('1-4', 'Speed Trap', 'The camera at the harbour has never caught anyone above 230. It has a birthday coming up.', 'classic', 'harbor', ['speed', 230], [['win'], ['time', 100]], { bots: 4, level: 0, riot: false, teach: 'Nitro works best on a straight. Follow a rival closely to be pulled along.' }),
  E('1-5', 'Cut Below', 'Every twenty seconds somebody goes home. Try not to be somebody.', 'elimination', 'coast', ['last', 45], [['win'], ['whole']], { level: 0, teach: 'There are no laps here. Only who is last matters.' }),
  E('1-6', 'Metronome', 'She has never been late in her life. Be earlier.', 'classic', 'coast', ['beat'], [['win'], ['clean', 1]], { rival: 'metronome', bots: 4, xp: 300 }),
  E('2-1', 'Contact Sport', 'Slam gives your car a shove sideways. Use it kindly. Or don\'t.', 'classic', 'canyon', ['downs', 1], [['top', 2], ['dealt', 120]], { teach: 'Get beside a rival and press Slam. It costs a little nitro.' }),
  E('2-2', 'Hot Hands', 'There is a bomb. It would like to meet everyone.', 'hotPotato', 'pit', ['bombs', 2], [['win'], ['last', 40]], { teach: 'A real hit hands the bomb over. A gentle touch does not.' }),
  E('2-3', 'Delivery to the Ring', 'The ring closes, the scrap price rises.', 'lastEngine', 'pit', ['top', 3], [['win'], ['downs', 2]], {}),
  E('2-4', 'Fragile Cargo', 'Something in the boot must not break. Nobody will say what.', 'classic', 'bay', ['hp', 40], [['top', 2], ['none']], { xp: 150 }),
  E('2-5', 'Hold the Line', 'The Juggernaut is loose. Keep the crew driving until it stops.', 'juggernaut', 'pit', ['win'], [['mates', 2], ['dealt', 90]], { turn: 2, xp: 160 }),
  E('2-6', 'The Anvil', 'Kask weighed your car while you were at lunch.', 'lastEngine', 'pit', ['beat'], [['win'], ['downs', 2]], { rival: 'anvil', bots: 4, xp: 350 }),
  E('3-1', 'What Does This Button Do', 'The meter is full. The car has been waiting to show you something.', 'classic', 'harbor', ['riots', 1], [['win'], ['riotDown']], { teach: 'Drift, overtake and hit rivals to fill the Riot meter, then press Riot.' }),
  E('3-2', 'Velocity Trial', 'Overdrive cars only. The organisers have cleared the horizon.', 'classic', 'coast', ['speed', 290], [['win'], ['riots', 2]], { arch: 'overdrive', loan: car('Kestrel R') }),
  E('3-3', 'Now You See Me', 'Phantom cars only. Pass everyone and leave no fingerprints.', 'classic', 'bay', ['top', 2], [['none'], ['clean', 1]], { arch: 'phantom', loan: car('Borealis') }),
  E('3-4', 'Thunderstorm Warning', 'Tempest cars only. Please unplug your household appliances.', 'lastEngine', 'neon', ['riots', 1], [['win'], ['downs', 2]], { arch: 'tempest', loan: car('Tempest') }),
  E('3-5', 'Getaway Driver', 'They have sirens. You have a way out in forty seconds.', 'copsAndRunners', 'neon', ['away'], [['last', 60], ['whole']], { turn: 1, xp: 170 }),
  E('3-6', 'Gambit', 'She has already thought of the thing you are about to try.', 'classic', 'frost', ['beat'], [['win'], ['hp', 30]], { rival: 'gambit', laps: 3, xp: 400 }),
  E('4-1', 'Flu Season', 'Wash your hands. Lock your doors. Floor it.', 'infection', 'neon', ['healthy'], [['whole'], ['last', 60]], {}),
  E('4-2', 'Spin the Wheel', 'The rules change while you drive. So does the car.', 'chaosRoulette', 'canyon', ['top', 2], [['win'], ['passes', 4]], { laps: 3 }),
  E('4-3', 'Bigger Than You Remember', 'Today the Juggernaut is you.', 'juggernaut', 'pit', ['win'], [['downs', 5], ['hp', 25]], { turn: 0, xp: 180 }),
  E('4-4', 'Long Arm', 'They gave you a siren. Nobody checked your record.', 'copsAndRunners', 'pit', ['win'], [['caught', 2], ['whole']], { turn: 0 }),
  E('4-5', 'Absolutely No Physics Degree Required', 'Chaos cars only. Insurance has left the building.', 'lastEngine', 'pit', ['downs', 2], [['win'], ['riotDown']], { arch: 'chaos', loan: car('Banana'), xp: 180 }),
  E('4-6', 'Wobble', 'Pip has brought a duck. The duck has brought an engine.', 'elimination', 'canyon', ['beat'], [['win'], ['riots', 2]], { rival: 'wobble', xp: 450 }),
  E('5-1', 'Invitation Only', 'Only the fast ones got a letter. Yours has tyre marks on it.', 'classic', 'coast', ['win'], [['time', 85], ['whole']], { level: 2 }),
  E('5-2', 'The Weight of Gold', 'Juggernaut cars only. The bridge has asked for a day off.', 'lastEngine', 'pit', ['win'], [['downs', 3], ['hp', 25]], { arch: 'juggernaut', loan: car('Glacier'), level: 2, xp: 200 }),
  E('5-3', 'Out of Fuel, Out of Excuses', 'No Riot Mode, no pity. Just you and the road.', 'classic', 'frost', ['calm'], [['clean', 1], ['passes', 5]], { level: 2, riot: false, xp: 200 }),
  E('5-4', 'Last Light', 'One life, a shrinking ring and five people who read your file.', 'lastEngine', 'neon', ['win'], [['downs', 3], ['riotDown']], { level: 2, xp: 200 }),
  E('5-5', 'The Circuit Cup', 'Three races, one table. Bring the car home three times.', 'grandPrix', 'canyon', ['cupRival'], [['cup'], ['whole']], { rival: 'gambit', level: 2, rounds: 3, xp: 350 }),
  E('5-6', 'The Final Redline', 'Sable has been waiting at the line. Engine on.', 'classic', 'harbor', ['beat'], [['win'], ['riotDown']], { rival: 'zero', laps: 3, level: 2, xp: 800 }),
];
export const eventOf = id => EVENTS.find(e => e.id === id), goalsOf = e => e.goals.map(([k, n]) => GOAL[k](n)), inChapter = n => EVENTS.filter(e => e.ch === n), stars = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1), archName = e => e.arch && ARCH[e.arch].n;
const got = (p, e) => (p.career.ev[e.id] || 0) & 1;
export const chapterOpen = (p, n) => n === 1 || p.career.done.includes(n - 1);
/** '' when the event may be driven, else what is missing. One event may be left out for later; the rival waits for four of five. */
export function locked(p, e) { if (!chapterOpen(p, e.ch)) return `Beat ${RIVALS[CHAPTERS[e.ch - 2].rival].call} first`; const l = inChapter(e.ch), i = l.indexOf(e), n = l.slice(0, 5).filter(x => got(p, x)).length; if (got(p, e)) return ''; if (i === 5) return n >= 4 ? '' : `Complete ${4 - n} more in this chapter`; return n >= i - 1 ? '' : 'Complete an earlier event first'; }
/** What to do next: the first open event without a star. */
export const nextEvent = p => EVENTS.find(e => !got(p, e) && !locked(p, e)) || EVENTS.find(e => stars(p.career.ev[e.id] || 0) < 3 && !locked(p, e)) || EVENTS[0];
/** Can this car enter? */ export const fits = (e, body) => !e.arch || profileOf(body).arch === e.arch;
/** Which goals this report reached: bit 0 the event itself, bits 1 and 2 the extra stars. Extras only count together with the first. */
export function judge(e, r) { const c = { rival: 1 }, ok = goalsOf(e).map(g => !!g.ok(r, c)); return ok[0] ? 1 | ok[1] << 1 | ok[2] << 2 : 0; }
/** Enter a result. Each star pays once, ever. Returns { mask, isNew, chapter, ...what bonus() gives }. */
export function complete(p, e, r, now) {
  const mask = judge(e, r), was = p.career.ev[e.id] || 0, isNew = mask & ~was, lines = []; if (!isNew) return { mask, isNew: 0, chapter: 0 }; p.career.ev[e.id] = was | mask; if (isNew & 1) lines.push([e.name, e.xp]); const extra = stars(isNew & 6); if (extra) lines.push([extra > 1 ? 'Two extra stars' : 'Extra star', extra * Math.round(e.xp / 3)]);
  let chapter = 0; if (isNew & 1 && e.id[2] === '6' && !p.career.done.includes(e.ch)) { p.career.done.push(e.ch); chapter = e.ch; lines.push([`Chapter ${e.ch} complete`, 200 * e.ch]); } return { mask, isNew, chapter, ...bonus(p, lines, now) };
}
