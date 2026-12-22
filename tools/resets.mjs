// Why do cars get reset? Seeded six-bot races on one or all maps: node tools/resets.mjs [map] [races] [laps]
// Reasons: flipped, stuck, outside, below, above, destroyed (rebuilt after a wreck), manual, invalid.
import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const [map, races = 5, laps = 2] = process.argv.slice(2), { ARENAS } = await import('../src/arenas.js');
if (!map || map === 'all') await Promise.all(ARENAS.map(a => new Promise(r => spawn(process.execPath, [fileURLToPath(import.meta.url), a.id, races, laps], { stdio: 'inherit' }).on('close', r))));
else {
  let seed = 1; Math.random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; // set before the game loads, so every run repeats exactly
  const { init, newCar, Race, speed } = await import('../src/race.js'), { makeTrack } = await import('../src/track.js'), { stock } = await import('../src/cfg.js'), { CARS } = await import('../src/roster.js'); await init();
  const all = [], tot = { crash: 0, wall: 0, wreck: 0, unfinished: 0, backward: 0, bad: 0 }, times = [], T = makeTrack(ARENAS.find(a => a.id === map));
  for (let k = 1; k <= races; k++) {
    seed = k * 7919; const cars = Array.from({ length: 6 }, (_, i) => newCar(i, { ...stock((k * 11 + i * 7) % CARS.length), driver: (k + i) % 7 }, i, true, true)), r = new Race(T, cars, { laps: +laps, props: T.props, emit: (e, c) => { if (e in tot) tot[e]++; if (e === 'crash' && !(c.byT > 3.9)) tot.wall++; } }); r.live = true;
    let t = 0; const best = cars.map(c => c.prog); for (; t < 150 * laps && cars.some(c => !c.finish); t += 1 / 60) { r.tick(1 / 60); for (const [i, c] of cars.entries()) { best[i] = Math.max(best[i], c.prog); if (best[i] - c.prog > 60) { tot.backward++; best[i] = c.prog; } if (![c.x, c.y, c.z, c.vx, c.vy, c.vz, c.prog].every(Number.isFinite) || speed(c) > 160) tot.bad++; } }
    tot.unfinished += cars.filter(c => !c.finish).length; times.push(...cars.filter(c => c.finish).map(c => c.finish)); all.push(...r.resets.map(x => ({ race: k, ...x }))); r.free();
  }
  const by = {}; for (const x of all) by[x.why] = (by[x.why] || 0) + 1; times.sort((a, b) => a - b);
  console.log(JSON.stringify({ map, races: +races, resets: all.length, by, ...tot, median: times[times.length >> 1]?.toFixed(1), slowest: times.at(-1)?.toFixed(1) }) + '\n' + all.filter(x => x.why !== 'destroyed' || process.env.ALL).map(x => '  ' + JSON.stringify(x)).join('\n'));
}
