// One voice for each skill: how it starts, how it lands and how it ends. Made on the spot, no files.
import { kit } from './audio.js';
const rnd = Math.random, { min } = Math;
/** k = tools, v = loudness, t = now. No two start alike: the ear should know what is coming without looking. */
const START = {
  surge: (k, v, t) => { k.sweep('bandpass', 300, 2600, 3, .16, .1, .7 * v, t); k.tone('sawtooth', 90, 640, .34, .13 * v, t); k.sweep('lowpass', 900, 5200, 1, .03, .7, .9 * v, t + .16); k.tone('sine', 130, 40, .4, .8 * v, t + .16, k.fxW); }, // turbine, then ignition
  missile: (k, v, t) => { k.tone('square', 260, 180, .05, .14 * v, t, k.fxW); k.sweep('bandpass', 2400, 900, 6, .001, .06, .8 * v, t); k.sweep('bandpass', 700, 2600, 1.2, .02, .9, .9 * v, t + .07); k.tone('sawtooth', 210, 1100, .5, .1 * v, t + .07); }, // hatch, then rocket
  shield: (k, v, t) => { for (let i = 0; i < 6; i++) k.tone('sine', 330 * 1.189 ** i, 330 * 1.189 ** i * 1.01, .5 - i * .05, .075 * v, t + i * .045); k.sweep('bandpass', 900, 3600, 5, .2, .35, .3 * v, t); }, // cell after cell
  shock: (k, v, t) => { k.sweep('lowpass', 120, 700, 2, .12, .04, .9 * v, t); k.tone('sine', 110, 24, 1, 1.1 * v, t + .1, k.fxW); k.sweep('lowpass', 1500, 80, .8, .004, .8, 1.2 * v, t + .1); },
  oil: (k, v, t) => { k.tone('square', 170, 120, .05, .1 * v, t, k.fxW); for (let i = 0; i < 6; i++) k.tone('sine', 420 - i * 30 + rnd() * 60, 150, .1, .16 * v, t + .06 + i * .055); k.sweep('lowpass', 900, 300, 2, .05, .4, .6 * v, t + .05); }, // glug, glug
  grapple: (k, v, t) => { k.sweep('highpass', 2200, 900, 1, .001, .05, .9 * v, t); k.tone('triangle', 1600, 500, .22, .16 * v, t); for (let i = 0; i < 12; i++) k.sweep('bandpass', 1500 + i * 60, 1100, 7, .001, .022, .42 * v, t + .22 + i * .075); }, // shot, then the reel
  ghost: (k, v, t) => { for (const f of [392, 523, 784]) k.tone('sine', f * 1.5, f * .75, .75, .08 * v, t); k.sweep('highpass', 7000, 1500, 1, .3, .4, .4 * v, t); },
  repair: (k, v, t) => { for (let i = 0; i < 4; i++) { k.sweep('bandpass', 2300, 1500, 8, .001, .03, .6 * v, t + i * .08); k.tone('sine', [523, 659, 784, 1047][i], [523, 659, 784, 1047][i], .3, .11 * v, t + i * .08); } },
  leap: (k, v, t) => { k.tone('triangle', 190, 95, .09, .3 * v, t, k.fxW); k.tone('triangle', 220, 980, .32, .2 * v, t + .06); k.sweep('lowpass', 500, 2800, 1, .02, .35, .8 * v, t + .06); }, // spring down, spring up
  emp: (k, v, t) => { k.tone('sawtooth', 220, 1900, .16, .09 * v, t); for (let i = 0; i < 8; i++) k.sweep('highpass', 3000 + rnd() * 3500, 1600, 1, .001, .035, .7 * v, t + .12 + i * .035 * rnd() * 2); k.tone('square', 1700, 45, .55, .12 * v, t + .15); },
  warp: (k, v, t) => { k.tone('sine', 180, 2600, .3, .2 * v, t); k.sweep('highpass', 2500, 7000, 1, .25, .05, .5 * v, t); k.tone('sine', 90, 40, .35, .8 * v, t + .3, k.fxW); },
  rail: (k, v, t) => { for (const f of [740, 1110]) k.tone('triangle', f, f * 1.004, .7, .08 * v, t + .05); k.sweep('bandpass', 5200, 3000, 6, .02, .5, .5 * v, t); k.tone('square', 130, 90, .07, .2 * v, t, k.fxW); }, // steel on steel
  titan: (k, v, t) => { for (const q of [0, .13, .28]) k.tone('sine', 95 - q * 90, 32, .3, .9 * v, t + q, k.fxW); k.tone('sawtooth', 48, 74, .7, .2 * v, t, k.fxW); k.sweep('lowpass', 300, 1200, 2, .3, .3, .8 * v, t); },
  well: (k, v, t) => { k.tone('sine', 300, 34, 1.1, .7 * v, t, k.fxW); k.tone('sine', 306, 35, 1.1, .4 * v, t, k.fxW); k.sweep('bandpass', 2600, 160, 4, .7, .2, .6 * v, t); },
  blaze: (k, v, t) => { k.sweep('lowpass', 250, 2300, 1, .1, .8, 1.2 * v, t); for (let i = 0; i < 7; i++) k.sweep('bandpass', 1300 + rnd() * 1500, 600, 4, .001, .04, .45 * v, t + .1 + rnd() * .7); k.tone('sine', 95, 45, .4, .7 * v, t, k.fxW); },
};
const END = {
  surge: (k, v, t) => { k.sweep('lowpass', 2600, 200, 1, .02, .6, .45 * v, t); k.tone('sawtooth', 420, 80, .5, .06 * v, t); }, shield: (k, v, t) => { for (let i = 0; i < 5; i++) k.tone('sine', 990 / 1.189 ** i, 960 / 1.189 ** i, .2, .06 * v, t + i * .05); },
  ghost: (k, v, t) => { k.tone('sine', 392, 784, .3, .1 * v, t); k.tone('sine', 1175, 1175, .22, .07 * v, t + .2); }, grapple: (k, v, t) => { k.sweep('bandpass', 2600, 700, 5, .001, .09, .8 * v, t); k.tone('triangle', 900, 260, .16, .12 * v, t); }, emp: (k, v, t) => { k.tone('square', 60, 240, .3, .1 * v, t); k.tone('sine', 660, 990, .16, .1 * v, t + .22); },
};
const HIT = {
  shock: (k, v, t) => { k.tone('sine', 120, 30, .4, 1 * v, t, k.fxW); k.sweep('lowpass', 1000, 120, 1, .003, .25, 1.1 * v, t); }, emp: (k, v, t) => { k.tone('square', 900, 40, .4, .12 * v, t); for (let i = 0; i < 5; i++) k.sweep('highpass', 5200, 2200, 1, .001, .03, .6 * v, t + rnd() * .25); },
  oil: (k, v, t) => { k.sweep('bandpass', 1500, 500, 2, .02, .5, .8 * v, t); k.tone('sawtooth', 700, 210, .5, .08 * v, t); },
};
const say = (T, k, v) => { const q = kit(); if (q && v > .03 && T[k]) T[k](q, min(1, v), q.ac.currentTime); };
export const VOICED = Object.keys(START), starts = (k, v = 1) => say(START, k, v), ends = (k, v = 1) => say(END, k, v), hits = (k, v = 1) => say(HIT, k, v);
/** A missile is on its way to you: beeps that come closer together. left = seconds until it is here. */
let beepAt = 0; export function incoming(left) { const q = kit(); if (!q || q.ac.currentTime < beepAt) return; beepAt = q.ac.currentTime + Math.max(.09, min(.5, left * .16)); q.tone('square', 1180, 1120, .05, .13); q.tone('sine', 590, 560, .05, .16); }
