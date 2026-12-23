// A pretend matchmaking server for tests: same interface as PeerJS, messages arrive late, copied like over a real wire, and lines can be cut.
import assert from 'node:assert/strict';
import { after } from 'node:test';
import { createNet } from '../src/net.js';
import { stock } from '../src/cfg.js';
export const wait = ms => new Promise(r => setTimeout(r, ms)), until = async (f, what, ms = 4000) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return; await wait(4); } assert.fail('never: ' + what); };
/** delay in ms, jitter = up to this much more (messages still arrive in order, as on a real data channel, so a lost packet is a late one). */
export function wire(delay = 2, jitter = 0) {
  const rooms = new Map(), wall = { on: false }, off = new Set(), ev = () => { const h = {}; return { on(k, f) { (h[k] ??= []).push(f); }, emit(k, ...a) { for (const f of h[k] || []) f(...a); } }; };
  const as = who => class Peer {
    constructor(id) { Object.assign(this, ev()); this.who = who; this.id = id || Math.random() + ''; this.links = []; setTimeout(() => { if (this.destroyed) return; if (off.has(who)) return this.emit('error', { type: 'network' }); if (id && rooms.has(id)) return this.emit('error', { type: 'unavailable-id' }); if (id) rooms.set(id, this); this.open = true; this.emit('open', this.id); }, delay); }
    connect(to, o = {}) {
      const a = Object.assign(ev(), { open: false, who }), host = rooms.get(to); if (!host) { setTimeout(() => this.destroyed || this.emit('error', { type: 'peer-unavailable' }), delay); return a; } const b = Object.assign(ev(), { open: false, who: host.who, metadata: o.metadata });
      const pair = (x, y) => { let next = 0; x.send = m => { const c = structuredClone(m), at = Math.max(next, performance.now() + delay + Math.random() * jitter); next = at; if (!x.mute) setTimeout(() => y.open && !off.has(x.who) && !off.has(y.who) && y.emit('data', c), at - performance.now()); }; x.close = () => { for (const q of [x, y]) if (q.open) { q.open = false; if (!off.has(q.who) || q === x) setTimeout(() => q.emit('close'), Math.max(delay, next - performance.now())); } }; }; pair(a, b); pair(b, a);
      this.links.push(a); host.links.push(b); host.emit('connection', b); setTimeout(() => { if (this.destroyed || host.destroyed || off.has(who) || off.has(host.who) || wall.on) return; a.open = b.open = true; a.emit('open'); b.emit('open'); }, delay); return a;
    }
    destroy() { this.destroyed = true; if (rooms.get(this.id) === this) rooms.delete(this.id); for (const l of this.links) l.close(); }
  };
  return { rooms, off, /** wall.on = networks block direct play. */ wall, as, Peer: as('?'), /** Pull the plug: no goodbye, the line just goes dead. */ cut(who) { off.add(who); }, mend(who) { off.delete(who); }, /** The matchmaking server notices that somebody is gone. */ forget(who) { for (const [k, p] of rooms) if (p.who === who) rooms.delete(k); } };
}
const all = []; after(() => all.forEach(n => n.leave())); // someone always keeps the room open, so the last ones have to be sent home
export const player = (w, name, relay) => {
  const log = [], add = k => (...a) => log.push([k, ...a]), n = createNet({ lobby: p => log.push(['lobby', p.length]), go: r => log.push(['go', r.length]), start: add('start'), states: a => log.push(['s', a.length]), event: add('ev'), left: add('left'), returned: add('returned'), promoted: add('promoted'), demoted: add('demoted'), placed: add('placed'), lost: add('lost'), quick: add('quick'), snap: (id, late) => ({ id, late: !!late }), back: add('back'), fail: add('fail') }, async () => w.as(name), undefined, relay);
  all.push(n); return { name, n, log, cfg: stock(0, name), has: k => log.some(x => x[0] === k), of: k => log.filter(x => x[0] === k) };
};
export async function room(w, guests) { const h = player(w, 'Host'); h.n.host(h.cfg, 'coast'); await until(() => h.n.players.length && h.log.some(x => x[1] === 1), 'room open'); const g = []; for (let i = 0; i < guests; i++) { const p = player(w, 'G' + i); p.n.join(h.n.code, p.cfg); await until(() => h.n.players.length === i + 2 && p.n.players.length === i + 2, 'guest in'); g.push(p); } return [h, ...g]; }
