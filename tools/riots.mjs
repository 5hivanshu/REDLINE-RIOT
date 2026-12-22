// How Riot Mode plays out: seeded six-bot races on every map. node tools/riots.mjs [races] [laps] [archetype sums]
import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const [races = 3, laps = 3, map] = process.argv.slice(2), { ARENAS } = await import('../src/arenas.js');
if (!map) await Promise.all(ARENAS.map(a => new Promise(r => spawn(process.execPath, [fileURLToPath(import.meta.url), races, laps, a.id], { stdio: 'inherit' }).on('close', r))));
else {
  let seed = 1; Math.random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const { init, newCar, Race, speed } = await import('../src/race.js'), { makeTrack } = await import('../src/track.js'), { stock } = await import('../src/cfg.js'), { CARS } = await import('../src/roster.js'), { titleOf } = await import('../src/riot.js'); await init();
  const T = makeTrack(ARENAS.find(a => a.id === map)), n = {}, src = {}, arch = {}, titles = {}; let bad = 0, unfinished = 0, first = [], secs = 0, ms = performance.now(); const add = (o, k, v = 1) => o[k] = +((o[k] || 0) + v).toFixed(1);
  for (let k = 1; k <= races; k++) {
    seed = k * 104729; const cars = Array.from({ length: 6 }, (_, i) => newCar(i, { ...stock((k * 5 + i * 7) % CARS.length), driver: (k + i) % 7 }, i, true, true)), ready = {};
    const r = new Race(T, cars, { laps: +laps, props: T.props, emit: (e, c, d) => { if (['riot', 'riotEnd', 'down', 'lost', 'assist', 'beat', 'zapped', 'escaped', 'perfect', 'wreck'].includes(e)) add(n, e); if (e === 'down') { add(n, 'by_' + d_how); } if (e === 'energy') add(src, d.kind, d.n); if (e === 'riot') ready[c.id] ??= r.t; } }); let d_how = 'x'; const down = r.riot.down; r.riot.down = e => { d_how = e.how; down(e); }; r.live = true;
    for (let t = 0; t < 150 * laps && cars.some(c => !c.finish); t += 1 / 60) { r.tick(1 / 60); for (const c of cars) if (!Number.isFinite(c.x + c.prog + c.energy) || speed(c) > 130 || c.energy > 100) bad++; }
    unfinished += cars.filter(c => !c.finish).length; first.push(...Object.values(ready)); secs += r.t; r.rank().forEach((c, i) => { const a = arch[c.prof.arch] ??= { n: 0, place: 0, riots: 0, downs: 0 }; a.n++; a.place += i + 1; a.riots += c.stat.riots; a.downs += c.stat.downs; c.place = i + 1; c.worst = 6; const t = titleOf(c, cars); if (t) add(titles, t); }); r.free();
  }
  first.sort((a, b) => a - b); console.log(map, JSON.stringify({ races: +races, bad, unfinished, riotsPerCar: +((n.riot || 0) / races / 6).toFixed(2), firstRiot: first[first.length >> 1]?.toFixed(0), secs: secs.toFixed(0), cost: ((performance.now() - ms) / secs).toFixed(1) + ' ms/s', events: n, energy: src, titles }), '\n  ' + Object.entries(arch).map(([k, a]) => `${k} place ${(a.place / a.n).toFixed(1)} riots ${(a.riots / a.n).toFixed(1)} downs ${a.downs} (${a.n})`).join(' | '));
}
