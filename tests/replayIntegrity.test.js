import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { recordMatch, sha256Hex } from '../scripts/postal/lib/replay-integrity.mjs';
import { createMatchPlayer } from '../src/mars-vm/player.js';
import { runMatch } from '../src/mars-vm/trace.js';
import { openReplay } from '../src/replay/replay.js';
import { SIMULATOR_VERSION } from '../src/simulator/types.js';

const PAPER = fs.readFileSync('tests/fixtures/warriors/photocopier.red', 'utf8');
const DWARF = 'ADD #4, 3\nMOV 2, @2\nJMP -2\nDAT #0, #0';
const SETTINGS = { coreSize: 800, maxCycles: 700, processLimit: 16, startPolicy: 'seeded-randomized' };

function makeSpec(sourceA, sourceB, overrides = {}) {
  return {
    contractVersion: 'v1',
    matchId: 'm1',
    mode: 'postal',
    requestedBy: 'alice',
    requestedAt: '2026-05-23T12:00:00.000Z',
    rulesetVersion: 'mvp-1',
    seed: 7,
    settings: SETTINGS,
    warriorARef: { ownerLogin: 'alice', warriorId: 'a', sourceSha256: sha256Hex(sourceA) },
    warriorBRef: { ownerLogin: 'bob', warriorId: 'b', sourceSha256: sha256Hex(sourceB) },
    ...overrides
  };
}

function record(overrides) {
  const recording = recordMatch(makeSpec(PAPER, DWARF, overrides), [
    { name: 'a', source: PAPER },
    { name: 'b', source: DWARF }
  ]);
  assert.equal(recording.ok, true, recording.errors.join('; '));
  // Replays are read back from JSON files.
  return JSON.parse(JSON.stringify(recording.replay));
}

test('player frames and events equal the fully recorded trace, in both directions', () => {
  const warriors = [{ name: 'a', source: PAPER }, { name: 'b', source: DWARF }];
  const { trace } = runMatch(...warriors, SETTINGS, 7);
  const { player } = createMatchPlayer(...warriors, SETTINGS, 7);
  assert.ok(trace.events.some((event) => event.spawned != null));
  assert.equal(player.lastFrame, trace.frames.length - 1);
  assert.deepEqual(player.result, trace.result);

  const check = (index) => {
    assert.deepEqual(player.seek(index), trace.frames[index]);
    assert.deepEqual(player.currentEvent(), trace.events[index - 1] ?? null);
    for (const id of [0, 1]) {
      const expected = trace.events.slice(0, index).filter((event) => event.warriorId === id).slice(-9);
      assert.deepEqual(player.recentEvents(id, 9), expected);
    }
  };
  trace.frames.forEach((_, index) => check(index));
  const middle = Math.floor(player.lastFrame / 2);
  [middle, middle - 1, 0, 1, player.lastFrame].forEach(check);
  assert.deepEqual(player.seek(1e9), trace.frames.at(-1));
});

test('a recorded replay is small and re-runs to the same battle', async () => {
  const replay = record();
  assert.ok(JSON.stringify(replay).length < 5000);
  const opened = await openReplay(replay);
  assert.deepEqual(opened.errors, []);
  assert.equal(opened.player.seed, 7);
  assert.deepEqual(record(), replay);
});

test('replays that were altered or cannot be reproduced are refused', async () => {
  const cases = [
    [(replay) => (replay.spec.seed = 8), /different battle/],
    [(replay) => (replay.spec.settings.processLimit = 8), /different battle/],
    [(replay) => (replay.warriors[1].source += '\nDAT 1, 1'), /not the version that was queued/],
    [(replay) => (replay.winner = replay.winner === 'A' ? 'B' : 'A'), /different battle/],
    [(replay) => (replay.spec.settings.maxCycles = 1e9), /too large/],
    [(replay) => replay.warriors.pop(), /two warriors/],
    [(replay) => (replay.format = undefined), /Unsupported replay format/],
    [
      (replay) => {
        replay.simulatorVersion = 'quarrel-sim-v1';
        replay.traceSha256 = '0'.repeat(64);
      },
      new RegExp(`recorded by quarrel-sim-v1, and ${SIMULATOR_VERSION} plays it differently`)
    ]
  ];
  for (const [alter, message] of cases) {
    const replay = record();
    alter(replay);
    const opened = await openReplay(replay);
    assert.equal(opened.ok, false);
    assert.match(opened.errors[0], message);
  }
});
