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
/** A slow spell yesterday must not blur today: each race starts one step better than the last one ended, and the countdown takes it back if that is too much. */
export const brighten = fit => { if (fit.k < 1) fit.k = Math.min(1, fit.k / .84); else if (fit.reach < 1) fit.reach += .25; else if (fit.eco && !('reach' in fit)) fit.eco--; else return false; return true; };
