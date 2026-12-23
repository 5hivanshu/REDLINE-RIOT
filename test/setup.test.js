import test from 'node:test';
import assert from 'node:assert/strict';
import { carsFor, cleanPlay, problem, raceOptions, suits, venues } from '../src/modes/setup.js';
import { MODES } from '../src/modes/index.js';
test('whatever a friend or an old save sends becomes a playable choice', () => {
  for (const x of [null, 5, 'x', [], { mode: '__proto__', bots: -4, time: NaN, rounds: 1e9, level: '2' }, { mode: 'grandPrix', bots: 2.5, riot: 'no' }]) { const p = cleanPlay(x); assert.ok(MODES.some(m => m.id === p.mode)); assert.ok(p.bots >= 0 && p.bots <= 5 && [3, 5].includes(p.rounds) && [.7, 1, 1.4].includes(p.time) && [0, 1, 2].includes(p.level)); assert.deepEqual(cleanPlay(p), p); }
});
test('every mode gets a place it can be played in and enough cars, or a reason why not', () => {
  for (const m of MODES) { assert.ok(venues(m.id).length); for (const a of ['pit', 'coast', 'nowhere']) assert.ok(venues(m.id).some(v => v.id === suits(m.id, a))); const p = cleanPlay({ mode: m.id, bots: 0 }); assert.equal(!!problem(p, 1), m.min > 1, m.id); assert.equal(problem({ ...p, bots: 5 }, 1), ''); assert.equal(carsFor({ ...p, bots: 5 }, 4), 6); const o = raceOptions({ play: p, match: 3 }, true); assert.ok(m.id === 'classic' ? !o.mode : o.mode.id === m.id && o.mode.match === 3); }
});
test('1v1 needs exactly two people and never adds bots', () => { const p = cleanPlay({ mode: 'classic', bots: 4, duo: true }); assert.equal(carsFor(p, 2), 2); assert.equal(problem(p, 2), ''); assert.match(problem(p, 1), /friend/); assert.match(problem(cleanPlay({ mode: 'infection', duo: true }), 2), /another mode/); assert.equal(cleanPlay({}).duo, false); });
test('the size of the room limits people and bots together', () => { const p = cleanPlay({ mode: 'classic', bots: 5, size: 4 }); assert.equal(carsFor(p, 1), 4); assert.equal(carsFor(p, 4), 4); assert.equal(carsFor({ ...p, bots: 1 }, 2), 3); for (const size of [1, 7, '4', NaN]) assert.equal(cleanPlay({ size }).size, 6); assert.equal(cleanPlay({ duo: true, size: 5 }).size, 2); for (const m of MODES) if (m.min > 3) assert.match(problem(cleanPlay({ mode: m.id, size: 3 }), 3), /bigger/); });
