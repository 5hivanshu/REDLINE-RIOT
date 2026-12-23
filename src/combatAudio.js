// Sounds of Riot Mode and combat, made on the spot like everything else (no files). Loud ones are layered: machine, air, weight.
import { dip, kit, kitT, setMood } from './audio.js';
const rnd = Math.random, { min } = Math, cl = (v, a, b) => Math.min(b, Math.max(a, v)), vary = () => .94 + rnd() * .12;
const PITCH = { overdrive: 1.25, juggernaut: .62, phantom: 1.1, tempest: 1.4, inferno: .85, gravity: .7, chaos: 1.55 };
const pitchOf = p => (PITCH[p.arch] || 1) * (.86 + [...p.ult].reduce((s, c) => s * 7 + c.charCodeAt(0) & 255, 3) / 255 * .3); // every car a little higher or lower than its relatives
/** What each archetype sounds like while it builds: t = start, d = seconds until everything is locked. */
const VOICE = {
  overdrive: (k, v, p, t, d) => { k.sweep('bandpass', 700 * p, 5200 * p, 7, d * .7, d * .25, .7 * v, t); k.tone('sawtooth', 70 * p, 300 * p, d, .16 * v, t, k.fxW); },
  juggernaut: (k, v, p, t, d) => { for (const q of [.2, .45, .7]) { k.sweep('lowpass', 260, 900, 4, d * .1, d * .12, 1.1 * v, t + d * q); k.tone('square', 62 * p, 78 * p, d * .18, .13 * v, t + d * q, k.fxW); } k.tone('sine', 48, 34, d, .6 * v, t, k.fxW); },
  phantom: (k, v, p, t, d) => { for (const [i, f] of [523, 659, 988, 1318].entries()) k.tone('sine', f * p, f * p * .5, d * (.9 - i * .12), .075 * v, t + d * i * .1, k.fxW); k.sweep('highpass', 6000, 1800, 1, d * .8, .08, .35 * v, t); },
  tempest: (k, v, p, t, d) => { k.tone('sawtooth', 50, 100, d, .18 * v, t, k.fxW); for (let i = 0; i < 9; i++) k.sweep('highpass', 3200 + rnd() * 3000, 1500, 1, .001, .03 + rnd() * .03, .7 * v, t + d * (i + rnd()) / 9); k.tone('square', 990 * p, 1980 * p, d * .5, .035 * v, t + d * .5, k.fxW); },
  inferno: (k, v, p, t, d) => { k.sweep('lowpass', 180, 1900, 1, d * .8, .3, 1.2 * v, t); k.sweep('bandpass', 380 * p, 760 * p, 2, d * .5, d * .4, .6 * v, t); for (let i = 0; i < 6; i++) k.sweep('bandpass', 1400 + rnd() * 1500, 500, 4, .001, .04, .4 * v, t + d * (.2 + rnd() * .75)); },
  gravity: (k, v, p, t, d) => { k.tone('sine', 160 * p, 32, d, .7 * v, t, k.fxW); k.tone('sine', 163 * p, 33, d, .4 * v, t, k.fxW); k.tone('triangle', 330 * p, 660 * p, d, .05 * v, t, k.fxW); k.sweep('bandpass', 2400, 200, 5, d * .6, d * .3, .5 * v, t); },
  chaos: (k, v, p, t, d) => { for (let i = 0; i < 6; i++) { const f = [220, 330, 262, 440, 196, 523][i] * p; k.tone(i % 2 ? 'square' : 'triangle', f, f * (i % 3 ? 2 : .5), .12, .09 * v, t + d * (i + .3) / 6, k.fxW); } k.tone('sine', 90, 340, d * .3, .2 * v, t + d * .6, k.fxW); },
};
/** A few notes that belong to each archetype, played when the machine locks: wave, lowest note, steps, seconds a note, how long each rings. */
export const THEME = {
  overdrive: ['sawtooth', 110, [0, 7, 12, 19, 24], .085, .5], juggernaut: ['square', 55, [0, 0, 3, -2, 0], .17, .35], phantom: ['sine', 440, [0, 5, 10, 17], .17, 1.1], tempest: ['square', 330, [0, 12, 3, 15, 7, 19], .06, .14],
  inferno: ['sawtooth', 82, [0, 1, 4, 0, -1], .13, .4], gravity: ['triangle', 196, [12, 7, 0, -12], .23, 1.2], chaos: ['triangle', 262, [0, 4, -1, 6, 11], .1, .16],
};
const FOR = new Set(['transform', 'lock', 'theme', 'over', 'stage', 'ready']); // what the transformation volume is for
export function createCombatAudio() {
  let loops = null, beat = 0, busy = [];
  const S = {
    energy: (k, v) => k.tone('triangle', 520 * vary(), 780 * vary(), .09, .07 * v),
    stage: (k, v, s) => { k.tone('sawtooth', 70 + s * 22, 120 + s * 48, .35, .16 * v); k.sweep('bandpass', 400 + s * 200, 1400 + s * 500, 2, .05, .3, .3 * v); k.tone('triangle', 330 * 1.26 ** s, 330 * 1.26 ** s, .16, .1 * v); },
    ready: (k, v) => { const t = k.ac.currentTime; [392, 587, 784].forEach((f, i) => { k.tone('sawtooth', f, f, .24, .1 * v, t + i * .09); k.tone('triangle', f * 2, f * 2, .3, .08 * v, t + i * .09); }); k.sweep('bandpass', 500, 3800, 3, .25, .3, .5 * v); },
    /** p = the car's profile, all = seconds of the whole transformation, lock = share of it until locked, cues = [share, kind] of every panel and part that seats itself. */
    transform: (k, v, p, all, lock, cues, film) => { const W = film || (q => all * q); // film: share of the transformation -> second, when it is told more slowly
      const t = k.ac.currentTime, f = pitchOf(p), d = W(lock); busy = busy.filter(q => q > t); const crowd = busy.length; busy.push(t + d); if (crowd > 2) return; v *= [1, .6, .4][crowd]; // six at once stay a fight, not a wall of noise
      dip(1 - .55 * min(1, v), W(1)); k.tone('square', 210 * f, 70, .07, .3 * v, t, k.fxW); k.sweep('highpass', 3000, 1200, .8, .001, .05, .9 * v, t); for (const q of [.03, .07]) k.sweep('highpass', 5200, 2600, 1, .001, .02, .5 * v, t + q); // spark
      k.sweep('bandpass', 420 * f, 1500 * f, 4, W(.2) - W(.08), all * .05, .7 * v, t + W(.08)); VOICE[p.arch]?.(k, v * .8, f, t + W(.14), d - W(.14)); // pressure, then the machine's own voice
      let was = -1, n = 0, m = 0; const on = q => W(.14 + q * (lock - .14)); for (const [q, kind, from] of cues) { const at = on(q);
        if (from !== undefined && kind && m < (film ? 7 : crowd ? 1 : 3) && (m === 0 || q - was > .02)) { m++; const a = on(from), l = at - a; k.tone('sawtooth', 150 * f * (1 + m * .12), 260 * f * (1 + m * .12), l, .035 * v, t + a, k.fxW); k.sweep('bandpass', 700 * f, 1500 * f, 9, l * .7, l * .3, .28 * v, t + a); if (kind === 1) k.sweep('highpass', 5200, 2400, .8, .01, .22, .3 * v, t + at); } // servo and oil while it travels, air when it stops
        if (at - was < .045 || n++ > (film ? 30 : crowd ? 5 : 13)) continue; was = at; const g = v * (.75 + rnd() * .3); // each clank belongs to something you can see seat itself
        if (kind === 0) { k.sweep('bandpass', 2600 * vary(), 900, 5, .001, .05, .7 * g, t + at); k.tone('triangle', 900 * f * vary(), 420, .04, .12 * g, t + at, k.fxW); } else if (kind === 1) { k.tone('sine', 150 * f, 55, .14, .5 * g, t + at, k.fxW); k.sweep('bandpass', 1300 * vary(), 500, 3, .001, .09, .8 * g, t + at); } else { k.tone('triangle', 1250 * f * vary(), 900, .06, .1 * g, t + at, k.fxW); k.sweep('bandpass', 3400 * vary(), 1800, 7, .001, .03, .6 * g, t + at); } }
    },
    lock: (k, v, a) => { const p = PITCH[a] || 1; k.tone('sine', 130 * p, 30, .55, 1.1 * v, undefined, k.fxW); k.sweep('bandpass', 1800, 300, 1.5, .001, .22, 1.3 * v); for (const f of [610, 987, 1490]) k.tone('triangle', f * p, f * p * .97, .35, .07 * v, undefined, k.fxW); k.sweep('lowpass', 2200, 120, .8, .01, .8, .8 * v); },
    theme: (k, v, a) => { const [w, f, l, d, r] = THEME[a], t = k.ac.currentTime; l.forEach((n, i) => { const hz = f * 2 ** (n / 12); k.tone(w, hz, hz, r, (w === 'sine' || w === 'triangle' ? .2 : .085) * v, t + i * d); k.tone('triangle', hz * 2.003, hz * 2, r * .8, .05 * v, t + i * d); }); if (a === 'chaos') k.tone('sine', 900, 1500, .16, .1 * v, t + .62); },
    over: (k, v) => { k.sweep('lowpass', 3600, 160, 1.5, .02, .8, .7 * v); k.tone('sawtooth', 220, 46, .8, .16 * v, undefined, k.fxW); for (const q of [.12, .22, .36, .5]) k.sweep('bandpass', 1900 * vary(), 700, 5, .001, .05, .5 * v, k.ac.currentTime + q); },
    warn: (k, v) => { k.tone('square', 620, 620, .07, .1 * v); k.tone('square', 620, 620, .07, .1 * v, k.ac.currentTime + .13); },
    armor: (k, v) => { for (const f of [240, 387, 611, 1033]) k.tone('triangle', f * vary(), f * .96, .5, .12 * v, undefined, k.fxW); k.sweep('bandpass', 1500, 300, 2, .001, .2, 1.1 * v); k.tone('sine', 90, 30, .3, .8 * v, undefined, k.fxW); },
    metal: (k, v) => { for (let i = 0; i < 4; i++) { const q = k.ac.currentTime + i * .05 + rnd() * .1; k.sweep('bandpass', 1500 + rnd() * 2500, 800, 9, .001, .09, .6 * v, q); k.tone('triangle', 500 + rnd() * 900, 400, .12, .06 * v, q, k.fxW); } },
    scrap: (k, v) => k.sweep('bandpass', 1200 + rnd() * 2200, 700, 8, .001, .06, .45 * v),
    takedown: (k, v) => { const t = k.ac.currentTime; k.tone('sine', 110, 36, .5, .9 * v, t); [294, 440, 587].forEach(f => k.tone('sawtooth', f, f, .32, .09 * v, t + .05)); k.sweep('highpass', 4000, 1500, .7, .002, .25, .5 * v, t); },
    revenge: (k, v) => { const t = k.ac.currentTime; [220, 277, 330, 440, 554].forEach((f, i) => k.tone('sawtooth', f, f, .3, .09 * v, t + i * .06)); k.tone('sine', 82, 41, .9, .9 * v, t); },
    alarm: (k, v) => { k.tone('sine', 58, 40, .16, .5 * v); k.tone('sine', 52, 36, .16, .4 * v, k.ac.currentTime + .2); },
  };
  return {
    play(name, v = 1, ...a) { const k = FOR.has(name) ? kitT() : kit(); if (k && v > .03) S[name]?.(k, v, ...a); },
    /** Charging hum, turbines (yours and the closest rival's), and which layers the music has. m = { stage, riot, foe, crit, close, last, done } */
    frame(dt, m) {
      const k = kit(); if (!k) return; if (!loops) { const g = k.G(0, k.fxM), f = k.F('lowpass', 300, 6, g), o = k.O('sawtooth', 50, f), o2 = k.O('sawtooth', 50.7, f), tg = k.G(0, k.fxW), tf = k.F('bandpass', 900, 2.2, tg), wh = k.O('sine', 1800, k.G(.05, tg)); k.N(tf); loops = { g, f, o, o2, tg, tf, wh }; }
      const t = k.ac.currentTime, T = (p, v, s = .12) => p.setTargetAtTime(v, t, s), L = loops, ch = m.riot ? 0 : m.stage >= 2 ? (m.stage - 1) * .05 : 0; T(L.g.gain, ch); T(L.f.frequency, 180 + m.stage * 190 + Math.sin(t * (3 + m.stage * 2)) * 60); T(L.o.frequency, 40 + m.stage * 11); T(L.o2.frequency, 40.8 + m.stage * 11.2); const p = PITCH[m.arch] || 1, tv = Math.max(m.riot ? .5 : 0, m.foe * .4); T(L.tg.gain, tv); T(L.tf.frequency, (700 + (m.v || 0) * 16) * p); T(L.wh.frequency, (1500 + (m.v || 0) * 22) * p);
      if (m.crit && !m.done && (beat -= dt) <= 0) { beat = 1; S.alarm(k, .6); } setMood(m);
    },
    quiet() { const k = kit(); if (!k || !loops) return; for (const g of [loops.g, loops.tg]) g.gain.setTargetAtTime(0, k.ac.currentTime, .08); setMood({}); },
  };
}
