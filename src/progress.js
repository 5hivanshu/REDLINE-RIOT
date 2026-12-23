// The player's profile and everything that makes it grow: XP, levels, mastery, statistics, achievements, challenges, owned looks. Plain data in, plain data out: no drawing, no storage.
import { CARS } from './roster.js';
import { modeOf, MODES } from './modes/index.js';
import { ITEMS, KINDS, MASTERY_GIFTS, item } from './cosmetics.js';
import { ACHIEVEMENTS, DAILY, WEEKLY, achievement, challenge, dayKey, draw, weekKey } from './goals.js';
export const VERSION = 2, MAX_LEVEL = 100, MAX_MASTERY = 25;
/** XP. Everything to balance is here. */
export const XP = { match: 100, places: [150, 100, 75], down: 25, assist: 10, revenge: 15, cup: 300, daily: 150, weekly: 500, most: { down: 10, assist: 10, revenge: 5 }, least: { secs: 20, dist: 250 } }; // most = how many of these one match pays, least = what counts as having played
/** What a mode pays on top for doing what it is about. */
export const EXTRA = {
  hotPotato: r => ['Bombs handed over', Math.min(5, r.bombs) * 10], lastEngine: r => ['Rivals outlasted', (r.of - r.place) * 10], elimination: r => ['Rivals outlasted', (r.of - r.place) * 10], infection: r => r.survived ? ['Survived', 60] : ['Infected others', Math.min(4, r.infected) * 15],
  juggernaut: r => r.boss ? ['Fought as the Juggernaut', r.won ? 100 : 30] : ['Damage to the Juggernaut', Math.min(60, Math.round(r.dealt / 5))], copsAndRunners: r => r.escaped ? ['Got away', 60] : ['Runners caught', Math.min(4, r.caught) * 20], chaosRoulette: () => ['Survived the wheel', 30], classic: r => ['Clean driving', r.deaths ? 0 : 25], grandPrix: r => ['Clean driving', r.deaths ? 0 : 25],
};
const need = l => 150 + 25 * (l - 1), needM = m => 200 + 30 * (m - 1);
const climb = (xp, f, max) => { let l = 1; while (l < max && xp >= f(l)) xp -= f(l++); return { level: l, into: l < max ? xp : 0, of: l < max ? f(l) : 0 }; };
/** { level, into, of }: the level, XP already in it, XP it takes. */
export const levelOf = xp => climb(xp, need, MAX_LEVEL), masteryOf = xp => climb(xp, needM, MAX_MASTERY), xpFor = level => { let n = 0; for (let l = 1; l < level; l++) n += need(l); return n; };
const STATS = ['matches', 'wins', 'podiums', 'downs', 'mostDowns', 'assists', 'revenge', 'riots', 'chain', 'top', 'dist', 'drift', 'passes', 'dealt', 'taken', 'deaths', 'bombs', 'survived', 'infected', 'cups', 'boss', 'escapes', 'caught', 'clean', 'comebacks', 'streak', 'bestStreak', 'secs', 'skill'];
const PEAK = new Set(['mostDowns', 'chain', 'top', 'bestStreak', 'skill']);
export const fresh = () => ({ v: VERSION, at: 0, name: '', avatar: 0, banner: 'banner:0', title: 'title:0', victory: 'victory:0', xp: 0, stats: Object.fromEntries(STATS.map(k => [k, 0])), modes: {}, cars: {}, arch: {}, best25: 0, ach: {}, items: [], newItems: [], fav: { cars: [], items: [], tracks: [] }, laps: {}, history: [], seen: [], daily: { k: '', l: [] }, weekly: { k: '', l: [] }, career: { ev: {}, done: [], met: [] }, recent: [], keep: {} });
const num = (v, d = 0, max = 1e9) => typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(v, max) : d, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, arr = (v, f, n = 500) => Array.isArray(v) ? [...new Set(v.filter(f))].slice(-n) : [], str = (v, n) => typeof v === 'string' ? v.replace(/[\p{C}<>]/gu, '').slice(0, n) : '';
const isCar = i => Number.isInteger(+i) && +i >= 0 && +i < CARS.length, isMode = m => MODES.some(x => x.id === m), known = id => typeof id === 'string' && !!item(id), titled = id => known(id) || /^master:\d+$/.test(id) && isCar(id.slice(7));
/** Any saved object of any version becomes a complete, valid profile. What cannot be read is left out, never guessed. */
export function clean(p) {
  p = obj(p); const f = fresh(), s = obj(p.stats); for (const k of STATS) f.stats[k] = num(s[k]); if ((p.v | 0) < 2) f.stats.skill = Math.max(f.stats.skill, num(p.skill)); // version 1 was the lone skill record of the first games
  Object.assign(f, { at: num(p.at, 0, 1e14), name: str(p.name, 16), avatar: isCar(p.avatar) ? +p.avatar : 0, xp: Math.floor(num(p.xp, 0, 1e8)), best25: num(p.best25, 0, 25), history: (Array.isArray(p.history) ? p.history : []).filter(h => h && isMode(h.mode) && isCar(h.car)).slice(-40).map(h => ({ t: num(h.t, 0, 1e14), mode: h.mode, at: str(h.at, 20), car: +h.car, place: num(h.place, 1, 6), of: num(h.of, 1, 6), won: h.won === true, xp: num(h.xp, 0, 1e5), ...typeof h.sky === 'string' && /^[a-z]{2,10}$/.test(h.sky) && { sky: h.sky } })), seen: arr(p.seen, x => typeof x === 'string' && x.length < 80, 120), items: arr(p.items, known), newItems: arr(p.newItems, known), recent: arr(p.recent, known, 12) });
  f.banner = item(p.banner)?.kind === 'banner' ? p.banner : f.banner; f.victory = item(p.victory)?.kind === 'victory' ? p.victory : f.victory; f.title = titled(p.title) ? p.title : f.title;
  for (const [m, o] of Object.entries(obj(p.modes))) if (isMode(m)) f.modes[m] = { n: num(o?.n), won: num(o?.won), best: num(o?.best) }; for (const [i, o] of Object.entries(obj(p.cars))) if (isCar(i)) f.cars[i] = { xp: num(o?.xp), n: num(o?.n), w: num(o?.w), downs: num(o?.downs), dist: num(o?.dist), top: num(o?.top), riots: num(o?.riots), secs: num(o?.secs) };
  for (const [a, n] of Object.entries(obj(p.arch))) if (/^[a-z]{4,12}$/.test(a)) f.arch[a] = num(n, 1); for (const [a, t] of Object.entries(obj(p.ach))) if (achievement(a)) f.ach[a] = num(t, 1, 1e14); for (const [t, v] of Object.entries(obj(p.laps))) if (/^\w{2,20}$/.test(t) && num(v) > 5) f.laps[t] = v;
  const fav = obj(p.fav); f.fav = { cars: arr(fav.cars, isCar).map(Number), items: arr(fav.items, known), tracks: arr(fav.tracks, x => /^\w{2,20}$/.test(x)) };
  for (const [k, l] of [['daily', DAILY], ['weekly', WEEKLY]]) { const c = obj(p[k]); f[k] = { k: /^\d{4}-\d\d-\d\d$/.test(c.k) ? c.k : '', l: (Array.isArray(c.l) ? c.l : []).filter(x => l.some(q => q.id === x?.id)).slice(0, 5).map(x => ({ id: x.id, n: num(x.n), done: x.done === true })) }; }
  const c = obj(p.career); for (const [e, m] of Object.entries(obj(c.ev))) if (/^\d-\d$/.test(e) && Number.isInteger(m)) f.career.ev[e] = m & 7; f.career.done = arr(c.done, x => Number.isInteger(x) && x >= 1 && x <= 5); f.career.met = arr(c.met, x => typeof x === 'string' && x.length < 20); f.keep = obj(p.keep); f.v = VERSION; return f;
}
/** Two histories of one player (two tabs, an imported file, an account): keep the best of both. Doing it twice changes nothing. */
export function merge(a, b) {
  a = clean(a); b = clean(b); const [old, now] = a.at <= b.at ? [a, b] : [b, a], o = structuredClone(now), max = (x, y) => { const r = { ...x }; for (const [k, v] of Object.entries(y)) r[k] = typeof v === 'number' ? Math.max(v, r[k] ?? 0) : r[k] ? max(r[k], v) : v; return r; }, un = (x, y, n) => [...new Set([...x, ...y])].slice(-n);
  o.xp = Math.max(a.xp, b.xp); o.best25 = Math.max(a.best25, b.best25); for (const k of ['stats', 'modes', 'cars', 'arch']) o[k] = max(a[k], b[k]); o.stats.streak = now.stats.streak; o.ach = { ...b.ach, ...a.ach }; o.items = un(old.items, now.items, 500); o.seen = un(old.seen, now.seen, 120); if (!now.name) o.name = old.name; for (const k in o.fav) o.fav[k] = un(old.fav[k], now.fav[k], 200);
  o.laps = { ...old.laps }; for (const [t, v] of Object.entries(now.laps)) o.laps[t] = Math.min(v, o.laps[t] ?? 1e9); const h = new Map([...a.history, ...b.history].map(x => [x.t + x.mode + x.car, x])); o.history = [...h.values()].sort((x, y) => x.t - y.t).slice(-40);
  for (const k of ['daily', 'weekly']) if (a[k].k === b[k].k) o[k].l = o[k].l.map(x => { const y = old[k].l.find(q => q.id === x.id); return y ? { id: x.id, n: Math.max(x.n, y.n), done: x.done || y.done } : x; }); else o[k] = structuredClone(a[k].k > b[k].k ? a[k] : b[k]);
  for (const [e, m] of Object.entries(old.career.ev)) o.career.ev[e] = (o.career.ev[e] || 0) | m; o.career.done = un(old.career.done, now.career.done, 5).sort(); o.career.met = un(old.career.met, now.career.met, 20); o.keep = { ...old.keep, ...now.keep }; return o;
}
/** May this look be used on this car? */
export function owns(p, id, body) { if (/^master:/.test(id)) return masteryOf(p.cars[id.slice(7)]?.xp || 0).level >= 25; const i = item(id); if (!i) return false; if (!i.src) return true; return i.src[0] === 'M' ? masteryOf(p.cars[body]?.xp || 0).level >= +i.src.slice(1) : p.items.includes(id); }
/** The recipe without looks this player has not earned for this car. */
export const wearable = (p, cfg) => { const c = { ...cfg }; for (const [k, { key }] of Object.entries(KINDS)) if (key && c[key] && !owns(p, `${k}:${c[key]}`, c.body)) c[key] = 0; return c; };
/** How to get a look, in words. */
export const how = i => !i.src ? 'Yours from the start' : /^L\d+$/.test(i.src) ? `Reach level ${i.src.slice(1)}` : /^M\d+$/.test(i.src) ? `Reach mastery ${i.src.slice(1)} with this car` : /^C\d$/.test(i.src) ? `Finish chapter ${i.src.slice(1)} of the career` : achievement(i.src)?.d || '';
const due = (p, i) => /^L\d+$/.test(i.src) ? levelOf(p.xp).level >= +i.src.slice(1) : /^C\d$/.test(i.src) ? p.career.done.includes(+i.src.slice(1)) : !!p.ach[i.src];
/** Hand out whatever is due and not yet owned. Safe to call at any time. */
export function unlock(p) { const got = ITEMS.filter(i => i.src && i.src[0] !== 'M' && !p.items.includes(i.id) && due(p, i)); for (const i of got) { p.items.push(i.id); p.newItems.push(i.id); } return got.map(i => i.id); }
/** New challenges for a new day or week. A clock set back gives nothing new. */
export function renew(p, now = new Date()) { for (const [k, key, l, n] of [['daily', dayKey(now), DAILY, 3], ['weekly', weekKey(now), WEEKLY, 5]]) if (key > p[k].k) p[k] = { k: key, l: draw(l, key, n).map(id => ({ id, n: 0, done: false })) }; return p; }
/** Did the player really take part? No rewards for standing about, watching or an empty arena. */
export const played = r => r.of > 1 && r.secs >= XP.least.secs && r.dist >= XP.least.dist;
/** XP for one match, line by line. */
export function earn(r) {
  if (!played(r)) return []; const l = [['Match finished', XP.match]], n = (k, v) => Math.min(XP.most[k], Math.max(0, v | 0)); if (XP.places[r.place - 1] && r.of > r.place) l.push([`Place ${r.place}`, XP.places[r.place - 1]]); // last place of a tiny field is no podium
  if (r.downs) l.push([`Takedowns: ${r.downs}`, n('down', r.downs) * XP.down]); if (r.assists) l.push([`Assists: ${r.assists}`, n('assist', r.assists) * XP.assist]); if (r.revenge) l.push([`Revenge: ${r.revenge}`, n('revenge', r.revenge) * XP.revenge]); const [t, x] = EXTRA[r.mode]?.(r) || ['', 0]; if (x > 0) l.push([t, x]); if (r.cup) l.push(['Grand Prix won', XP.cup]); return l;
}
/** Put one finished match into the profile. Returns what to show: { lines, xp, from, to, car, items, ach, challenges }, or null when this match was already counted or was not really played. */
export function award(p, r, now = new Date()) {
  if (!r?.id || p.seen.includes(r.id)) return null; p.seen = [...p.seen, r.id].slice(-120); renew(p, now); const lines = earn(r); if (!lines.length) return null;
  const from = levelOf(p.xp), s = p.stats, was = masteryOf(p.cars[r.car]?.xp || 0); s.matches++; for (const k of ['downs', 'assists', 'revenge', 'riots', 'dist', 'drift', 'passes', 'dealt', 'taken', 'deaths', 'bombs', 'infected', 'caught', 'secs']) s[k] += num(r[k]); for (const [k, v] of [['chain', r.chain], ['top', r.top], ['mostDowns', r.downs], ['skill', r.skill]]) s[k] = Math.max(s[k], num(v));
  s.wins += +r.won; s.podiums += +(r.place <= 3); s.streak = r.won ? s.streak + 1 : 0; s.bestStreak = Math.max(s.bestStreak, s.streak); s.survived += +!!r.survived; s.cups += +!!r.cup; s.boss += +!!(r.boss && r.won); s.escapes += +!!r.escaped; s.clean += +!!(r.won && !r.field && !r.deaths && r.hard === 0); s.comebacks += +!!(r.won && !r.field && r.worst === r.of);
  const m = p.modes[r.mode] ??= { n: 0, won: 0, best: 0 }; m.n++; m.won += +r.won; m.best = Math.max(m.best, num(r.secs)); if (r.riots && r.won) p.arch[r.arch] = (p.arch[r.arch] || 0) + 1; const at = r.at + (r.sky ? '_' + r.sky : ''); /* a wet lap is never measured against a dry one */ if (r.lap > 5 && !(p.laps[at] <= r.lap)) p.laps[at] = r.lap;
  const done = []; for (const [k, x, word] of [['daily', XP.daily, 'Daily'], ['weekly', XP.weekly, 'Weekly']]) for (const c of p[k].l) { const d = challenge(c.id); if (!d || c.done) continue; const v = num(d.add(r)); c.n = Math.min(d.of, d.max ? Math.max(c.n, v) : c.n + v); if (c.n >= d.of) { c.done = true; done.push(d.id); lines.push([`${word}: ${d.n}`, x]); } }
  const base = earn(r).reduce((n, l) => n + l[1], 0), c = p.cars[r.car] ??= { xp: 0, n: 0, w: 0, downs: 0, dist: 0, top: 0, riots: 0, secs: 0 }; c.xp += base; c.n++; c.w += +r.won; for (const k of ['downs', 'dist', 'riots', 'secs']) c[k] += num(r[k]); c.top = Math.max(c.top, num(r.top)); const now25 = masteryOf(c.xp); p.best25 = Math.max(p.best25, now25.level);
  return finish(p, lines, { from, was, car: r.car, done, r, now });
}
/** The shared end of every reward: achievements, XP, unlocks. */
function finish(p, lines, { from, was, car, done = [], r = null, now = new Date() }) {
  const ach = []; for (let again = true; again;) { again = false; for (const a of ACHIEVEMENTS) if (!p.ach[a.id] && a.get(p) >= a.of) { p.ach[a.id] = +now; ach.push(a.id); lines.push([a.n, a.xp]); again = true; } }
  const xp = lines.reduce((n, l) => n + l[1], 0); p.xp += xp; p.at = +now; if (r) { p.history.push({ t: +now, mode: r.mode, at: r.at, car: r.car, place: r.place, of: r.of, won: r.won, xp, ...r.sky && { sky: r.sky } }); p.history = p.history.slice(-40); }
  const m = car === undefined ? null : masteryOf(p.cars[car]?.xp || 0), gifts = m ? Object.entries(MASTERY_GIFTS).filter(([l]) => +l > was.level && +l <= m.level).map(([, id]) => id) : []; if (m?.level === 25 && was.level < 25) gifts.push(`master:${car}`);
  return { lines, xp, from, to: levelOf(p.xp), mastery: m && { car, from: was, to: m }, items: [...unlock(p), ...gifts], ach, challenges: done };
}
/** XP for something that is not a match (a career star); the same end as a match. */
export const bonus = (p, lines, now = new Date()) => finish(p, lines, { from: levelOf(p.xp), now });
export { CARS, modeOf };
