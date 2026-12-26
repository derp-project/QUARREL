import test from 'node:test';
import assert from 'node:assert/strict';
import { runMatch } from '../src/mars-vm/trace.js';
import { createModeAdapters, MODE_FLAGS } from '../src/modes/adapters/index.js';

const warriorA = { name: 'Alpha', source: 'MOV 0, 1' };
const warriorB = { name: 'Bravo', source: 'ADD #4, 3\nMOV 2, 2\nJMP -2\nDAT #0, #0' };
const settings = { coreSize: 96, maxCycles: 160, processLimit: 24 };
const seed = 11;

test('local adapter compileAndRunFromEditor plays the same match as runMatch', async () => {
  const adapters = createModeAdapters();
  const direct = runMatch(warriorA, warriorB, settings, seed);
  const adapted = await adapters.local.compileAndRunFromEditor({
    warriorA,
    warriorB,
    settings,
    seed
  });

  assert.equal(direct.ok, true);
  assert.equal(adapted.ok, true);
  assert.deepEqual(adapted.player.result, direct.trace.result);
  assert.deepEqual(adapted.player.seek(160), direct.trace.frames.at(-1));
  assert.equal((await adapters.local.getReplay(adapted.matchId)).player, adapted.player);
});

test('players are offered only Local, with Postal enabled and Live off', () => {
  const offered = Object.keys(MODE_FLAGS).filter((mode) => MODE_FLAGS[mode].visible);
  assert.deepEqual(offered, ['local']);
  assert.equal(MODE_FLAGS.postal.enabled, true);
  assert.equal(MODE_FLAGS.live.enabled, false);
});
