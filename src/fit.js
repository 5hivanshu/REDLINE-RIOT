/** The usual frame time of a stretch: the slowest twelfth is left out, since a single hitch (a shader, a sound) is not cured by a blurrier picture. More than that is the graphics chip falling behind, and counts. */
export const usual = a => { const s = [...a].sort((x, y) => x - y).slice(0, Math.ceil(a.length * 11 / 12)); return s.reduce((x, y) => x + y, 0) / s.length; };
const SMOOTH = 17.5; // ms a frame: 57 pictures a second or better counts as smooth
/** Finds the best picture this device can run smoothly. fit = { eco: 0..2 effects saved, k: sharpness, reach: (phones) how far scenery is drawn }. Feed it the average frame time of each short stretch; it returns true when fit changed.
 *  A cut that brings no speed is taken back: the device is then held at a fixed rate (battery saver), and a worse picture would gain nothing. */
export function makeTuner(fit, floor) {
  let was = null, up = null, good = 0, need = 14, failed = 0, kept = false, slow = 0, start = true, far = 'reach' in fit; // phones choke on scenery as often as on pixels, so the two cuts take turns
  return (ms, early) => {
    if (start && !early) { start = false; failed = 0; } // the countdown shows a different view: its failed tries say nothing about the race
    if (was) { const { ms: m, ...old } = was; was = null; if (ms > m * .93) { failed++; kept ||= !early && old.eco !== fit.eco; Object.assign(fit, old); return true; } }
    if (up) { const old = up; up = null; if (ms > SMOOTH) { Object.assign(fit, old); need *= 3; return true; } } // the better picture was too much: back, and wait three times as long before asking again
    if (ms < SMOOTH) { slow = 0; if (early || ++good < need || fit.k >= 1 && !(fit.reach < 1)) return false; good = 0; up = { ...fit }; if (fit.k < 1) fit.k = Math.min(1, fit.k / .92); else fit.reach = Math.min(1, fit.reach + .25); return true; } good = 0; // smooth for a good while: hand sharpness or scenery back, one step at a time
    if (failed > 2 || ++slow < (early ? 1 : 2)) return false; slow = 0; const now = { ms, ...fit };
    if (early && !failed && fit.eco < 2) fit.eco = ms > 21 ? 2 : fit.eco + 1; else if (!early && failed && !kept && fit.eco < 2) fit.eco = 2; else if (far && fit.reach > .5) { fit.reach -= .25; far = false; } else if (fit.k > floor * 1.06) { fit.k = Math.max(floor, fit.k * ('reach' in fit ? Math.max(.7, Math.min(.92, Math.sqrt(17 / ms))) : early ? .84 : Math.max(.8, Math.min(.92, Math.sqrt(17 / ms))))); /* big enough to be felt: a timid step drowns in the noise and would be taken back */ far = 'reach' in fit; } else if (fit.reach > .5) fit.reach -= .25; else if (!early && !kept && fit.eco < 2) fit.eco = 2; else return false; // effects go before the lights go out; mid-race only when less sharpness did not help or is used up
    was = now; return true;
  };
}
/** What is saved, in this order: distant scenery, weather in the air, small reflections, sparks and smoke; then soft shading and the last reflections; then sharpness down to the floor. (Measured on built-in graphics: those two cost 4.4 ms of 14, half the sharpness only 2.6.) The road, the cores, warnings and the displays are never on this list. */
export const CUTS = 4, SHARP = [1, .92, .85, .78, .72], ladder = floor => [...Array.from({ length: CUTS + 1 }, (_, i) => ({ cut: i, k: 1, eco: i >= 3 ? 1 : 0 })), ...SHARP.filter(k => k > floor).map(k => ({ cut: CUTS, k, eco: 2 })), { cut: CUTS, k: floor, eco: 2 }];
/** Automatic picture where the graphics chip can be timed. A screen that shows 60 pictures a second hides how close the chip is to too slow until it is, and then pictures drop in groups. So this keeps a tenth of its time free; more is not to be had, since a chip with time left slows itself down to save power.
 *  Feed it both times of each frame; it answers with what it changed, or ''. Sizes come from a short fixed list, so drawing buffers are rarely made again. */
export function makePilot(fit, floor, at = 0) {
  const L = ladder(floor); let g = [], c = [], step = Math.min(L.length - 1, at), rest = 0, calm = 0, need = 5, tried = false; const p80 = a => [...a].sort((x, y) => x - y)[a.length * .8 | 0], go = n => { step = Math.max(0, Math.min(L.length - 1, n)); Object.assign(fit, L[step]); rest = 20; g = []; c = []; };
  go(step); return {
    get step() { return step; }, get last() { return L.length - 1; }, /** 30 when even the plainest picture can't hold 60: an even 30 looks smoother than a ragged 40. */ cap: 0,
    frame(gpu, cpu, budget = 16.7) {
      if (rest > 0) { rest--; return ''; } c.push(cpu); if (gpu > 0) g.push(gpu); if (c.length < 60) return ''; const G = g.length > 8 ? p80(g) / (this.cap ? 33.3 : budget) : 0, C = p80(c) / (this.cap ? 33.3 : budget); g = []; c = [];
      if (G > .9 || C > .8) { calm = 0; if (tried) { need = Math.min(120, need * 2); tried = false; } const to = G > .9 ? step + (G > 1.25 ? 2 : 1) : Math.min(CUTS, step + 1); /* sharpness does nothing for a busy processor */ if (to > L.length - 1 && step === L.length - 1 && G > 1 && !this.cap) { this.cap = 30; rest = 60; return 'steady 30'; } if (to === step || step === L.length - 1) return ''; go(to); return 'plainer'; }
      if (this.cap && G && G < .45 && C < .45 && ++calm >= need) { this.cap = 0; calm = 0; tried = true; rest = 60; return 'full speed again'; } // whatever slowed the computer down is over; if not, the next try waits twice as long
      if (G && G < .6 && C < .6 && step > 0 && !(this.cap && G < .45 && C < .45) && ++calm >= need) { calm = 0; tried = true; go(step - 1); return 'finer'; } if (G >= .6) calm = 0; else if (tried && calm > 2) tried = false; return '';
    } };
}
/** How many pictures a second to aim for on a screen that can show hz. A 120 Hz screen fed 70 pictures shows some for 8 ms and some for 17: that looks like stutter. An even 60 does not. gpu = the chip's usual time for one picture. */
export const evenRate = (hz, gpu) => hz < 100 || gpu < 780 / hz ? 0 : hz / Math.ceil(hz / 72);
/** The screen's own rate, from the times between its calls. */
export const screenRate = gaps => { const s = gaps.filter(g => g > 3).sort((a, b) => a - b); return s.length < 20 ? 60 : Math.round(1000 / s[s.length * .15 | 0]); };
/** A slow spell yesterday must not blur today: each race starts one step better than the last one ended, and the countdown takes it back if that is too much. */
export const brighten = fit => { if (fit.k < 1) fit.k = Math.min(1, fit.k / .84); else if (fit.reach < 1) fit.reach += .25; else if (fit.eco && !('reach' in fit)) fit.eco--; else return false; return true; };

// Keep fractional cadence across refresh rates, discard debt after a stall.
export function nextFrameDue(now, due, cap) {
  if (!cap) return now;
  const interval = 1000 / cap;
  return (now - due >= interval ? now : due) + interval;
}
