// The weather and the hour of a race. Plain numbers only: the same place, choice, turn and race time give the same sky on every machine, so nothing has to be sent.
const { sin, max, min, floor, abs } = Math, sst = (x, a, b) => { const k = min(1, max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
/** rain, snow, dust, fog 0..1 = how much is in the air; dark = how much sun is lost; wet = water on the road; grip multiplies the tyres of everyone; drag = m/s² lost in sand; wind in m/s² on top of the map's own; bolt = lightning. */
const W = (n, o = {}) => ({ n, rain: 0, snow: 0, dust: 0, fog: 0, dark: 0, wet: 0, grip: 1, drag: 0, wind: 0, bolt: 0, ...o });
export const WEATHER = {
  clear: W('Clear'), wind: W('Windy', { dust: .12, wind: 1.6 }), overcast: W('Overcast', { dark: .62, fog: .1 }),
  rain: W('Light rain', { rain: .4, dark: .6, wet: .55, fog: .18, grip: .95 }), heavy: W('Heavy rain', { rain: .85, dark: .78, wet: .95, fog: .36, grip: .89, wind: .6 }), storm: W('Thunderstorm', { rain: 1, dark: .88, wet: 1, fog: .4, grip: .87, wind: 1.2, bolt: 1 }),
  fog: W('Fog', { fog: .8, dark: .45, wet: .12, grip: .98 }), snow: W('Snowfall', { snow: .5, dark: .45, fog: .25, grip: .92 }), blizzard: W('Blizzard', { snow: 1, dark: .86, fog: .62, grip: .86, wind: 1.4 }), dust: W('Dust storm', { dust: 1, dark: .5, fog: .55, grip: .93, drag: .5, wind: 1.8 }),
};
/** What can happen where. */
export const SKIES = { coast: ['clear', 'overcast', 'rain', 'heavy'], canyon: ['clear', 'wind', 'dust'], frost: ['clear', 'snow', 'fog', 'blizzard'], harbor: ['clear', 'rain', 'heavy', 'storm'], bay: ['clear', 'fog', 'rain', 'overcast'], shinra: ['clear', 'rain', 'heavy', 'storm'], cloud: ['clear', 'fog', 'rain', 'storm'], solar: ['clear', 'wind', 'dust'] };
/** Everything a player can pick; 'map' = the map as it is, 'random' = something that suits the map, coming on during the race. */
export const SKY_CHOICES = ['map', 'random', ...Object.keys(WEATHER)];

/** el = height of the sun in degrees (0 = the map's own), sun = strength, amb = light from the sky, sky = brightness of the sky itself, tint = colour of sun and air, dark = lamps on. */
const H = (n, o) => ({ n, el: 0, sun: 1, amb: 1, sky: 1, exp: 1, tint: [1, 1, 1], air: [1, 1, 1], dark: 0, ...o });
export const HOURS = {
  map: H('As the map is', {}), dawn: H('Dawn', { el: 6, sun: .5, amb: .72, sky: .62, tint: [1.08, .82, .78], air: [1.02, .86, .92], dark: .4 }), morning: H('Morning', { el: 27, sun: .85, amb: 1.05, exp: .95, tint: [1, 1.06, 1.16], air: [.95, 1, 1.08] }), afternoon: H('Afternoon', { el: 47, sun: .8, amb: 1.08, exp: .92, tint: [1, 1.12, 1.34], air: [.92, 1, 1.12] }),
  golden: H('Golden hour', { el: 11, sun: 1.02, amb: .92, sky: .95, tint: [1.06, .94, .78], air: [1.1, .96, .82] }), sunset: H('Sunset', { el: 4.5, sun: .62, amb: .62, sky: .62, tint: [1.15, .7, .56], air: [1.12, .76, .7], dark: .5 }), blue: H('Blue hour', { el: 3, sun: .13, amb: .46, sky: .26, exp: 1.08, tint: [.62, .78, 1.3], air: [.42, .52, .82], dark: 1 }), night: H('Night', { el: 38, sun: .13, amb: .27, sky: .07, exp: 1.15, tint: [.6, .78, 1.4], air: [.12, .16, .3], dark: 1 }),
};
const DAY = ['map', 'dawn', 'morning', 'afternoon', 'golden', 'sunset', 'blue', 'night'], NEXT = { dawn: 'morning', morning: 'afternoon', afternoon: 'golden', golden: 'sunset', sunset: 'blue', blue: 'night', night: 'dawn' };
/** Maps that are built as night stay night. */
export const hoursOf = id => ['harbor', 'neon', 'shinra'].includes(id) ? ['map', 'blue', 'night'] : id === 'pit' ? ['map'] : DAY;
export const HOUR_CHOICES = [...DAY, 'flow'];
export const blend = (a, b, k) => { const o = {}; for (const q in a) o[q] = Array.isArray(a[q]) ? a[q].map((v, i) => v + (b[q][i] - v) * k) : typeof a[q] === 'number' ? a[q] + (b[q] - a[q]) * k : k < .5 ? a[q] : b[q]; return o; };

/** The sky of one race. id = map, sky and hour = what was chosen, n = a number everyone in the match shares. */
export function makeSky(id, { sky = 'map', hour = 'map' } = {}, n = 0) {
  const list = SKIES[id] || ['clear'], open = !SKIES[id]; let to = open || sky === 'map' ? 'clear' : sky === 'random' ? list[1 + abs(n * 7 + id.length * 3) % (list.length - 1)] : list.includes(sky) ? sky : 'clear';
  const A = WEATHER[to].rain > .5 ? WEATHER.rain : WEATHER[to].snow > .6 ? WEATHER.snow : to === 'dust' ? WEATHER.wind : WEATHER.clear, B = WEATHER[to], hs = hoursOf(id), flow = hour === 'flow' && hs.includes('golden'), h0 = flow ? 'golden' : hs.includes(hour) ? hour : 'map', from = 18, till = 62, out = { ...B }, o2 = { ...HOURS[h0] }; let lastT = -9, lastH = -99;
  /** Random weather comes on; chosen weather is there from the start and only swells a little. */
  const early = sky !== 'random';
  return {
    id, to, hour: h0, flow, plain: to === 'clear' && h0 === 'map' && !flow, name: B.n,
    /** What to call the conditions in a list of records; '' for the map as it is. */ key: to === 'clear' ? '' : to,
    at(t) { if (abs(t - lastT) < .1) return out; lastT = t; const k = early ? 1 : sst(t, from, till), breathe = 1 + .08 * sin(t * .11 + n); for (const q in B) if (typeof B[q] === 'number') out[q] = A === B ? B[q] : A[q] + (B[q] - A[q]) * k; if (B !== WEATHER.clear) for (const q of ['rain', 'snow', 'dust', 'fog']) out[q] = min(1, out[q] * breathe); return out; },
    light(t) { if (!flow) return o2; if (abs(t - lastH) < .25) return out.h; lastH = t; const k = min(1.98, max(0, t) / 110), a = k < 1 ? 'golden' : NEXT.golden; return out.h = blend(HOURS[a], HOURS[NEXT[a]], sst(k % 1, 0, 1)); },
    /** 0..1: lightning now. Two quick flashes, then long nothing. */
    bolt(t) { const w = out.bolt; if (!w) return 0; const s = 11, i = floor(t / s), at = 2 + 7 * abs(sin(i * 12.9898 + n) * 43758.5 % 1), d = t - i * s - at; return d < 0 || d > .55 ? 0 : w * max(0, d < .12 ? 1 - d * 5 : d < .2 ? 0 : 1 - (d - .2) * 2.9); },
  };
}
