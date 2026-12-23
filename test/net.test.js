import test from 'node:test';
import assert from 'node:assert/strict';
import { init } from '../src/race.js';
import { player, room, until, wait, wire } from './wire.mjs';
await init();
test('two and three players: ready, start together, positions, events once, rematch', async () => {
  for (const guests of [1, 2]) { const all = await room(wire(), guests), [h, ...g] = all; h.n.go(h.n.players); await until(() => g.every(x => x.has('go')), 'go'); h.n.ready(); await wait(20); assert.ok(!h.has('start'), 'waits for the others'); g.forEach(x => x.n.ready()); await until(() => all.every(x => x.has('start')), 'start');
    h.n.states([[0], [1]]); g[0].n.states([[1]]); g[0].n.event({ k: 'horn', id: 99 }); await until(() => g.every(x => x.has('s')) && h.has('s') && h.has('ev'), 'data'); assert.equal(h.of('ev').length, 1); assert.equal(h.of('ev')[0][1].id, 1, 'nobody can speak for another player'); if (guests > 1) await until(() => g[1].has('ev'), 'relay');
    h.n.back(); await until(() => g.every(x => x.has('back')), 'rematch'); all.reverse().forEach(x => x.n.leave()); }
});
test('guests leave in the lobby, while loading and mid-race; the host leaves', async () => {
  const [h, a, b, c] = await room(wire(), 3); a.n.leave(); await until(() => h.n.players.length === 3, 'lobby leave'); h.n.go(h.n.players); await until(() => b.has('go'), 'go'); h.n.ready(); c.n.ready(); await wait(15); assert.ok(!h.has('start')); b.n.leave(); await until(() => h.has('start') && c.has('start'), 'start without the one who left');
  h.n.leave(); await until(() => c.n.role === 'host', 'the last one keeps the room'); assert.equal(c.n.players.length, 1); assert.ok(!c.has('fail')); c.n.leave();
});
test('a slow loader still gets into the race', async () => { const [h, a, b] = await room(wire(), 2); h.n.go(h.n.players); await until(() => b.has('go'), 'go'); h.n.T.load = 40; h.n.ready(); b.n.ready(); await until(() => h.has('start') && b.has('start'), 'start'); await wait(20); a.n.ready(); await until(() => a.of('start').length === 1, 'late start'); assert.ok(a.of('start')[0][1] > .015); assert.ok(a.of('start')[0][2].late, 'with the race as it stands'); [a, b, h].forEach(p => p.n.leave()); });
test('wrong code, silence, impatience: always a clear message and a clean slate', async () => {
  const w = wire(), x = player(w, 'X'); x.n.join('ZZZZZ', x.cfg); await until(() => x.has('fail'), 'no room'); assert.match(x.of('fail')[0][1], /No room/); assert.equal(x.n.role, null);
  const [h, g] = await room(w, 1); for (const q of [h, g]) { q.n.quiet = 60; q.n.every = 10; } g.n.leave(); await until(() => h.n.players.length === 1, 'gone'); const g2 = player(w, 'Y'); g2.n.quiet = 60; g2.n.every = 10; g2.n.join(h.n.code, g2.cfg); await until(() => g2.n.players.length === 2, 'back in'); await until(() => g2.n.lag !== null, 'ping'); for (const p of w.rooms.values()) for (const l of p.links) l.mute = true; await until(() => g2.n.lost, 'silence noticed'); await until(() => !g2.n.lost && g2.n.role === 'guest', 'and found again'); assert.ok(!g2.has('fail')); g2.n.leave(); h.n.leave();
  const y = player(w, 'Z'); for (let i = 0; i < 10; i++) { y.n.host(y.cfg, 'coast'); if (i % 2) await wait(4); y.n.leave(); } await until(() => !w.rooms.size, 'no room stays behind'); assert.ok(!y.has('fail'));
});
test('rules, readiness and votes reach everyone; messages of an earlier match reach nobody', async () => {
  const w = wire(), [h, g] = await room(w, 1), link = [...w.rooms.values()][0].links[0]; h.n.setPlay({ mode: 'infection', bots: 99, rounds: 'x' }, 'coast'); await until(() => g.n.play.mode === 'infection', 'mode'); assert.equal(g.n.play.bots, h.n.play.bots); assert.equal(g.n.arena, 'pit', 'a race track cannot host an arena mode');
  g.n.say({ ready: true, vote: 'hotPotato' }); await until(() => h.n.players[1].ready && h.n.players[1].vote === 'hotPotato', 'vote'); assert.equal(h.n.go(h.n.players), 1); await until(() => g.has('go'), 'go'); assert.equal(g.n.match, 1); assert.ok(!h.n.players[1].vote, 'votes are spent'); h.n.ready(); g.n.ready(); await until(() => g.has('start'), 'start');
  h.n.back(); h.n.go(h.n.players); await until(() => g.n.match === 2, 'second match'); const s = g.of('s').length, e = g.of('ev').length; link.send({ t: 'S', m: 1, a: [[0]] }); link.send({ t: 'ev', m: 1, n: 9999, e: { k: 'riot', id: 0 } }); await wait(25); assert.equal(g.of('s').length, s); assert.equal(g.of('ev').length, e, 'late news of match 1 stays out of match 2');
  const n = h.of('ev').length; g.n.event({ k: 'md', d: 'over' }); await wait(25); assert.equal(h.of('ev').length, n, 'only the host decides a mode'); h.n.leave();
});
test('1v1: two people, no bots, a third is turned away, and it stays 1v1 when the host changes', async () => {
  const w = wire(), [h, g] = await room(w, 0).then(async ([h]) => { h.n.setPlay({ mode: 'classic', bots: 5, duo: true }, 'coast'); const g = player(w, 'G'); g.n.join(h.n.code, g.cfg); await until(() => h.n.players.length === 2 && g.n.play.duo, 'friend in'); return [h, g]; }); assert.equal(g.n.play.bots, 0);
  const x = player(w, 'X'); x.n.join(h.n.code, x.cfg); await until(() => x.has('fail'), 'turned away'); assert.match(x.of('fail')[0][1], /1v1/); assert.equal(h.n.players.length, 2); h.n.leave(); await until(() => g.n.role === 'host', 'friend runs the room'); assert.ok(g.n.play.duo); g.n.leave();
});
test('the host chooses how many fit in: a fourth is turned away from a room for three, and let in once it is bigger', async () => {
  const w = wire(), [h, a, b] = await room(w, 2); h.n.setPlay({ mode: 'classic', size: 3 }, 'coast'); await until(() => a.n.play.size === 3, 'guests know'); const x = player(w, 'X'); x.n.join(h.n.code, x.cfg); await until(() => x.has('fail'), 'turned away'); assert.match(x.of('fail')[0][1], /full/); assert.equal(h.n.players.length, 3);
  h.n.setPlay({ ...h.n.play, size: 4 }, 'coast'); const y = player(w, 'Y'); y.n.join(h.n.code, y.cfg); await until(() => h.n.players.length === 4, 'fourth in'); [y, b, a, h].forEach(p => p.n.leave());
});
