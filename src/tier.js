/** Touch devices: their graphics chips are several times slower than a laptop's. */
export const coarse = matchMedia('(pointer:coarse)').matches;
let high = false; try { const o = JSON.parse(localStorage.getItem('opts')); high = o?.gfx ? o.gfx === 'high' || o.gfx === 'ultra' : JSON.parse(localStorage.getItem('gfx')) === 2; } catch { /* no saved setting */ }
/** iPhone and iPad (which calls itself a Mac). Safari there has no full screen, and its bars come and go. */
export const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
/** Phones get a lighter build of the same picture unless the player picks high graphics. */
export const lite = coarse && !high;
