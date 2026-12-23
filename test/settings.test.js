import test from 'node:test';
import assert from 'node:assert/strict';
import { makeStore, cleanSettings, bind, KEYS, PROFILES } from '../src/settings.js';
const fake = (o = {}, full) => ({ o, getItem: k => k in o ? o[k] : null, setItem(k, v) { if (full) throw new Error('QuotaExceededError'); o[k] = v; } });
test('saved data survives broken JSON, a full disk and no storage at all', () => {
  const a = fake({ car: '{oops' }), s = makeStore(() => a); assert.equal(s.get('car', 7), 7); assert.equal(a.o['car.bad'], '{oops', 'the unreadable value is kept'); s.set('car', 1); assert.equal(a.o.car, '1');
  const f = fake({ car: '3' }, true), t = makeStore(() => f); t.set('car', 9); assert.equal(t.get('car'), 9); assert.equal(f.o.car, '3', 'a full disk loses nothing'); const n = makeStore(() => { throw new Error('denied'); }); assert.equal(n.get('x', 2), 2); n.set('x', 5); assert.equal(n.get('x'), 5);
});
test('settings of any age become valid', () => {
  for (const x of [null, 5, 'a', [], { gfx: 'mega', fps: 61, vol: 'loud', keys: { gas: 'W' }, shake: NaN, fov: 900 }]) { const c = cleanSettings(x); assert.ok(c.gfx === 'auto' && c.fps === 0 && c.vol.all === 1 && c.shake === 1); assert.deepEqual(c.keys, KEYS); }
  assert.equal(cleanSettings(null, 2).gfx, 'high'); assert.equal(cleanSettings({ gfx: 'potato' }, 2).gfx, 'potato'); assert.equal(cleanSettings({ fov: 900 }).fov, 15); const once = cleanSettings({ vol: { music: 0 }, mute: true }); assert.deepEqual(cleanSettings(JSON.parse(JSON.stringify(once))), once);
  const two = cleanSettings({ keys: { ...KEYS, gas: ['KeyE'] } }); assert.ok(new Set(Object.values(two.keys).flat()).size === Object.values(two.keys).flat().length, 'no key does two things');
});
test('keys: a clash is refused, a free key is taken', () => { const k = structuredClone(KEYS); assert.match(bind(k, 'gas', 0, 'KeyE'), /Use skill/); assert.match(bind(k, 'gas', 0, 'Escape'), /needed/); assert.deepEqual(k, KEYS); assert.equal(bind(k, 'gas', 0, 'KeyI'), ''); assert.equal(k.gas[0], 'KeyI'); assert.equal(bind(k, 'gas', 0, 'KeyI'), ''); });
test('each profile costs at least as much as the one below', () => { const p = Object.values(PROFILES); for (let i = 1; i < p.length; i++) for (const k of ['q', 'px', 'part', 'far', 'sh']) assert.ok(p[i][k] >= p[i - 1][k]); });
test('a saved screen layout can never push a control out of reach', async () => {
  const { cleanHud, keepIn } = await import('../src/touch.js'); assert.deepEqual(cleanHud(null), { size: 1, alpha: 1, sens: 1, scale: 1, map: 1, left: false, compact: false, easy: false, at: {} });
  const h = cleanHud({ size: 99, alpha: 0, sens: NaN, left: 1, at: { wheel: [5, -5], riot: ['x', 1], nope: [0, 0] } }); assert.equal(h.size, 1.3); assert.equal(h.alpha, .3); assert.equal(h.sens, 1); assert.equal(h.left, false); assert.deepEqual(h.at, { wheel: [.8, -.8] });
  assert.deepEqual(keepIn({ left: 20, right: 120, top: 200, bottom: 300 }, -500, 500, 667, 375), [-16, 71]); assert.deepEqual(cleanSettings({ hud: { size: 1.2 } }).hud.size, 1.2);
});
test('thumb controls shrink until nothing covers anything, and no further than needed', async () => {
  const { covers, largest } = await import('../src/touch.js'), box = (l, t, r, b) => ({ left: l, top: t, right: r, bottom: b }); assert.equal(covers(box(0, 0, 10, 10), box(10, 0, 20, 10)), false); assert.equal(covers(box(0, 0, 10, 10), box(8, 8, 20, 20)), true);
  const boxes = s => [['wheel', box(0, 0, 100 * s, 100 * s), 1], ['riot', box(110, 0, 200, 90), 2], ['gas', box(120, 0, 180, 50), 2]]; assert.equal(largest(1.3, boxes), 1.1); assert.equal(largest(1, boxes), 1); assert.equal(largest(1.3, () => [['a', box(0, 0, 9, 9), 1], ['b', box(0, 0, 9, 9), 2]]), .6);
});
test('simple controls are off unless chosen, and survive saving', async () => { const { cleanHud } = await import('../src/touch.js'); assert.equal(cleanHud({}).easy, false); assert.equal(cleanHud({ easy: 'yes' }).easy, false); assert.equal(cleanHud(JSON.parse(JSON.stringify(cleanHud({ easy: true })))).easy, true); });
test('the wheel under a thumb: full lock within reach, fine in the middle, no dead stretch on the way back', async () => { const { fine, follow } = await import('../src/touch.js'); assert.equal(fine(1), 1); assert.equal(fine(-1), -1); assert.ok(fine(.3) > .15 && fine(.3) < .25); let mid = follow(100, 130, 60); assert.equal(mid, 100); mid = follow(mid, 300, 60); assert.equal((300 - mid) / 60, 1); assert.ok((290 - follow(mid, 290, 60)) / 60 < .9, 'turning back works at once'); });
