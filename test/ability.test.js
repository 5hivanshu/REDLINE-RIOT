import test from 'node:test';
import assert from 'node:assert/strict';
import { Race, newCar, init } from '../src/race.js';
import { makeTrack } from '../src/track.js';
import { ARENAS } from '../src/arenas.js';
import { PICKUPS, SKILLS } from '../src/roster.js';
import { stock } from '../src/cfg.js';
import { LASTS, outlook, pressNow, suggest } from '../src/abilityHud.js';
import { cleanSettings } from '../src/settings.js';
import { built } from '../src/coreTime.js';
await init();
const T = makeTrack(ARENAS[0]);
/** Two cars, the second `gap` metres ahead; every effect event is kept. */
const pair = (gap = 40) => { const log = [], cars = [0, 1].map(i => newCar(i, stock(14), i, true, false)), r = new Race(T, cars, { emit: (k, c, d) => log.push([k, c.id, d]), send() {}, laps: 9 }); r.live = true; r.t = 10; cars.forEach((c, i) => { const s = 200 + i * gap, p = T.at(s); r.put(c, p, p.h, 0); c.prog = s; }); return { r, a: cars[0], b: cars[1], log, of: k => log.filter(x => x[0] === k) }; };
const run = (r, s) => { for (let i = 0; i < s * 60; i++) r.tick(1 / 60, {}); };

test('every skill has a category, a word for its key and a description', () => { for (const s of Object.values(SKILLS)) assert.ok(s.g && s.v && s.d && s.n); for (const k of PICKUPS) assert.ok(SKILLS[k]); });
test('what the slot says is what the skill would do', () => {
  const { r, a, b } = pair(40); assert.equal(outlook(r, a, 'missile').to, b); assert.equal(outlook(r, b, 'missile').s, 'NO TARGET'); assert.equal(outlook(r, a, 'grapple').to, b); assert.equal(outlook(r, a, 'shock').s, 'NO TARGET'); assert.equal(outlook(r, a, 'emp').n, 1);
  assert.equal(outlook(r, a, 'repair').s, 'FULL HEALTH'); a.hp = 60; assert.ok(outlook(r, a, 'repair').ok); a.shield = 3; assert.equal(outlook(r, a, 'shield').s, 'ACTIVE'); r.free();
  const far = pair(200); assert.equal(outlook(far.r, far.a, 'grapple').s, 'NO TARGET'); assert.equal(outlook(far.r, far.a, 'missile').to, far.b); far.a.item = 'missile'; far.r.use(far.a); assert.equal(far.r.missiles[0].to, far.b.id); far.r.free();
});
test('the shown time is the real time of every lasting skill', () => { for (const [k, [f, d]] of Object.entries(LASTS)) { const { r, a } = pair(40); a.item = k; r.use(a); assert.ok(Math.abs(a[f] - d) < 1e-6, `${k}: ${a[f]} not ${d}`); r.free(); } });
test('a core with a full slot gives nitro, and tells how much really went in', () => {
  const { r, a, of } = pair(60), b = r.orbs[0], at = tank => { a.item = 'oil'; a.offer = null; a.tank = tank; b.off = 0; const p = T.at(b.s, b.lat); r.put(a, p, p.h, 0); run(r, .1); return of('spare').at(-1)[2]; };
  assert.ok(Math.abs(at(.2) - .35) < .01); assert.ok(Math.abs(at(.9) - .1) < .01, 'only what fits'); assert.equal(a.offer, null); assert.equal(a.item, 'oil'); r.free();
});
test('repair reports the health it gave back', () => { const { r, a, of } = pair(); a.hp = 58; a.item = 'repair'; r.use(a); assert.equal(Math.round(of('healed')[0][2]), 42); assert.equal(Math.round(of('skill')[0][2].up), 42); a.item = 'repair'; r.use(a); assert.equal(of('healed').length, 1, 'nothing healed, nothing claimed'); r.free(); });
test('a shield names whoever it stopped; a missile names whoever fired it', () => { const { r, a, b, of } = pair(60); b.shield = 8; a.item = 'missile'; r.use(a); run(r, 3); assert.equal(of('blocked')[0][2], a.id); assert.equal(of('boom')[0][2], a.id); assert.ok(b.hp === 100); r.free(); });
test('automatic never uses a skill before it could be read, nor one that would do nothing', () => {
  const { r, a } = pair(40); assert.equal(pressNow(r, a, 'missile', .5), false); assert.equal(pressNow(r, a, 'missile', 2), true); assert.equal(pressNow(r, a, 'shock', 5), false); assert.equal(pressNow(r, a, 'repair', 9), false); a.hp = 50; assert.equal(pressNow(r, a, 'repair', 2), true); r.free();
});
test('the suggested card fits the moment', () => { const { r, a, b } = pair(40); assert.equal(suggest(r, a, ['oil', 'missile', 'leap']), 1); assert.equal(suggest(r, b, ['missile', 'oil', 'shield']), 2); a.hp = 30; assert.equal(suggest(r, a, ['missile', 'shield', 'repair']), 2); r.free(); });
test('a core looks whole exactly when it can be taken', () => { assert.equal(built(0), 1); assert.ok(built(.01) < 1); assert.equal(built(3), 0); assert.ok(built(.2) > built(.4)); });
test('the way of picking survives a reload, nonsense does not', () => { assert.equal(cleanSettings({ skills: 'assist' }).skills, 'assist'); assert.equal(cleanSettings({ skills: 'x' }).skills, null); assert.equal(cleanSettings(null).skills, null); });
