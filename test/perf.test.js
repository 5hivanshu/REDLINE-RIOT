import test from 'node:test';
import assert from 'node:assert/strict';
import { bounded, stats } from '../src/perf.js';
test('frame numbers are what they say', () => { const s = stats([...Array(99).fill(10), 50]); assert.equal(s.med, 10); assert.equal(s.low1, 20); assert.equal(s.fps, 96.2); assert.equal(s.worst[0], 50); assert.equal(stats([]).n, 0); });
test('the list of stutters never grows past its size and keeps the newest', () => { const b = bounded(5); for (let i = 0; i < 50; i++) b.put(i); assert.deepEqual(b.l, [45, 46, 47, 48, 49]); });
