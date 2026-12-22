import test from 'node:test';
import assert from 'node:assert/strict';
import { retry, once, trouble } from '../src/load.js';
console.warn = () => {};
test('a shaky download is tried again, a dead one gives up, a silent one times out', async () => {
  let n = 0; assert.equal(await retry('a', async () => { if (++n < 3) throw new Error('x'); return 'ok'; }, { gap: 1 }), 'ok'); assert.equal(n, 3);
  n = 0; await assert.rejects(retry('b', async () => { n++; throw new Error('gone'); }, { gap: 1 }), /gone/); assert.equal(n, 3);
  await assert.rejects(retry('c', () => new Promise(() => {}), { tries: 2, limit: 15, gap: 1 }), /no answer/); for (let i = 0; i < 60; i++) await retry('d', async () => { throw 1; }, { tries: 1 }).catch(() => {}); assert.equal(trouble.length, 50);
});
test('the same file is asked for once, and again only after it failed', async () => {
  const m = new Map(); let n = 0, bad = true; const make = async () => { n++; if (bad) throw new Error('x'); return n; };
  const r = await Promise.allSettled([once(m, 'k', make), once(m, 'k', make)]); assert.equal(n, 1); assert.ok(r.every(x => x.status === 'rejected')); bad = false; assert.equal(await once(m, 'k', make), 2); assert.equal(await once(m, 'k', make), 2);
});
