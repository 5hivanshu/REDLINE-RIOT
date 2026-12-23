import test from 'node:test';
import assert from 'node:assert/strict';
import { VOICED } from '../src/abilityAudio.js';
import { SKILLS } from '../src/roster.js';
test('every skill has a voice of its own', () => { assert.deepEqual([...VOICED].sort(), Object.keys(SKILLS).sort()); });
