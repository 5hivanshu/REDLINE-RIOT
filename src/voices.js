// What every car sounds like. No audio files: each engine is built from its cylinders firing down its own exhaust pipe. Pure maths, so tests can run it.
// kind, cylinders, firing order, idle rpm, redline, gears, exhaust resonances (Hz), ring (ms), rasp, whine, turbo, pops
const v = (kind, cyl, pat, idle, red, gears, res, ring, rasp, whine, turbo, pop, note) => ({ kind, cyl, pat, idle, red, gears, res, ring, rasp, whine, turbo, pop, note });
export const VOICES = [
  v('jet', 7, 'even', 2600, 9000, 1, [310, 620, 1240], 0, .25, 1, 0, .2, 'Star-drive hum'), // Andromeda
  v('gas', 16, 'even', 900, 7200, 7, [95, 260, 720], 9, .5, .1, 1, 1, 'Quad-turbo W16'), // Caldera
  v('gas', 6, 'even', 1300, 9200, 6, [240, 880, 1900], 5, .3, .35, .2, .5, 'Flat-six racer'), // Borealis
  v('jet', 11, 'even', 3000, 8000, 1, [180, 420, 2100], 0, .7, .6, 0, .2, 'Liquid turbine'), // Quicksilver
  v('ev', 6, 'even', 900, 12000, 1, [440, 1320, 2640], 0, .1, 1, 0, 0, 'Glitching motor'), // Phantom.exe
  v('gas', 8, 'even', 1200, 9000, 7, [210, 640, 1700], 5, .55, .2, .1, .8, 'Flat-plane V8'), // Neon Ronin
  v('gas', 5, 'even', 1000, 7600, 6, [150, 520, 1300], 8, .4, .15, .9, 1, 'Five-cylinder rally'), // Glacier
  v('gas', 6, 'even', 950, 8200, 6, [175, 560, 1500], 10, .15, .1, .8, .5, 'Silky straight-six turbo'), // Hanami
  v('gas', 12, 'even', 1000, 8800, 7, [130, 480, 1450], 8, .25, .1, 0, .6, 'Gold-plated V12'), // Midas Black
  v('gas', 3, 'even', 1100, 8600, 6, [260, 700, 1150], 12, .15, .3, .7, .3, 'Turbo triple'), // Koi Empress
  v('jet', 3, 'even', 1600, 6000, 1, [48, 96, 210], 0, .5, .4, 0, .4, 'Gravity drone'), // Event Horizon
  v('gas', 8, 'cross', 750, 6800, 6, [85, 210, 560], 14, .45, .55, .1, 1, 'Supercharged V8'), // Tempest
  v('gas', 12, 'even', 1100, 9600, 6, [330, 660, 990], 13, .05, .1, 0, .3, 'Organ-pipe V12'), // Cathedral
  v('gas', 4, 'boxer', 900, 7400, 6, [120, 340, 900], 11, .6, .1, 1, 1, 'Dirt boxer turbo'), // Sandstorm
  v('gas', 8, 'even', 1100, 8900, 7, [190, 760, 2050], 6, .35, .08, 0, .9, 'Screaming Italian V8'), // Vento GT
  v('gas', 8, 'even', 1000, 8300, 7, [140, 410, 1050], 7, .65, .2, 1, 1, 'Twin-turbo V8'), // Kestrel R
  v('gas', 12, 'even', 900, 7800, 5, [165, 390, 1250], 9, .5, .1, 0, .7, 'Eighties V12'), // Razor 80
  v('ev', 4, 'even', 700, 10000, 2, [220, 660, 1100], 0, .05, .8, 0, 0, 'Hybrid glide'), // Axiom One
  v('gas', 10, 'even', 1400, 9800, 6, [270, 950, 2300], 4, .4, .5, 0, .6, 'Le Mans V10'), // Nocturne 24
  v('gas', 4, 'even', 1100, 7800, 6, [160, 470, 1200], 9, .7, .45, 1, 1, 'Anti-lag rally four'), // Dune Fox
  v('gas', 12, 'even', 500, 4200, 4, [60, 150, 420], 18, .4, .3, .3, .5, 'Aero-engine V12'), // Saltflat 37
  v('gas', 4, 'even', 950, 8000, 5, [205, 590, 1650], 7, .5, .1, 0, .6, 'Individual-throttle four'), // Boxline M
  v('ev', 8, 'even', 600, 14000, 1, [330, 990, 3300], 0, .15, 1, 0, 0, 'Dual-motor EV'), // Volt S
  v('gas', 4, 'even', 1500, 13500, 6, [380, 1150, 2700], 4, .45, .2, 0, .5, 'Superbike four'), // Anything
  v('gas', 8, 'cross', 650, 6200, 5, [70, 170, 460], 17, .6, .05, 0, 1, 'Muscle V8'), // Sigma GT
  v('gas', 10, 'uneven', 850, 8500, 7, [115, 300, 820], 10, .7, .1, 0, .7, 'Growling V10'), // Sneaker Shark
  v('gas', 1, 'even', 700, 4800, 4, [145, 290, 480], 26, .1, .05, 0, .3, 'Plumbing thumper'), // Porcelain Throne
  v('gas', 2, 'even', 1800, 11000, 5, [520, 1040, 1560], 6, .25, .1, 0, .6, 'Two-stroke screamer'), // Banana
  v('jet', 9, 'even', 3200, 9500, 1, [520, 1700, 3400], 0, 1, .8, 0, .5, 'Twin jet turbines'), // Croc Airlines
  v('gas', 4, 'boxer', 700, 5000, 4, [105, 310, 640], 15, .2, .02, 0, .3, 'Chilled flat-four'), // Capybara
  v('gas', 1, 'even', 1400, 8200, 4, [300, 820, 2600], 10, .8, .2, 0, .2, 'Steaming scooter'), // Cappuccino
  v('gas', 3, 'uneven', 900, 7000, 5, [430, 860, 1290], 15, .1, .1, .2, .5, 'Kazoo triple'), // Mega Duck
  v('gas', 2, 'twin', 600, 5200, 5, [75, 190, 330], 22, .3, .02, 0, .3, 'Purring V-twin'), // Cat Loaf
  v('gas', 8, 'cross', 850, 7400, 4, [100, 280, 1100], 11, .8, .2, 0, 1, 'Open-header hot rod'), // Glizzy
  v('gas', 6, 'even', 420, 3000, 6, [45, 110, 260], 28, .55, .25, 1, .6, 'Giant stone diesel'), // Moai
  v('ev', 2, 'even', 500, 6000, 1, [100, 200, 700], 0, .7, .4, 0, .3, 'Buzzing coil'), // Toaster
];
const rng = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
/** When each cylinder fires (share of one cycle) and how hard. Uneven gaps are what make a V8 burble and a V-twin thump. */
export function firing(n, pat) {
  return Array.from({ length: n }, (_, i) => ({
    even: [i / n, 1], cross: [i / n + (i % 4 === 1 ? .022 : i % 4 === 2 ? -.018 : 0), [1, .55, .9, .4, .8, 1, .5, .7][i % 8]],
    boxer: [i / n + (i % 2 ? .035 : 0), i % 2 ? .62 : 1], twin: [i ? .4375 : 0, i ? .8 : 1], uneven: [i / n + (i % 2 ? .3 / n : 0), i % 2 ? .75 : 1],
  }[pat]));
}
/** A seamless loop of the engine at a steady rpm. */
export function renderEngine(V, rpm, sr, seed = 1) {
  const rand = rng(seed * 7919 + 13), cycles = Math.max(8, Math.round(rpm / 60 * .2) * 2), n = Math.round(sr * 120 / rpm * cycles), out = new Float32Array(n), W = 2 * Math.PI;
  if (V.kind === 'gas') {
    const cylAmp = Array.from({ length: V.cyl }, () => .85 + rand() * .3), tau = V.ring / 1000 * sr, len = Math.min(n, Math.ceil(tau * 5));
    for (let c = 0; c < cycles; c++) firing(V.cyl, V.pat).forEach(([at, amp], i) => {
      const s0 = Math.round((c + at + (rand() - .5) * .006) / cycles * n) + n, a = amp * cylAmp[i] * (.9 + rand() * .2); let lp = 0;
      for (let t = 0; t < len; t++) { const e = Math.exp(-t / tau), k = t / sr * W; lp += (rand() * 2 - 1 - lp) * .45; out[(s0 + t) % n] += a * (e * (Math.sin(k * V.res[0]) + .6 * Math.sin(k * V.res[1]) * e + .4 * Math.sin(k * V.res[2]) * e * e) + V.rasp * lp * 1.6 * e * e * e); }
    });
  } else {
    // Motors and turbines: whole numbers of waves per loop, so the loop has no click.
    const add = (hz, amp) => { const k = Math.max(1, Math.round(hz * n / sr)) * W / n, p = rand() * W; for (let t = 0; t < n; t++) out[t] += amp * Math.sin(k * t + p); }, f = rpm / 60 * V.cyl / (V.kind === 'ev' ? 2 : 6);
    [[1, 1], [2, .5], [3, .32], [5, .2], [8, .16 * V.whine]].forEach(([h, a]) => add(f * h, a)); add(f * 1.012, .6); V.res.forEach((r, i) => add(r, .35 / (i + 1)));
    if (V.kind === 'jet' || V.rasp > .3) for (let i = 0; i < 70; i++) { const r = V.res[i % 3]; add(r * (.5 + rand() * 1.3), V.rasp * .16); }
  }
  let e = 0; for (const x of out) e += x * x; const g = .3 / Math.sqrt(e / n || 1); for (let i = 0; i < n; i++) out[i] = Math.tanh(out[i] * g * 1.8) * .6; return out;
}
/** Gearbox and revs for one car. Returns 'up', 'down' or 'lift' when something worth hearing happens. */
export function spin(s, V, speed, top, gas, dt, free) {
  s.gear ??= 0; s.rev ??= V.idle / V.red; s.wait = Math.max(0, (s.wait || 0) - dt); const topOf = g => top * ((g + 1) / V.gears) ** .78; let ev = null;
  if (!s.wait) { if (s.gear < V.gears - 1 && speed > topOf(s.gear) * .97) { s.gear++; s.wait = .22; ev = 'up'; } else if (s.gear > 0 && speed < topOf(s.gear - 1) * .7) { s.gear--; s.wait = .16; ev = 'down'; } }
  const idle = V.idle / V.red, want = free ? (gas ? .93 + Math.random() * .07 : idle) : Math.min(1.05, Math.max(idle, speed / topOf(s.gear), gas && !s.gear ? .42 : 0));
  s.rev += (want - s.rev) * (1 - Math.exp(-(free ? gas ? 5 : 3 : 14) * dt)); if (!ev && s.gas && !gas && s.rev > .55) ev = 'lift'; s.gas = gas; return ev;
}
