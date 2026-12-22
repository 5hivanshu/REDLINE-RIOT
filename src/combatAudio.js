// Sounds of Riot Mode and combat, made on the spot like everything else (no files). Loud ones are layered: machine, air, weight.
import { kit, setMood } from './audio.js';
const rnd = Math.random, cl = (v, a, b) => Math.min(b, Math.max(a, v)), vary = () => .94 + rnd() * .12;
const PITCH = { overdrive: 1.25, juggernaut: .62, phantom: 1.1, tempest: 1.4, inferno: .85, gravity: .7, chaos: 1.55 };
export function createCombatAudio() {
  let loops = null, beat = 0;
  const S = {
    energy: (k, v) => k.tone('triangle', 520 * vary(), 780 * vary(), .09, .07 * v),
    stage: (k, v, s) => { k.tone('sawtooth', 70 + s * 22, 120 + s * 48, .35, .16 * v); k.sweep('bandpass', 400 + s * 200, 1400 + s * 500, 2, .05, .3, .3 * v); k.tone('triangle', 330 * 1.26 ** s, 330 * 1.26 ** s, .16, .1 * v); },
    ready: (k, v) => { const t = k.ac.currentTime; [392, 587, 784].forEach((f, i) => { k.tone('sawtooth', f, f, .24, .1 * v, t + i * .09); k.tone('triangle', f * 2, f * 2, .3, .08 * v, t + i * .09); }); k.sweep('bandpass', 500, 3800, 3, .25, .3, .5 * v); },
    // ignition, unlock, hydraulics, turbine, lock
    transform: (k, v, a, T = 1) => { const t = k.ac.currentTime, p = PITCH[a] || 1; k.tone('square', 210 * p, 70, .07, .3 * v, t, k.fxW); k.sweep('highpass', 3000, 1200, .8, .001, .05, .9 * v, t); for (let i = 0; i < 5; i++) { const q = t + T * (.14 + i * .055 + rnd() * .02); k.sweep('bandpass', 2600 * vary(), 900, 5, .001, .05, .7 * v, q); k.tone('triangle', 900 * p * vary(), 420, .04, .12 * v, q, k.fxW); }
      k.sweep('bandpass', 420 * p, 1300 * p, 6, T * .18, T * .3, .8 * v, t + T * .24); k.tone('sawtooth', 58 * p, 190 * p, T * .5, .2 * v, t + T * .3, k.fxW); k.sweep('lowpass', 300, 5200, 1.2, T * .4, T * .5, .7 * v, t + T * .36); },
    lock: (k, v, a) => { const p = PITCH[a] || 1; k.tone('sine', 130 * p, 30, .55, 1.1 * v, undefined, k.fxW); k.sweep('bandpass', 1800, 300, 1.5, .001, .22, 1.3 * v); for (const f of [610, 987, 1490]) k.tone('triangle', f * p, f * p * .97, .35, .07 * v, undefined, k.fxW); k.sweep('lowpass', 2200, 120, .8, .01, .8, .8 * v); },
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
    play(name, v = 1, ...a) { const k = kit(); if (k && v > .03) S[name]?.(k, v, ...a); },
    /** Charging hum, turbines (yours and the closest rival's), and which layers the music has. m = { stage, riot, foe, crit, close, last, done } */
    frame(dt, m) {
      const k = kit(); if (!k) return; if (!loops) { const g = k.G(0, k.fxM), f = k.F('lowpass', 300, 6, g), o = k.O('sawtooth', 50, f), o2 = k.O('sawtooth', 50.7, f), tg = k.G(0, k.fxW), tf = k.F('bandpass', 900, 2.2, tg), wh = k.O('sine', 1800, k.G(.05, tg)); k.N(tf); loops = { g, f, o, o2, tg, tf, wh }; }
      const t = k.ac.currentTime, T = (p, v, s = .12) => p.setTargetAtTime(v, t, s), L = loops, ch = m.riot ? 0 : m.stage >= 2 ? (m.stage - 1) * .05 : 0; T(L.g.gain, ch); T(L.f.frequency, 180 + m.stage * 190 + Math.sin(t * (3 + m.stage * 2)) * 60); T(L.o.frequency, 40 + m.stage * 11); T(L.o2.frequency, 40.8 + m.stage * 11.2); const p = PITCH[m.arch] || 1, tv = Math.max(m.riot ? .5 : 0, m.foe * .4); T(L.tg.gain, tv); T(L.tf.frequency, (700 + (m.v || 0) * 16) * p); T(L.wh.frequency, (1500 + (m.v || 0) * 22) * p);
      if (m.crit && !m.done && (beat -= dt) <= 0) { beat = 1; S.alarm(k, .6); } setMood(m);
    },
    quiet() { const k = kit(); if (!k || !loops) return; for (const g of [loops.g, loops.tg]) g.gain.setTargetAtTime(0, k.ac.currentTime, .08); setMood({}); },
  };
}
