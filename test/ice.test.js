import test from 'node:test';
import assert from 'node:assert/strict';
import { STUN, iceServers } from '../src/ice.js';
import { createNet } from '../src/net.js';
const relay = { urls: 'turn:relay.example:80', username: 'u', credential: 'c' }, says = (j, ok = true) => async () => ({ ok, status: ok ? 200 : 401, json: async () => j });
test('relay servers are added when the service answers, and direct play survives when it does not', async () => {
  assert.equal(await iceServers(''), STUN);
  assert.deepEqual(await iceServers('x', says([{ urls: 'stun:a' }, relay])), [...STUN, relay]); assert.deepEqual(await iceServers('x', says({ iceServers: relay })), [...STUN, relay]);
  for (const bad of [says({ error: 'key' }), says([relay], false), says(null), async () => { throw Error('offline'); }]) assert.equal(await iceServers('x', bad), STUN);
});
test('host and guest both hand the servers to the connection', async () => {
  const seen = []; class Peer { constructor(id, o) { seen.push(o?.config?.iceServers); } on() {} destroy() {} }
  const on = new Proxy({}, { get: () => () => {} }), n = createNet(on, async () => Peer, async () => [relay]), rest = () => new Promise(r => setTimeout(r, 5));
  n.host({}, 'coast'); await rest(); n.leave(); n.join('ABCDE', {}); await rest(); n.leave(); assert.deepEqual(seen, [[relay], [relay]]);
});
