import test from 'node:test';
import assert from 'node:assert/strict';
import { INFO, createHints, lasts } from '../src/lab.js';
import { SKILLS } from '../src/roster.js';
import { cleanSettings } from '../src/settings.js';
test('the lab explains every skill', () => { for (const k in SKILLS) { assert.equal(INFO[k]?.length, 3, k); assert.ok(lasts(k)); } });
test('a tip comes once, at its moment, and again after a reset', () => {
  const said = [], race = { live: true, orbs: [{ s: 60, off: 0 }], rules: { riot: true }, riot: { ready: () => false }, track: { wrap: d => d }, aim: () => null }, me = { s: 0, offer: null, item: null }; let store = []; const h = createHints({ seen: [], save: l => { store = l; }, say: t => said.push(t), busy: () => false, keys: () => 'E', touch: false, manual: () => true });
  h.tick(race, me, 1); assert.equal(said.length, 1); h.tick(race, { ...me, offer: ['oil'] }, 1); assert.equal(said.length, 1, 'one at a time'); h.tick(race, { ...me, offer: ['oil'] }, 9); assert.equal(said.length, 2); h.tick(race, me, 99); assert.equal(said.length, 2); assert.deepEqual(store, ['core', 'cards']); h.reset(); h.tick(race, me, 1); assert.equal(said.length, 3);
});
test('speed blur: old yes or no still counts, a number is kept in range', () => { assert.equal(cleanSettings({ blur: false }).blur, 0); assert.equal(cleanSettings({ blur: true }).blur, 1); assert.equal(cleanSettings({}).blur, 1); assert.equal(cleanSettings({ blur: 9 }).blur, 1.5); assert.equal(cleanSettings({ blur: .5 }).blur, .5); });
