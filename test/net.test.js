import test from 'node:test';
import assert from 'node:assert/strict';
import { createNet } from '../src/net.js';
import { stock } from '../src/cfg.js';
import { init } from '../src/race.js';
await init(); const wait = ms => new Promise(r => setTimeout(r, ms)), until = async (f, what) => { for (let i = 0; i < 300; i++) { if (f()) return; await wait(5); } assert.fail('never: ' + what); };
/** A pretend matchmaking server: same interface as PeerJS, messages arrive `delay` ms later, copied like over a wire. */
function wire(delay = 2) {
  const rooms = new Map(), ev = () => { const h = {}; return { on(k, f) { (h[k] ??= []).push(f); }, emit(k, ...a) { for (const f of h[k] || []) f(...a); } }; };
  class Peer { constructor(id) { Object.assign(this, ev()); this.id = id || Math.random() + ''; this.links = []; setTimeout(() => { if (this.destroyed) return; if (id) rooms.set(id, this); this.emit('open', this.id); }, delay); }
    connect(to) { const a = Object.assign(ev(), { open: false }), b = Object.assign(ev(), { open: false }), host = rooms.get(to); if (!host) { setTimeout(() => this.emit('error', { type: 'peer-unavailable' }), delay); return a; }
      const pair = (x, y) => { x.send = m => { const c = structuredClone(m); if (!x.mute) setTimeout(() => y.open && y.emit('data', c), delay); }; x.close = () => { for (const q of [x, y]) if (q.open) { q.open = false; setTimeout(() => q.emit('close'), delay); } }; }; pair(a, b); pair(b, a); this.links.push(a); host.links.push(b); host.emit('connection', b); setTimeout(() => { a.open = b.open = true; a.emit('open'); b.emit('open'); }, delay); return a; }
    destroy() { this.destroyed = true; if (rooms.get(this.id) === this) rooms.delete(this.id); for (const l of this.links) l.close(); } }
  return { Peer, rooms };
}
const player = (w, name) => { const log = [], n = createNet({ lobby: p => log.push(['lobby', p.length]), go: r => log.push(['go', r.length]), start: l => log.push(['start', l]), states: a => log.push(['s', a.length]), event: e => log.push(['ev', e]), left: i => log.push(['left', i]), back: () => log.push(['back']), fail: t => log.push(['fail', t]) }, async () => w.Peer); return { n, log, cfg: stock(0, name), has: k => log.some(x => x[0] === k), of: k => log.filter(x => x[0] === k) }; };
async function room(w, guests) { const h = player(w, 'Host'); h.n.host(h.cfg, 'coast'); await until(() => h.n.players.length && h.log.some(x => x[1] === 1), 'room open'); const g = []; for (let i = 0; i < guests; i++) { const p = player(w, 'G' + i); p.n.join(h.n.code, p.cfg); await until(() => h.n.players.length === i + 2 && p.n.players.length === i + 2, 'guest in'); g.push(p); } return [h, ...g]; }
test('two and three players: ready, start together, positions, events once, rematch', async () => {
  for (const guests of [1, 2]) { const all = await room(wire(), guests), [h, ...g] = all; h.n.go(h.n.players); await until(() => g.every(x => x.has('go')), 'go'); h.n.ready(); await wait(20); assert.ok(!h.has('start'), 'waits for the others'); g.forEach(x => x.n.ready()); await until(() => all.every(x => x.has('start')), 'start');
    h.n.states([[0], [1]]); g[0].n.states([[1]]); g[0].n.event({ k: 'horn', id: 99 }); await until(() => g.every(x => x.has('s')) && h.has('s') && h.has('ev'), 'data'); assert.equal(h.of('ev').length, 1); assert.equal(h.of('ev')[0][1].id, 1, 'nobody can speak for another player'); if (guests > 1) await until(() => g[1].has('ev'), 'relay');
    h.n.back(); await until(() => g.every(x => x.has('back')), 'rematch'); all.reverse().forEach(x => x.n.leave()); }
});
test('guests leave in the lobby, while loading and mid-race; the host leaves', async () => {
  const [h, a, b, c] = await room(wire(), 3); a.n.leave(); await until(() => h.n.players.length === 3, 'lobby leave'); h.n.go(h.n.players); await until(() => b.has('go'), 'go'); h.n.ready(); c.n.ready(); await wait(15); assert.ok(!h.has('start')); b.n.leave(); await until(() => h.has('start') && c.has('start'), 'start without the one who left');
  h.n.leave(); await until(() => c.has('fail'), 'host gone'); assert.match(c.of('fail')[0][1], /host left/); assert.equal(c.n.role, null);
});
test('a slow loader still gets into the race', async () => { const [h, a, b] = await room(wire(), 2); h.n.go(h.n.players); await until(() => b.has('go'), 'go'); h.n.ready(); a.n.ready(); clearTimeout(h.n.timer); h.n.timer = 0; const l = h.log.length; b.n.leave(); await until(() => h.has('start'), 'start'); a.n.ready(); await until(() => a.of('start').length === 2, 'late start'); assert.ok(a.of('start')[1][1] > 0); assert.ok(h.log.length > l); h.n.leave(); });
test('wrong code, silence, impatience: always a clear message and a clean slate', async () => {
  const w = wire(), x = player(w, 'X'); x.n.join('ZZZZZ', x.cfg); await until(() => x.has('fail'), 'no room'); assert.match(x.of('fail')[0][1], /No room/); assert.equal(x.n.role, null);
  const [h, g] = await room(w, 1); for (const q of [h, g]) { q.n.quiet = 60; q.n.every = 10; } g.n.leave(); await until(() => h.n.players.length === 1, 'gone'); const g2 = player(w, 'Y'); g2.n.quiet = 60; g2.n.every = 10; g2.n.join(h.n.code, g2.cfg); await until(() => g2.n.players.length === 2, 'back in'); await until(() => g2.n.lag !== null, 'ping'); for (const p of w.rooms.values()) for (const l of p.links) l.mute = true; await until(() => g2.has('fail'), 'silence noticed'); assert.match(g2.of('fail')[0][1], /Lost the connection/); h.n.leave();
  const y = player(w, 'Z'); for (let i = 0; i < 10; i++) { y.n.host(y.cfg, 'coast'); if (i % 2) await wait(4); y.n.leave(); } await wait(30); assert.equal(w.rooms.size, 0, 'no room stays behind'); assert.ok(!y.has('fail'));
});
test('rules, readiness and votes reach everyone; messages of an earlier match reach nobody', async () => {
  const w = wire(), [h, g] = await room(w, 1), link = [...w.rooms.values()][0].links[0]; h.n.setPlay({ mode: 'infection', bots: 99, rounds: 'x' }, 'coast'); await until(() => g.n.play.mode === 'infection', 'mode'); assert.equal(g.n.play.bots, h.n.play.bots); assert.equal(g.n.arena, 'pit', 'a race track cannot host an arena mode');
  g.n.say({ ready: true, vote: 'hotPotato' }); await until(() => h.n.players[1].ready && h.n.players[1].vote === 'hotPotato', 'vote'); assert.equal(h.n.go(h.n.players), 1); await until(() => g.has('go'), 'go'); assert.equal(g.n.match, 1); assert.ok(!h.n.players[1].vote, 'votes are spent'); h.n.ready(); g.n.ready(); await until(() => g.has('start'), 'start');
  h.n.back(); h.n.go(h.n.players); await until(() => g.n.match === 2, 'second match'); const s = g.of('s').length, e = g.of('ev').length; link.send({ t: 'S', m: 1, a: [[0]] }); link.send({ t: 'ev', m: 1, n: 9999, e: { k: 'riot', id: 0 } }); await wait(25); assert.equal(g.of('s').length, s); assert.equal(g.of('ev').length, e, 'late news of match 1 stays out of match 2');
  const n = h.of('ev').length; g.n.event({ k: 'md', d: 'over' }); await wait(25); assert.equal(h.of('ev').length, n, 'only the host decides a mode'); h.n.leave();
});
