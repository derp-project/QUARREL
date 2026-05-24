import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildReplayPayload,
  replayPayloadHash,
  serializeReplayPayload,
  sha256Hex
} from '../scripts/postal/lib/replay-integrity.mjs';

function makeTrace() {
  return {
    settings: { coreSize: 8, maxCycles: 10, processLimit: 4 },
    frames: [
      { cycle: 0, owners: [null, null], opcodes: ['DAT', 'DAT'], processes: [], writes: [], activeWarriorId: null, pc: null },
      { cycle: 1, owners: [0, 1], opcodes: ['MOV', 'DAT'], processes: [], writes: [0], activeWarriorId: 0, pc: 0 }
    ],
    events: [{ cycle: 0, warriorId: 0, pc: 0, opcode: 'MOV', writes: [0], nextPc: 1, spawned: null, died: false }],
    result: { winnerId: 0, reason: 'elimination', cycles: 1 }
  };
}

test('replay payload hash is deterministic for same payload', () => {
  const payloadA = buildReplayPayload('match_1', makeTrace());
  const payloadB = buildReplayPayload('match_1', makeTrace());
  assert.equal(replayPayloadHash(payloadA), replayPayloadHash(payloadB));
});

test('replay payload hash changes when trace changes', () => {
  const payloadA = buildReplayPayload('match_1', makeTrace());
  const changed = makeTrace();
  changed.frames[1].writes = [1];
  const payloadB = buildReplayPayload('match_1', changed);
  assert.notEqual(replayPayloadHash(payloadA), replayPayloadHash(payloadB));
});

test('serialize and hash helpers stay consistent', () => {
  const payload = buildReplayPayload('match_1', makeTrace());
  const serialized = serializeReplayPayload(payload);
  assert.equal(replayPayloadHash(payload), sha256Hex(serialized));
});
