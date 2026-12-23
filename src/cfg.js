// The car "recipe". It arrives from other players, so sanitize() is the trust boundary.
import { CARS, DRIVERS } from './roster.js';
import { KINDS, ofKind } from './cosmetics.js';
/** Looks earned by playing: key in the recipe -> how many there are. */ export const LOOKS = Object.fromEntries(Object.entries(KINDS).filter(([, k]) => k.key).map(([n, k]) => [k.key, ofKind(n).length]));
export const MEME0 = CARS.findIndex(c => c.cat === 4);
export const WHEELS = ['Stock', 'Donut', 'Pizza', 'Sneakers', 'Melon', 'Disco'];
export const TOPS = ['Nothing', 'Anything', 'Crown', 'Propeller', 'Top hat', 'Big wing', 'Rockets', 'Shades'];
export const FINISHES = ['Gloss', 'Matte', 'Chrome', 'Gold', 'Pearl', 'Carbon', 'Galaxy', 'Magma', 'Aurora', 'Liquid', 'Hologram', 'Circuit', 'Ice', 'Sakura', 'Gold vein', 'Koi', 'Void', 'Storm', 'Stained glass', 'Damascus'];
export const KITS = ['Clean', 'Track wing', 'Shark fin', 'Blades', 'Orbit ring', 'Rally'];
export const TRAILS = ['Fire', 'Rainbow', 'Slime', 'Plasma', 'Love'];

const NAMES = ['Apex Predator', 'Late Braker', 'Tyre Whisperer', 'NPC #67', 'Slipstream Sam', 'Ghost Rider', 'Aura Farmer', 'Curb Hopper', 'Sideways Sid', 'Turbo Nani', 'Redline Raj', 'Gravel Queen'];
const EMOJI = [...'🗿💀🐸🤡👽🦖🍕🐔🤖👑🔥🧠🦄🍟🐙'];
const COLORS = ['#b3121d', '#e9b400', '#d9d8d2', '#0f5fae', '#0f8a6a', '#5b2fc4', '#ff5a1a', '#f1efe8', '#14161a', '#6d7680'];
const pick = a => a[Math.floor(Math.random() * a.length)], ri = n => Math.floor(Math.random() * n), rf = (a, b) => a + Math.random() * (b - a);

/** A car as it leaves the showroom. */
export const stock = (body, name = 'Player') => ({ name, body, driver: 0, wheels: 0, top: 0, trail: 0, l: 1, w: 1, h: 1, any: '🗿', hat: '🔥', ...CARS[body].look });
export const DEFAULT = stock(0);
/** Bots mostly drive showroom cars, so a grid looks like a real grid. */
export const botCfg = () => { const c = stock(Math.random() < .85 ? ri(MEME0) : MEME0 + ri(CARS.length - MEME0), pick(NAMES)); if (CARS[c.body].cat > 0) c.paint = pick(COLORS); c.trail = ri(5); c.driver = ri(DRIVERS.length); return c; };
export const randomCfg = name => { const wild = Math.random() < .3; return { ...stock(ri(CARS.length), name), wheels: wild ? ri(WHEELS.length) : 0, top: wild ? ri(TOPS.length) : 0, finish: ri(FINISHES.length), kit: ri(KITS.length), trail: ri(TRAILS.length), paint: pick(COLORS), accent: pick(COLORS), glow: pick(COLORS.slice(0, 7)), rim: pick(COLORS), l: rf(.92, 1.1), w: rf(.95, 1.1), h: rf(.92, 1.12), any: pick(EMOJI), hat: pick(EMOJI) }; };

const int = (v, n) => Number.isInteger(v) && v >= 0 && v < n ? v : 0;
const num = (v, a, b) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : 1;
const col = v => /^#[0-9a-f]{6}$/i.test(v) ? v : '#b3121d';
const IMG = /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/;
/** The player's own picture: '' = a car, 'driver' = the driver's face, or a small photo. */ const photo = v => v === 'driver' || typeof v === 'string' && v.length < 16000 && IMG.test(v) ? v : '';
const any = v => typeof v !== 'string' || !v ? '🗿' : v.length < 60000 && IMG.test(v) ? v : [...v].slice(0, 12).join('');
export function sanitize(c) {
  c = c && typeof c === 'object' ? c : {};
  return {
    name: String(c.name ?? '').replace(/[\p{C}<>]/gu, '').trim().slice(0, 16) || 'Player',
    body: int(c.body, CARS.length), driver: int(c.driver, DRIVERS.length), wheels: int(c.wheels, WHEELS.length), top: int(c.top, TOPS.length), finish: int(c.finish, FINISHES.length), kit: int(c.kit, KITS.length), trail: int(c.trail, TRAILS.length),
    paint: col(c.paint), accent: col(c.accent), glow: col(c.glow), rim: col(c.rim), l: num(c.l, .85, 1.25), w: num(c.w, .85, 1.25), h: num(c.h, .75, 1.5), any: any(c.any), hat: any(c.hat), photo: photo(c.photo), ...Object.fromEntries(Object.entries(LOOKS).map(([k, n]) => [k, int(c[k], n)])),
  };
}
