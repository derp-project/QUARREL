import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { openReplay } from '../src/replay/replay.js';
import {
  enqueueMatch,
  getLeaderboard,
  getMatchStatus,
  getReplay,
  initLiveDatastore,
  processLiveJobsUntilIdle,
  submitWarrior
} from '../src/live/service.js';

function sha256(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

function warriorSubmission(login, warriorId, source) {
  return {
    contractVersion: 'v1',
    submissionId: `sub_${login}_${warriorId}_${Date.now().toString(36)}`,
    createdAt: new Date().toISOString(),
    author: {
      provider: 'github',
      login,
      id: 0
    },
    warrior: {
      warriorId,
      name: warriorId,
      source,
      sourceSha256: sha256(source),
      rulesetVersion: 'mvp-1'
    },
    provenance: {
      repository: 'local/live-test',
      ref: 'refs/heads/main',
      commitSha: '0'.repeat(40)
    }
  };
}

test('live service supports authoritative enqueue/process/replay flow', async () => {
  initLiveDatastore();

  const a = warriorSubmission('tester', `alpha-${Date.now().toString(36)}`, 'MOV 0, 1');
  const b = warriorSubmission('tester', `bravo-${Date.now().toString(36)}`, 'ADD #4, 3\nMOV 2, 2\nJMP -2\nDAT #0, #0');
  assert.equal(submitWarrior(a).ok, true);
  assert.equal(submitWarrior(b).ok, true);

  const matchId = `live_test_${Date.now().toString(36)}`;
  const spec = {
    contractVersion: 'v1',
    matchId,
    mode: 'live',
    requestedBy: 'tester',
    requestedAt: new Date().toISOString(),
    rulesetVersion: 'mvp-1',
    seed: 77,
    settings: { coreSize: 96, maxCycles: 160, processLimit: 24 },
    warriorARef: {
      warriorId: a.warrior.warriorId,
      ownerLogin: a.author.login,
      sourceSha256: a.warrior.sourceSha256
    },
    warriorBRef: {
      warriorId: b.warrior.warriorId,
      ownerLogin: b.author.login,
      sourceSha256: b.warrior.sourceSha256
    }
  };

  const enqueued = enqueueMatch(spec, { idempotencyKey: `idemp:${matchId}` });
  assert.equal(enqueued.ok, true);
  const deduped = enqueueMatch(spec, { idempotencyKey: `idemp:${matchId}` });
  assert.equal(deduped.ok, true);
  assert.equal(deduped.deduped, true);

  const processed = processLiveJobsUntilIdle(8);
  assert.equal(processed.ok, true);

  const status = getMatchStatus(matchId);
  assert.equal(status.ok, true);
  assert.equal(status.status, 'completed');

  const replay = getReplay(matchId);
  assert.equal(replay.ok, true);
  assert.equal(replay.replay.spec.matchId, matchId);
  assert.deepEqual((await openReplay(replay.replay, status.result)).errors, []);

  const ladder = getLeaderboard();
  assert.equal(ladder.ok, true);
  assert.ok(Array.isArray(ladder.leaderboard.entries));
  assert.ok(ladder.leaderboard.entries.length >= 2);
});
