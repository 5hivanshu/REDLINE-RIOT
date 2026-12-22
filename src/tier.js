/** Touch devices: their graphics chips are several times slower than a laptop's. */
export const coarse = matchMedia('(pointer:coarse)').matches;
let high = false; try { high = JSON.parse(localStorage.getItem('gfx')) === 2; } catch { /* no saved setting */ }
/** Phones get a lighter build of the same picture unless the player picks high graphics. */
export const lite = coarse && !high;
