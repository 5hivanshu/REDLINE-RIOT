/** Finds the best picture this device can run smoothly. fit = { eco: 0..2 effects saved, k: sharpness, reach: (phones) how far scenery is drawn }. Feed it the average frame time of each short stretch; it returns true when fit changed.
 *  A cut that brings no speed is taken back: the device is then held at a fixed rate (battery saver), and a worse picture would gain nothing. */
export function makeTuner(fit, floor) {
  let was = null, failed = 0, kept = false, slow = 0, far = 'reach' in fit; // phones choke on scenery as often as on pixels, so the two cuts take turns
  return (ms, early) => {
    if (was) { const { ms: m, ...old } = was; was = null; if (ms > m * .93) { failed++; kept ||= !early && old.eco !== fit.eco; Object.assign(fit, old); return true; } }
    if (ms < 18.4) { slow = 0; return false; } if (failed > 2 || ++slow < (early ? 1 : 'reach' in fit ? 2 : 3)) return false; slow = 0; const now = { ms, ...fit };
    if (early && !failed && fit.eco < 2) fit.eco = ms > 28 ? 2 : fit.eco + 1; else if (!early && failed && !kept && fit.eco < 2) fit.eco = 2; else if (far && fit.reach > .5) { fit.reach -= .25; far = false; } else if (fit.k > floor * 1.01) { fit.k = Math.max(floor, fit.k * ('reach' in fit ? Math.max(.7, Math.min(.92, Math.sqrt(17 / ms))) : early ? .84 : .92)); far = 'reach' in fit; } else if (fit.reach > .5) fit.reach -= .25; else return false; // effects go before the lights go out; mid-race only when less sharpness did not help
    was = now; return true;
  };
}
