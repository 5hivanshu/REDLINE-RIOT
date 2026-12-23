// Player settings: graphics profiles, sound levels, camera and keys. Everything read back from the browser is checked here, so an old or broken save can never stop the game.
import { cleanHud } from './touch.js';
/** Saved values. Falls back to memory when the browser gives no storage or it is full; an unreadable value is kept aside under "<key>.bad", never thrown away. */
export function makeStore(get = () => globalThis.localStorage) {
  let ls = null; try { ls = get(); ls?.getItem('x'); } catch { ls = null; } const mem = new Map();
  return {
    get(k, d) { if (mem.has(k)) return mem.get(k); let s = null; try { s = ls?.getItem(k) ?? null; return s === null ? d : JSON.parse(s) ?? d; } catch { try { if (ls.getItem(k + '.bad') === null) ls.setItem(k + '.bad', s); } catch { /* full: the original is still in place */ } return d; } },
    set(k, v) { try { if (!ls) throw 0; ls.setItem(k, JSON.stringify(v)); mem.delete(k); } catch { mem.set(k, v); } },
  };
}
/** q = build quality (0 plain, 1 shadows and soft shading, 2 everything), px = pixels drawn at most, least = lowest sharpness, eco = effects saved (0..2), part = share of particles, far = how far scenery is drawn, sh = shadow detail. */
export const PROFILES = {
  potato: { n: 'Potato', q: 0, px: .4e6, least: .5, eco: 2, part: .35, far: .55, sh: 1024, bloom: false },
  low: { n: 'Low', q: 0, px: .7e6, least: .85, eco: 2, part: .7, far: .8, sh: 1024, bloom: true },
  medium: { n: 'Medium', q: 1, px: 1.25e6, least: 1, eco: 1, part: 1, far: 1, sh: 2048, bloom: true },
  high: { n: 'High', q: 2, px: 2.6e6, least: 1.6, eco: 0, part: 1, far: 1, sh: 2048, bloom: true },
  ultra: { n: 'Ultra', q: 2, px: 6e6, least: 2, eco: 0, part: 1, far: 1.5, sh: 4096, bloom: true },
};
export const FPS = [30, 60, 90, 120, 0];
export const ACTIONS = { gas: 'Accelerate', brake: 'Brake and reverse', left: 'Steer left', right: 'Steer right', drift: 'Drift', nitro: 'Nitro', use: 'Use skill', ability: 'Car ability', slam: 'Slam', riot: 'Riot Mode', reset: 'Reset car', horn: 'Horn' };
export const KEYS = { gas: ['KeyW', 'ArrowUp'], brake: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], drift: ['Space'], nitro: ['ShiftLeft', 'ShiftRight'], use: ['KeyE'], ability: ['KeyQ'], slam: ['KeyF'], riot: ['KeyG'], reset: ['KeyR'], horn: ['KeyH'] };
const FIXED = /^(Escape|Enter|Tab|F\d+|Meta.*|Digit[123]|Numpad[123])$/; // pause, menus, the browser's own keys, and choosing a skill
export const keyName = c => ({ Space: 'Space', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', ControlLeft: 'Left Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Left Alt', AltRight: 'Right Alt', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' })[c] || c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ');
/** Give an action a key. Returns what is wrong, or '' after changing `keys`. */
export function bind(keys, action, slot, code) {
  if (FIXED.test(code)) return `${keyName(code)} is needed by the game.`; const by = Object.keys(keys).find(a => keys[a].some((c, i) => c === code && !(a === action && i === slot))); if (by) return `${keyName(code)} is already used for "${ACTIONS[by]}".`;
  keys[action][slot] = code; return '';
}
const num = (v, a, b, d) => typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
/** Any saved value, of any age, becomes complete and valid settings. `old` is the graphics choice of the first versions (0, 1 or 2). */
export function cleanSettings(s, old) {
  s = s && typeof s === 'object' ? s : {}; const v = s.vol && typeof s.vol === 'object' ? s.vol : {}, keys = structuredClone(KEYS), seen = new Set();
  if (s.keys && typeof s.keys === 'object') { const k = {}, taken = new Set(Object.values(s.keys).flat()), free = a => KEYS[a].some(c => !taken.has(c)) ? KEYS[a].filter(c => !taken.has(c)) : ['KeyG', 'KeyB', 'KeyN', 'KeyV', 'KeyT', 'KeyY'].filter(c => !taken.has(c)).slice(0, 1); /* saved before this action existed: never lose someone's own keys over it */ for (const a in KEYS) k[a] = (Array.isArray(s.keys[a]) ? s.keys[a] : free(a)).filter(c => typeof c === 'string' && c.length < 24 && !FIXED.test(c) && !seen.has(c) && seen.add(c)).slice(0, 2); if (Object.values(k).every(x => x.length)) Object.assign(keys, k); }
  return {
    v: 1, gfx: s.gfx in PROFILES || s.gfx === 'auto' ? s.gfx : ['low', 'medium', 'high'][old] || 'auto', fps: FPS.includes(s.fps) ? s.fps : 0, mute: s.mute === true, hush: s.hush === true, tight: s.tight === true, blur: s.blur === false ? 0 : num(s.blur, 0, 1.5, 1), calm: typeof s.calm === 'boolean' ? s.calm : null, riotCam: ['cine', 'comp', 'still'].includes(s.riotCam) ? s.riotCam : 'cine', skills: ['manual', 'assist', 'auto'].includes(s.skills) ? s.skills : null, hud: cleanHud(s.hud),
    vol: Object.fromEntries(['all', 'engine', 'effects', 'trans', 'music', 'ui', 'voice'].map(k => [k, num(v[k], 0, 1, 1)])), shake: num(s.shake, 0, 1.5, 1), dist: num(s.dist, .8, 1.5, 1), fov: num(s.fov, -12, 15, 0), keys,
  };
}
