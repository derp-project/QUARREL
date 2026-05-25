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

function makeLocalLikeArtifacts(matchId, spec, trace) {
  const replayPayload = { matchId, trace };
  const replayRef = {
    contractVersion: 'v1',
    replayId: `local_replay_${matchId}`,
    matchId,
    traceFormat: 'quarrel-trace-v1',
    traceSha256: sha256(JSON.stringify(replayPayload)),
    frameCount: trace.frames.length,
    eventCount: trace.events.length,
    storage: {
      provider: 'http',
      uri: `/local/replays/${matchId}`,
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
      system: 'local',
      runId: 'local_1',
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

test('local/postal/live artifacts stay contract-compatible across rulesets/profiles/start-policy', () => {
  const builders = {
    local: makeLocalLikeArtifacts,
    postal: makePostalLikeArtifacts,
    live: makeLiveLikeArtifacts
  };
  const modes = ['local', 'postal', 'live'];
  const profileCases = [
    { instructionSet: 'cwg-84', instructionProfile: 'default' },
    { instructionSet: 'icws-94', instructionProfile: 'default' },
    { instructionSet: 'icws-94', instructionProfile: '94nop' }
  ];

  profileCases.forEach(({ instructionSet, instructionProfile }) => {
    const matchIdBase = `parity_${instructionSet.replace('-', '')}_${instructionProfile}_${Date.now().toString(36)}`;
    const settings = {
      coreSize: 96,
      maxCycles: 160,
      processLimit: 24,
      instructionSet,
      instructionProfile,
      startPolicy: 'seeded-randomized'
    };
    const seed = 5;
    const traceExecution = runMatch(
      { name: 'A', source: 'MOV 0, 1' },
      { name: 'B', source: 'ADD #4, 3\nMOV 2, 2\nJMP -2\nDAT #0, #0' },
      settings,
      seed
    );
    assert.equal(traceExecution.ok, true, traceExecution.errors.join('; '));
    const trace = traceExecution.trace;

    const artifacts = modes.map((mode) => {
      const matchId = `${matchIdBase}_${mode}`;
      const spec = {
        contractVersion: 'v1',
        matchId,
        mode,
        requestedBy: 'tester',
        requestedAt: new Date().toISOString(),
        rulesetVersion: `spec-${instructionSet}-${instructionProfile}`,
        seed,
        settings,
        warriorARef: { warriorId: 'a', ownerLogin: 'alice', sourceSha256: 'a'.repeat(64) },
        warriorBRef: { warriorId: 'b', ownerLogin: 'bob', sourceSha256: 'b'.repeat(64) }
      };
      return { mode, ...builders[mode](matchId, spec, trace) };
    });

    artifacts.forEach((artifact) => {
      assert.equal(
        validateReplayRef(artifact.replayRef).ok,
        true,
        `${instructionSet}/${instructionProfile} ${artifact.mode} replayRef invalid`
      );
      assert.equal(
        validateMatchResult(artifact.result).ok,
        true,
        `${instructionSet}/${instructionProfile} ${artifact.mode} matchResult invalid`
      );
    });

    const expectedResultKeys = Object.keys(artifacts[0].result).sort();
    artifacts.forEach((artifact) => {
      assert.deepEqual(Object.keys(artifact.result).sort(), expectedResultKeys);
      assert.equal(artifact.result.winner, artifacts[0].result.winner);
      assert.equal(artifact.result.reason, artifacts[0].result.reason);
      assert.equal(artifact.result.cycles, artifacts[0].result.cycles);
    });
  });
});
