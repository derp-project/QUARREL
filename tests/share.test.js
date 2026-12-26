import test from 'node:test';
import assert from 'node:assert/strict';
import { runMatch } from '../src/mars-vm/trace.js';
import { decodeSharePayload, encodeSharePayload, makeSharePayload } from '../src/quarrel-ui/share.js';

test('share payload round-trips through URL-safe encoding', () => {
  const payload = makeSharePayload({
    warriorA: { name: 'Alpha', source: 'MOV 0, 1' },
    warriorB: { name: 'Bravo', source: 'DAT #0, #0' },
    settings: { coreSize: 96, maxCycles: 220, processLimit: 24, maxLength: 20, minDistance: 30 },
    seed: 42
  });
  const encoded = encodeSharePayload(payload);
  const decoded = decodeSharePayload(encoded);
  assert.deepEqual(decoded, payload);
});

test('deterministic traces produce stable replay frames', () => {
  const warriorA = { name: 'Alpha', source: 'MOV 0, 1' };
  const warriorB = { name: 'Bravo', source: 'ADD #4, 3\nMOV 2, 2\nJMP -2\nDAT #0, #0' };
  const settings = { coreSize: 96, maxCycles: 180, processLimit: 24 };

  const a = runMatch(warriorA, warriorB, settings, 7);
  const b = runMatch(warriorA, warriorB, settings, 7);

  assert.equal(a.ok, true);
  assert.equal(b.ok, true);
  assert.deepEqual(a.trace.frames, b.trace.frames);
});
