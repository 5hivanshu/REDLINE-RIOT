// How many seconds does each car's ability win over 3 laps? Same car, same driver, five rivals without an ability. usage: node tools/balance.mjs [races] [part] [parts]
import { Race, newCar, init } from '../src/race.js'; import { makeTrack } from '../src/track.js'; import { ARENAS } from '../src/arenas.js'; import { CARS } from '../src/roster.js';
await init(); const [n = 12, part = 0, parts = 1] = process.argv.slice(2).map(Number), TR = ARENAS.map(makeTrack);
CARS.forEach((car, q) => { if (q % parts !== part) return; const g = [];
  for (let k = 0; k < n; k++) { const T = TR[k % 4], cars = Array.from({ length: 6 }, (_, i) => newCar(i, { body: 14 }, i, true, true)), me = cars[(k * 5 + 2) % 6]; for (const c of cars) { c.st = { ...c.st, ab: c === me ? car.ab : null, tw: c === me ? car.tw : {} }; c.ai.skill = .97; }
    const r = new Race(T, cars); r.orbs = []; r.live = true; while (r.t < 300 && !cars.every(c => c.finish)) r.tick(1 / 30); const o = cars.filter(c => c !== me); g.push(o.reduce((s, c) => s + (c.finish || 300), 0) / 5 - (me.finish || 300)); r.free(); }
  const m = g.reduce((a, b) => a + b) / n, sd = Math.sqrt(g.reduce((a, b) => a + (b - m) ** 2, 0) / n); console.log(`${car.ab.padEnd(9)} ${m.toFixed(1).padStart(5)} s ±${(sd / Math.sqrt(n)).toFixed(1)}  ${car.name} ${JSON.stringify(car.tw)}`); });
