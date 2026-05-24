import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { runMatch } from '../src/mars-vm/trace.js';
import { validateMatchResult, validateReplayRef } from '../src/contracts/v1/validators.js';

function sha256(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

function makePostalLikeArtifacts(matchId, spec, trace) {
  const replayPayload = { matchId, trace };
  const replayRef = {
    contractVersion: 'v1',
    replayId: `replay_${matchId}`,
    matchId,
    traceFormat: 'quarrel-trace-v1',
    traceSha256: sha256(JSON.stringify(replayPayload)),
    frameCount: trace.frames.length,
    eventCount: trace.events.length,
    storage: {
      provider: 'github-pages',
      uri: `replays/${matchId}.json`,
      expiresAt: null
    }
  };
  const winner = trace.result.winnerId == null ? 'draw' : trace.result.winnerId === 0 ? 'A' : 'B';
  const result = {
    contractVersion: 'v1',
    matchId,
    specSha256: sha256(JSON.stringify(spec)),
    status: 'completed',
    winner,
    reason: trace.result.reason,
    cycles: trace.result.cycles,
    simulatorVersion: 'quarrel-sim-v1',
    generatedAt: new Date().toISOString(),
    generatedBy: {
      system: 'github-actions',
      runId: 'run_1',
      commitSha: '0'.repeat(40)
    },
    replayRef
  };
  return { result, replayRef };
}

function makeLiveLikeArtifacts(matchId, spec, trace) {
  const replayPayload = { matchId, trace };
  const replayRef = {
    contractVersion: 'v1',
    replayId: `live_replay_${matchId}`,
    matchId,
    traceFormat: 'quarrel-trace-v1',
    traceSha256: sha256(JSON.stringify(replayPayload)),
    frameCount: trace.frames.length,
    eventCount: trace.events.length,
    storage: {
      provider: 'http',
      uri: `/api/live/replays/${matchId}`,
      expiresAt: null
    }
  };
  const winner = trace.result.winnerId == null ? 'draw' : trace.result.winnerId === 0 ? 'A' : 'B';
  const result = {
    contractVersion: 'v1',
    matchId,
    specSha256: sha256(JSON.stringify(spec)),
    status: 'completed',
    winner,
    reason: trace.result.reason,
    cycles: trace.result.cycles,
    simulatorVersion: 'quarrel-sim-v1',
    generatedAt: new Date().toISOString(),
    generatedBy: {
      system: 'live-worker',
      runId: 'job_1',
      commitSha: '0'.repeat(40)
    },
    replayRef
  };
  return { result, replayRef };
}

test('postal and live artifacts conform to same contract schema', () => {
  const matchId = `parity_${Date.now().toString(36)}`;
  const spec = {
    contractVersion: 'v1',
    matchId,
    mode: 'live',
    requestedBy: 'tester',
    requestedAt: new Date().toISOString(),
    rulesetVersion: 'mvp-1',
    seed: 5,
    settings: { coreSize: 96, maxCycles: 160, processLimit: 24 },
    warriorARef: { warriorId: 'a', ownerLogin: 'alice', sourceSha256: 'a'.repeat(64) },
    warriorBRef: { warriorId: 'b', ownerLogin: 'bob', sourceSha256: 'b'.repeat(64) }
  };
  const trace = runMatch(
    { name: 'A', source: 'MOV 0, 1' },
    { name: 'B', source: 'ADD #4, 3\nMOV 2, 2\nJMP -2\nDAT #0, #0' },
    spec.settings,
    spec.seed
  ).trace;

  const postal = makePostalLikeArtifacts(matchId, spec, trace);
  const live = makeLiveLikeArtifacts(matchId, spec, trace);

  assert.equal(validateReplayRef(postal.replayRef).ok, true);
  assert.equal(validateReplayRef(live.replayRef).ok, true);
  assert.equal(validateMatchResult(postal.result).ok, true);
  assert.equal(validateMatchResult(live.result).ok, true);

  const keys = Object.keys(postal.result).sort();
  assert.deepEqual(Object.keys(live.result).sort(), keys);
});
