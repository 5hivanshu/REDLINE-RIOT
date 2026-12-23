// How the screen is laid out for this player: size and place of the thumb controls, size of the displays. Plain CSS variables; the controls themselves are wired in main.js.
export const PARTS = { wheel: '#wheel', pedals: '#ped', skills: '#skills', riot: '#riot' };
const $ = s => document.querySelector(s), num = (v, a, b, d) => typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
export const HUD = { size: 1, alpha: 1, sens: 1, scale: 1, map: 1, left: false, compact: false, easy: false };
/** Anything saved becomes a layout on which every control can still be reached. at = { part: [x, y] }, moved by shares of the screen. */
export function cleanHud(h) {
  h = h && typeof h === 'object' ? h : {}; const at = {}; for (const k in PARTS) { const p = h.at?.[k]; if (Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)) at[k] = p.map(v => num(v, -.8, .8, 0)); }
  return { size: num(h.size, .75, 1.3, 1), alpha: num(h.alpha, .3, 1, 1), sens: num(h.sens, .6, 1.6, 1), scale: num(h.scale, .8, 1.25, 1), map: num(h.map, .6, 1.4, 1), left: h.left === true, compact: h.compact === true, easy: h.easy === true, at };
}
/** Where the thumb's middle is now: past full lock it comes along, so that turning back works at once instead of after a dead stretch. */
export const follow = (from, x, reach) => Math.min(Math.max(from, x - reach), x + reach);
/** Thumb to front wheels: small corrections are gentle, full lock stays full lock. */
export const fine = v => Math.sign(v) * Math.abs(v) ** 1.35;
/** Keep a part inside the screen: how far it may still be moved from where it is. */
export const keepIn = (r, dx, dy, w, h) => [Math.min(Math.max(dx, 4 - r.left), w - 4 - r.right), Math.min(Math.max(dy, 4 - r.top), h - 4 - r.bottom)];
/** Do two boxes { left, top, right, bottom } cover each other? A hair's breadth does not count. */
export const covers = (a, b, gap = 1) => a.left < b.right - gap && b.left < a.right - gap && a.top < b.bottom - gap && b.top < a.bottom - gap;
/** The largest size up to `want` at which nothing in `boxes(size)` covers anything it must not. boxes gives [part, box, group]: parts of one group belong together. */
export function largest(want, boxes, least = .6) { for (let s = want; s > least; s -= .05) { const l = boxes(s); if (!l.some(([, a, g], i) => l.some(([, b, q], j) => j > i && g !== q && covers(a, b)))) return Math.round(s * 100) / 100; } return least; }
const TOUCHY = [['#wheel', 1], ['[data-k=gas]', 2], ['[data-k=brake]', 2], ['[data-k=nitro]', 2], ['[data-k=drift]', 2], ['#riot', 3], ['#skills', 4], ['#dash', 5], ['#map', 6], ['#pz', 7], ['#lap', 8], ['#pos', 8], ['#mode', 9]], SHOWS = [5, 6, 7, 8, 9]; // from 5 on: things to read, not to press
/** First the displays make room for each other, then the thumb controls for the displays: they never lie on each other, whatever sizes were chosen and however small the screen. */
export function fitHud(h) {
  const s = $('#hud').style; if ($('#hud').hidden) return h.size; const thumbs = document.body.classList.contains('coarse'); const seen = TOUCHY.map(([q, g]) => [q, $('#hud ' + q), g]).filter(([, e, g]) => e && !e.hidden && (thumbs || g > 4));
  const boxes = l => l.map(([q, e, g]) => [q, e.getBoundingClientRect(), g]).filter(([, r]) => r.width > 1), show = seen.filter(([, , g]) => SHOWS.includes(g)), top = Math.max(h.scale, h.map), put = k => { s.setProperty('--hs', Math.min(h.scale, k)); s.setProperty('--ms', Math.min(h.map, k)); };
  put(largest(top, k => { put(k); return boxes(show); }, .7)); if (!thumbs) return h.size; const size = largest(h.size, k => { s.setProperty('--ts', k); return boxes(seen); }); s.setProperty('--ts', size); return size;
}
export function applyHud(h) {
  const s = $('#hud').style, c = document.body.classList; for (const [k, v] of [['--ts', h.size], ['--ta', h.alpha], ['--hs', h.scale], ['--ms', h.map]]) s.setProperty(k, v); c.toggle('lefty', h.left); c.toggle('compact', h.compact); c.toggle('easy', h.easy);
  for (const [k, q] of Object.entries(PARTS)) { const p = h.at[k]; $(q).style.translate = p ? `${p[0] * 100}vw ${p[1] * 100}vh` : ''; } fitHud(h);
}
/** Drag the controls to where the thumbs are. done() is called when the player has finished. */
export function moveParts(h, done) {
  const c = document.body.classList, hud = $('#hud'), was = hud.hidden, bar = document.createElement('div'); hud.hidden = false; c.add('moving'); bar.id = 'mover'; bar.innerHTML = '<p>Drag the controls to where your thumbs are</p><button type="button">Standard places</button><button type="button" class="yes">Done</button>'; document.body.append(bar);
  let g = null; const off = [], on = (e, n, f) => { e.addEventListener(n, f, true); off.push(() => e.removeEventListener(n, f, true)); }, stop = e => { e.preventDefault(); e.stopImmediatePropagation(); };
  for (const [k, q] of Object.entries(PARTS)) { const e = $(q); on(e, 'pointerdown', ev => { stop(ev); g = { k, e, id: ev.pointerId, x: ev.clientX, y: ev.clientY, r: e.getBoundingClientRect(), at: h.at[k] || [0, 0] }; }); }
  on(window, 'pointermove', ev => { if (g?.id !== ev.pointerId) return; const [x, y] = keepIn(g.r, ev.clientX - g.x, ev.clientY - g.y, innerWidth, innerHeight); h.at[g.k] = [g.at[0] + x / innerWidth, g.at[1] + y / innerHeight]; applyHud(h); });
  for (const n of ['pointerup', 'pointercancel']) on(window, n, ev => { if (g?.id === ev.pointerId) g = null; });
  const [std, ok] = bar.querySelectorAll('button'); std.onclick = () => { h.at = {}; applyHud(h); }; ok.onclick = () => { off.forEach(f => f()); bar.remove(); c.remove('moving'); hud.hidden = was; done(); }; ok.focus();
}
