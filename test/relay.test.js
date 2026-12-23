import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { WebSocket } from 'ws';
import { pairs } from '../server/pair.js';
import { relayLine, word } from '../src/relay.js';
import { player, until, wait, wire } from './wire.mjs';
const server = http.createServer(), lines = pairs(server, '/api/relay'); await new Promise(r => server.listen(0, '127.0.0.1', r)); const at = `127.0.0.1:${server.address().port}`, url = `ws://${at}/api/relay`, socks = new Set();
after(() => { server.closeAllConnections(); server.close(); for (const s of socks) s.terminate(); });
class Socket extends WebSocket { constructor(u) { super(u, { origin: `http://${at}` }); socks.add(this); this.on('error', () => {}); } }
const quick = { Socket, first: 1500, again: 1500, beat: 30, mute: 150, pair: 300, hop: 80, pause: 20 }, line = (w, s) => { const c = relayLine(url, w, s, quick), got = []; let shut = false; c.on('data', m => got.push(m)); c.on('close', () => { shut = true; }); return { c, got, get shut() { return shut; } }; };
test('what is said arrives once and in order, even when the relay hangs up in between', async () => {
  const w = word(), a = line(w, 'a'), b = line(w, 'b'); a.c.send({ n: 0 }); await until(() => a.c.open && b.c.open, 'open');
  for (let i = 1; i < 60; i++) { a.c.send({ n: i }); b.c.send({ n: -i }); if (i % 20 === 0) for (const l of lines.values()) (i % 40 ? l.a : l.b)?.terminate(); await wait(4); }
  await until(() => a.got.length >= 59 && b.got.length >= 60, 'all of it', 4000); assert.deepEqual(b.got.map(m => m.n), Array.from({ length: 60 }, (_, i) => i)); assert.deepEqual(a.got.map(m => m.n), Array.from({ length: 59 }, (_, i) => -i - 1));
  a.c.close(); await until(() => b.shut, 'the other one hears of it'); await until(() => !lines.size, 'nothing is kept');
});
test('the two reach different machines: they call again until they meet', async () => {
  const other = http.createServer(); pairs(other, '/api/relay'); await new Promise(r => other.listen(0, '127.0.0.1', r)); const far = `127.0.0.1:${other.address().port}`; let n = 0;
  class Lost extends WebSocket { constructor(u) { const h = ++n < 4 ? far : at; super(u.replace(at, h), { origin: `http://${h}` }); socks.add(this); this.on('error', () => {}); } }
  const w = word(), a = relayLine(url, w, 'a', quick), b = relayLine(url, w, 'b', { ...quick, Socket: Lost }); await until(() => a.open && b.open, 'met', 2500); assert.ok(n >= 4); a.close(); b.close(); other.closeAllConnections(); other.close();
});
test('a line that dies without a word is noticed and replaced', async () => {
  const w = word(), a = line(w, 'a'), b = line(w, 'b'); await until(() => a.c.open && b.c.open, 'open'); const l = [...lines.values()][0]; l.a.pause(); l.a.send = () => {}; l.b.pause(); l.b.send = () => {}; a.c.send({ n: 1 }); b.c.send({ n: 2 }); await until(() => b.got.length && a.got.length, 'through again', 3000); assert.deepEqual([a.got, b.got], [[{ n: 2 }], [{ n: 1 }]]); assert.ok(!a.shut && !b.shut); a.c.close(); await until(() => b.shut, 'end');
});
test('a message that got lost while the other one was calling again does not break the order', async () => {
  const w = word(), a = line(w, 'a'), b = line(w, 'b'); await until(() => a.c.open && b.c.open, 'open'); const l = [...lines.values()][0], send = l.b.send; l.b.send = d => { if (!String(d).startsWith('[1,')) send.call(l.b, d); }; for (let n = 1; n < 6; n++) a.c.send({ n }); await wait(40); assert.equal(b.got.length, 0, 'waits for the first'); l.b.terminate(); await until(() => b.got.length === 5, 'all', 3000); assert.deepEqual(b.got.map(m => m.n), [1, 2, 3, 4, 5]); a.c.close(); await until(() => b.shut, 'end');
});
test('nobody there, another website, a made-up word: no line', async () => {
  const a = line(word(), 'a'); await until(() => a.shut, 'gives up', 4000); assert.ok(!a.c.open);
  for (const [u, origin] of [[`${url}?c=${word()}&s=a`, 'https://other.example'], [`${url}?c=short&s=a`, `http://${at}`], [`${url}?c=${word()}&s=c`, `http://${at}`]]) await new Promise((ok, no) => { const s = new WebSocket(u, { origin }); s.on('open', () => no(Error('let in'))); s.on('error', ok); });
});
test('networks block direct play: the friend joins through the relay, they race, and the room survives its host', async () => {
  const w = wire(), relay = (t, s) => relayLine(url, t, s, quick), P = name => { const p = player(w, name, relay); p.n.T.direct = 60; return p; }; w.wall.on = true;
  const h = P('Host'), g = P('Guest'); h.n.host(h.cfg, 'coast'); await until(() => h.n.players.length && h.n.code, 'room'); await until(() => w.rooms.size, 'listed'); h.n.setPlay({ mode: 'classic', duo: true }, 'coast'); g.n.join(h.n.code, g.cfg); await until(() => h.n.players.length === 2 && g.n.players.length === 2, 'joined', 4000); assert.ok(g.n.play.duo);
  h.n.go(h.n.players); await until(() => g.has('go'), 'go'); h.n.ready(); g.n.ready(); await until(() => h.has('start') && g.has('start'), 'start'); h.n.states([[0], [1]]); g.n.states([[1]]); g.n.event({ k: 'horn' }); await until(() => g.has('s') && h.has('s') && h.has('ev'), 'news'); assert.equal(h.of('ev')[0][1].id, 1);
  h.n.leave(); await until(() => g.n.role === 'host', 'carries on alone', 8000); g.n.leave(); await until(() => !lines.size, 'lines closed');
});
