import test from 'node:test';
import assert from 'node:assert/strict';
import { nextFrameDue, brighten, makeTuner, usual } from '../src/fit.js';
const play = (speed, early = 8, late = 40) => { const fit = { eco: 0, k: 1 }, t = makeTuner(fit, .68), ecos = []; for (let i = 0; i < early + late; i++) { t(speed(fit), i < early); if (i >= early) ecos.push(fit.eco); } return [fit, new Set(ecos).size]; };
test('a device held at 30 fps keeps the full picture', () => assert.deepEqual(play(() => 33)[0], { eco: 0, k: 1 }));
test('a fast device is left alone', () => assert.deepEqual(play(() => 16.7)[0], { eco: 0, k: 1 }));
test('a slow device is made faster, and effects never switch during the race', () => { const cost = f => 6 + (28 - f.eco * 5) * f.k ** 2, [fit, seen] = play(cost); assert.ok(cost(fit) < 22, JSON.stringify(fit)); assert.equal(seen, 1); });
test('effects that were kept at the start still go when a later stretch is too slow', () => { const fit = { eco: 0, k: 1 }, t = makeTuner(fit, .68); for (let i = 0; i < 8; i++) t(16, true); for (let i = 0; i < 40; i++) t(8 + (28 - fit.eco * 5) * fit.k ** 2, false); assert.equal(fit.eco, 2); });
const phone = (speed, early = 10, late = 40) => { const fit = { eco: 2, k: 1, reach: 1 }, t = makeTuner(fit, .55); for (let i = 0; i < early + late; i++) t(speed(fit), i < early); return fit; };
test('a phone slowed by scenery gets less scenery, one slowed by pixels gets fewer pixels', () => {
  const a = phone(f => 8 + 26 * f.reach), b = phone(f => 6 + 30 * f.k ** 2); assert.ok(a.reach === .5 && a.k === 1, JSON.stringify(a)); assert.ok(b.reach === 1 && 6 + 30 * b.k ** 2 < 22, JSON.stringify(b)); assert.deepEqual(phone(() => 33), { eco: 2, k: 1, reach: 1 });
});
test('failed tries in the countdown do not use up the tries of the race', () => { const fit = { eco: 0, k: 1 }, t = makeTuner(fit, .68), cost = () => 8 + (24 - fit.eco * 3) * fit.k ** 2; for (let i = 0; i < 8; i++) t(22, true); for (let i = 0; i < 60; i++) t(cost(), false); assert.ok(cost() < 20, JSON.stringify(fit)); });
test('each race starts one step better, up to the full picture', () => { const fit = { eco: 1, k: .8 }, seen = []; while (brighten(fit)) seen.push({ ...fit }); assert.deepEqual(seen.at(-1), { eco: 0, k: 1 }); assert.ok(seen.length === 3); });
test('sharpness lost in a slow stretch comes back, without flicker when it is too much', () => {
  const fit = { eco: 0, k: 1 }, t = makeTuner(fit, .68), cost = (i, f) => i < 60 ? 6 + 16 * f.k ** 2 : 5 + 8 * f.k ** 2; for (let i = 0; i < 60; i++) t(cost(i, fit), false); const low = fit.k; assert.ok(low < 1); for (let i = 60; i < 240; i++) t(cost(i, fit), false); assert.equal(fit.k, 1);
  const g = { eco: 0, k: .8 }, u = makeTuner(g, .68); let moves = 0; for (let i = 0; i < 400; i++) if (u(g.k > .85 ? 22 : 16.7, false)) moves++; assert.ok(moves <= 8, `${moves} changes in 4 minutes`);
});
test('one hitch is not a slow device', () => { assert.ok(usual([...Array(33).fill(16.7), 190]) < 17); assert.ok(usual(Array(34).fill(30)) > 29); });
test('a laptop at 25 ms with uneven frames gets to 60', () => {
  let n = 1; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647; let good = 0; for (let r = 0; r < 20; r++) { const fit = { eco: 0, k: 1 }, t = makeTuner(fit, .68), cost = () => (10 + (15 - fit.eco * 2) * fit.k ** 2) * (.96 + rnd() * .08); for (let i = 0; i < 8; i++) t(cost(), true); for (let i = 0; i < 25; i++) t(cost(), false); if (10 + (15 - fit.eco * 2) * fit.k ** 2 < 19) good++; } assert.ok(good >= 18, `${good} of 20`);
});
import { makePilot } from '../src/fit.js';
const fly = (cost, secs, at = 0, cpu = 4) => { const fit = {}, p = makePilot(fit, .68, at), moves = []; for (let i = 0; i < secs * 60; i++) { const d = p.frame(cost(fit, i), cpu); if (d) moves.push([i, d]); } return { fit, p, moves }; };
const chip = full => f => full * (f.k ** 2) * (1 - f.cut * .02 - f.eco * .05);
test('the timed picture keeps some of the chip free and then stays put', () => { const { fit, moves } = fly(chip(16), 90); assert.ok(chip(16)(fit) < 14.8 && chip(16)(fit) > 8, JSON.stringify(fit)); assert.ok(moves.length <= 9, `${moves.length} changes`); assert.ok(moves.at(-1)[0] < 60 * 20); });
test('decorations go before sharpness, and a fast chip keeps everything', () => { const { fit } = fly(chip(15.5), 30); assert.ok(fit.cut > 0 && fit.k === 1); assert.deepEqual(fly(chip(6), 30).fit, { cut: 0, k: 1, eco: 0 }); });
test('the picture comes back slowly when there is room again, and does not swing', () => { const f = fly((x, i) => (i < 1200 ? chip(20) : chip(9))(x), 240); assert.equal(f.fit.k, 1); const edge = fly(x => x.cut + x.eco * 3 + (1 - x.k) * 40 > 5 ? 8 : 14, 600); assert.ok(edge.moves.length < 34, `${edge.moves.length} changes in ten minutes`); });
test('an even 30 ends when the computer has time again', () => { const fit = {}, p = makePilot(fit, .68); for (let i = 0; i < 1500; i++) p.frame(60, 4); assert.equal(p.cap, 30); for (let i = 0; i < 1500; i++) p.frame(9, 4); assert.equal(p.cap, 0); });
test('a busy processor never costs sharpness; a hopeless chip gets an even 30', () => { assert.equal(fly(() => 4, 60, 0, 16).fit.k, 1); const { p, fit } = fly(chip(60), 60); assert.equal(p.cap, 30); assert.equal(fit.k, .68); });
import { evenRate, screenRate } from '../src/fit.js';
test('a fast screen gets an even share of its rate when the chip cannot keep up with it', () => {
  assert.equal(evenRate(60, 14), 0); assert.equal(evenRate(120, 11), 60); assert.equal(evenRate(144, 11), 72); assert.equal(evenRate(240, 9), 60); assert.equal(evenRate(120, 4), 0); assert.equal(evenRate(144, 3), 0);
  assert.equal(screenRate([...Array(60).fill(8.33), ...Array(30).fill(16.7)]), 120); assert.equal(screenRate(Array(90).fill(16.7)), 60);
});

test('a stall does not produce catch-up frames', () => {
  assert.equal(nextFrameDue(500, 120, 30), 500 + 1000 / 30);
  assert.equal(nextFrameDue(500, 120, 0), 500);
});

test('frame caps retain cadence on different displays', () => {
  for (const [hz, cap] of [[120, 60], [60, 30], [144, 60]]) {
    let due = 0, count = 0;
    for (let i = 0; i < hz * 5; i++) {
      const now = i * 1000 / hz;
      if (now < due - 1) continue;
      due = nextFrameDue(now, due, cap);
      count++;
    }
    assert.equal(count, cap * 5);
  }
});
