/** Finds the best picture this device can run smoothly. fit = { eco: 0..2 effects saved, k: sharpness }. Feed it the average frame time of each short stretch; it returns true when fit changed.
 *  A cut that brings no speed is taken back: the device is then held at a fixed rate (battery saver), and a worse picture would gain nothing. */
export function makeTuner(fit, floor) {
  let was = null, failed = 0, slow = 0;
  return (ms, early) => {
    if (was) { const { ms: m, eco, k } = was; was = null; if (ms > m * .93) { failed++; if (early || eco === fit.eco) { fit.eco = eco; fit.k = k; return true; } } }
    if (ms < 21) { slow = 0; return false; } if (failed > 1 || ++slow < (early ? 1 : 3)) return false; slow = 0; const now = { ms, ...fit };
    if (early && !failed && fit.eco < 2) fit.eco = ms > 28 ? 2 : fit.eco + 1; else if (fit.k > floor * 1.01) fit.k = Math.max(floor, fit.k * (early ? .84 : .92)); else return false; // effects only change before the lights go out
    was = now; return true;
  };
}
