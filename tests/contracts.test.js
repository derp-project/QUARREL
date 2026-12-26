import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateContract,
  validateLeaderboardEntry,
  validateMatchResult,
  validateMatchSpec,
  validateReplayRef,
  validateWarriorSubmission
} from '../src/contracts/v1/validators.js';

const HEX64 = 'a'.repeat(64);
const HEX40 = 'b'.repeat(40);
const NOW = '2026-05-23T12:00:00.000Z';

function makeReplayRef() {
  return {
    contractVersion: 'v1',
    replayId: 'replay_123',
    matchId: 'match_123',
    traceFormat: 'quarrel-trace-v1',
    traceSha256: HEX64,
    frameCount: 50,
    eventCount: 49,
    storage: {
      provider: 'github-artifact',
      uri: 'https://example.com/replays/replay_123.json',
      expiresAt: null
    }
  };
}

function makeWarriorSubmission() {
  return {
    contractVersion: 'v1',
    submissionId: 'sub_001',
    createdAt: NOW,
    author: { provider: 'github', login: 'alice', id: 101 },
    warrior: {
      warriorId: 'warrior_alpha',
      name: 'Alpha',
      source: 'MOV 0, 1',
      sourceSha256: HEX64,
      rulesetVersion: 'mvp-1'
    },
    provenance: {
      repository: 'alice/quarrel-fork',
      ref: 'refs/heads/main',
      commitSha: HEX40
    }
  };
}

function makeMatchSpec() {
  return {
    contractVersion: 'v1',
    matchId: 'match_123',
    mode: 'postal',
    requestedBy: 'alice',
    requestedAt: NOW,
    rulesetVersion: 'mvp-1',
    seed: 1337,
    settings: {
      coreSize: 128,
      maxCycles: 600,
      processLimit: 32,
      instructionSet: 'icws-94',
      instructionProfile: 'default',
      startPolicy: 'deterministic-fixed'
    },
    warriorARef: {
      warriorId: 'warrior_alpha',
      ownerLogin: 'alice',
      sourceSha256: HEX64
    },
    warriorBRef: {
      warriorId: 'warrior_bravo',
      ownerLogin: 'bob',
      sourceSha256: HEX64
    }
  };
}

function makeMatchResult() {
  return {
    contractVersion: 'v1',
    matchId: 'match_123',
    specSha256: HEX64,
    status: 'completed',
    winner: 'A',
    reason: 'elimination',
    cycles: 412,
    simulatorVersion: 'quarrel-sim@abc123',
    generatedAt: NOW,
    generatedBy: {
      system: 'github-actions',
      runId: 'run_8899',
      commitSha: HEX40
    },
    replayRef: makeReplayRef()
  };
}

function makeLeaderboardEntry() {
  return {
    contractVersion: 'v1',
    ladderId: 'postal-main',
    season: '2026-S1',
    rank: 1,
    warriorId: 'warrior_alpha',
    ownerLogin: 'alice',
    rating: 1520.5,
    wins: 10,
    losses: 3,
    draws: 2,
    matchesPlayed: 15,
    updatedAt: NOW
  };
}

test('v1 contract validators accept canonical valid payloads', () => {
  assert.equal(validateWarriorSubmission(makeWarriorSubmission()).ok, true);
  assert.equal(validateMatchSpec(makeMatchSpec()).ok, true);
  assert.equal(validateReplayRef(makeReplayRef()).ok, true);
  assert.equal(validateMatchResult(makeMatchResult()).ok, true);
  assert.equal(validateLeaderboardEntry(makeLeaderboardEntry()).ok, true);
});

test('v1 contract validators reject obvious invalid payloads', () => {
  const badSubmission = makeWarriorSubmission();
  badSubmission.warrior.sourceSha256 = 'zzz';
  assert.equal(validateWarriorSubmission(badSubmission).ok, false);

  const badSpec = makeMatchSpec();
  badSpec.seed = -1;
  assert.equal(validateMatchSpec(badSpec).ok, false);

  const badProfileSpec = makeMatchSpec();
  badProfileSpec.settings.instructionProfile = '94nop';
  badProfileSpec.settings.instructionSet = 'cwg-84';
  assert.equal(validateMatchSpec(badProfileSpec).ok, false);

  const spacing = (settings) => {
    const spec = makeMatchSpec();
    Object.assign(spec.settings, settings);
    return validateMatchSpec(spec).ok;
  };
  assert.equal(spacing({ maxLength: 20, minDistance: 64 }), true);
  assert.equal(spacing({ maxLength: 20 }), true);
  assert.equal(spacing({ maxLength: 20, minDistance: 65 }), false);
  assert.equal(spacing({ maxLength: 21, minDistance: 20 }), false);
  assert.equal(spacing({ minDistance: 20 }), false);
  assert.equal(spacing({ maxLength: '20' }), false);

  const badReplay = makeReplayRef();
  badReplay.storage.provider = 'ftp';
  assert.equal(validateReplayRef(badReplay).ok, false);

  const badResult = makeMatchResult();
  badResult.replayRef.contractVersion = 'v2';
  assert.equal(validateMatchResult(badResult).ok, false);

  const badLadder = makeLeaderboardEntry();
  badLadder.matchesPlayed = 99;
  assert.equal(validateLeaderboardEntry(badLadder).ok, false);
});

test('generic validateContract routes to named validators', () => {
  const spec = makeMatchSpec();
  const ok = validateContract('MatchSpec', spec);
  assert.equal(ok.ok, true);

  const unknown = validateContract('NopeContract', {});
  assert.equal(unknown.ok, false);
});
