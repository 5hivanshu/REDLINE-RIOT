// How the cars drive, in numbers: run before and after touching the forces in src/race.js.  node tools/feel.mjs
import { Race, newCar, speed, init } from '../src/race.js';
import { makeTrack } from '../src/track.js';
import { ARENAS } from '../src/arenas.js';
await init(); const T = makeTrack(ARENAS[0]), deg = 180 / Math.PI, H = 1 / 60; T.wall = 400; T.half = 380; // a huge flat-ish pad, so the edges never matter
T.locate = () => ({ s: 0, i: 0, lat: 0, x: 0, y: 0, z: 0, tx: 0, tz: 1, h: 0, slope: 0, bank: 0 }); T.zone = () => null; T.strip = () => [new Float32Array([-9e3, 0, -9e3, 9e3, 0, -9e3, 9e3, 0, 9e3, -9e3, 0, 9e3]), new Uint32Array([0, 2, 1, 0, 3, 2])];
const make = (body, v) => { const c = newCar(0, { body }, 0, true, false), r = new Race(T, [c]); r.live = true; r.put(c, { ...T.locate() }, 0, v); r.settle = c => r.read(c); r.pickups = () => {}; return [r, c]; };
const tilt = c => { const q = c.q; return [Math.asin(2 * (q.w * q.x - q.y * q.z)) * deg, Math.asin(2 * (q.x * q.y + q.w * q.z)) * deg]; };
const beta = c => Math.abs(Math.atan2(c.vx * Math.cos(c.h) - c.vz * Math.sin(c.h), c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h))) * deg;
for (const body of [14, 18, 19, 22, 23]) {
  let [r, c] = make(body, 0), t = 0; while (speed(c) < 27.8 && t < 15) { r.tick(H, { 0: { gas: 1 } }); t += H; } const t100 = t; while (speed(c) < 55.6 && t < 40) { r.tick(H, { 0: { gas: 1 } }); t += H; } const t200 = t; r.free();
  [r, c] = make(body, 27.8); let z = c.z, p = 0; while (speed(c) > .5) { r.tick(H, { 0: { brake: 1 } }); p = Math.max(p, tilt(c)[0]); } const stop = c.z - z; r.free();
  [r, c] = make(body, 30); for (let i = 0; i < 60; i++) r.tick(H, {}); const lift = 30 - speed(c); r.free();
  const turn = (v, inp, n = 150) => { const [r, c] = make(body, v); let b = 0, l = 0, roll = 0, h = c.h; for (let i = 0; i < n; i++) { const o = c.h; r.tick(H, { 0: typeof inp === 'function' ? inp(i) : inp }); let d = c.h - o; if (d > 3) d -= 6.283; if (d < -3) d += 6.283; b = Math.max(b, beta(c)); l = Math.max(l, Math.abs(d) / H * speed(c)); roll = Math.max(roll, Math.abs(tilt(c)[1])); } const s = `${(l / 9.81).toFixed(2)}g slide ${b.toFixed(0)}deg roll ${roll.toFixed(1)} end ${speed(c).toFixed(0)}`; r.free(); return s; };
  console.log(c.st.name.padEnd(12), `0-100 ${t100.toFixed(1)}s 0-200 ${t200.toFixed(1)}s | 100-0 ${stop.toFixed(0)}m dive ${p.toFixed(1)} | lifting off 1s -${(lift * 3.6).toFixed(0)}km/h`);
  for (const [n, v, i] of [['full steer+gas 15', 15, { steer: 1, gas: 1 }], ['full steer+gas 40', 40, { steer: 1, gas: 1 }], ['lift mid-corner 35', 35, i => ({ steer: .8, gas: i < 60 ? 1 : 0 })], ['brake in corner 40', 40, i => ({ steer: .8, brake: i > 40 ? 1 : 0, gas: i > 40 ? 0 : 1 })], ['flick 45', 45, i => ({ gas: 1, steer: i < 25 ? 1 : i < 55 ? -1 : 0 })], ['drift 28', 28, { gas: 1, steer: 1, drift: true }]]) console.log('   ', n.padEnd(20), turn(v, i));
}
