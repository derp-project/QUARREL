import crypto from 'node:crypto';
import { runMatch } from '../mars-vm/trace.js';
import {
  validateLeaderboardEntry,
  validateMatchResult,
  validateMatchSpec,
  validateReplayRef,
  validateWarriorSubmission
} from '../contracts/v1/validators.js';
import { traceLimitError } from '../simulator/limits.js';
import { SIMULATOR_VERSION } from '../simulator/types.js';
import { loadLiveDb, saveLiveDb } from './datastore.js';
import { buildReplayPayload, replayPayloadHash } from '../../scripts/postal/lib/replay-integrity.mjs';

const MAX_JOB_ATTEMPTS = 3;
const RETRY_DELAY_MS = 15_000;

function nowIso() {
  return new Date().toISOString();
}

function randomId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function upsertWarriorRecord(db, submission) {
  const ownerLogin = submission.author.login;
  const warriorId = submission.warrior.warriorId;
  const existingIdx = db.warriors.findIndex((entry) => entry.ownerLogin === ownerLogin && entry.warriorId === warriorId);
  const base = {
    ownerLogin,
    warriorId,
    name: submission.warrior.name,
    source: submission.warrior.source,
    sourceSha256: submission.warrior.sourceSha256,
    rulesetVersion: submission.warrior.rulesetVersion,
    updatedAt: nowIso(),
    createdAt: nowIso()
  };
  if (existingIdx >= 0) {
    const prev = db.warriors[existingIdx];
    db.warriors.splice(existingIdx, 1, { ...prev, ...base, createdAt: prev.createdAt });
    return db.warriors[existingIdx];
  }
  db.warriors.push(base);
  return base;
}

function findWarrior(db, ref) {
  return db.warriors.find(
    (entry) =>
      entry.ownerLogin === ref.ownerLogin &&
      entry.warriorId === ref.warriorId &&
      entry.sourceSha256.toLowerCase() === ref.sourceSha256.toLowerCase()
  );
}

function ensureRating(db, ownerLogin, warriorId) {
  const idx = db.ratings.findIndex((entry) => entry.ownerLogin === ownerLogin && entry.warriorId === warriorId);
  if (idx >= 0) {
    const existing = db.ratings[idx];
    if (!Number.isInteger(existing.rank) || existing.rank < 1) {
      existing.rank = 1;
    }
    return existing;
  }
  const fresh = {
    contractVersion: 'v1',
    ladderId: 'live-alpha',
    season: '2026-S1',
    rank: 1,
    warriorId,
    ownerLogin,
    rating: 1000,
    wins: 0,
    losses: 0,
    draws: 0,
    matchesPlayed: 0,
    updatedAt: nowIso()
  };
  db.ratings.push(fresh);
  return fresh;
}

function updateRatings(db, spec, winner) {
  const a = ensureRating(db, spec.warriorARef.ownerLogin, spec.warriorARef.warriorId);
  const b = ensureRating(db, spec.warriorBRef.ownerLogin, spec.warriorBRef.warriorId);

  if (winner === 'A') {
    a.wins += 1;
    a.rating += 12;
    b.losses += 1;
    b.rating -= 12;
  } else if (winner === 'B') {
    b.wins += 1;
    b.rating += 12;
    a.losses += 1;
    a.rating -= 12;
  } else {
    a.draws += 1;
    b.draws += 1;
    a.rating += 2;
    b.rating += 2;
  }

  [a, b].forEach((entry) => {
    if (!Number.isInteger(entry.rank) || entry.rank < 1) {
      entry.rank = 1;
    }
    entry.matchesPlayed = entry.wins + entry.losses + entry.draws;
    entry.updatedAt = nowIso();
    const check = validateLeaderboardEntry(entry);
    if (!check.ok) {
      throw new Error(`live rating invalid for ${entry.ownerLogin}/${entry.warriorId}: ${check.errors.join('; ')}`);
    }
  });

  db.ratings.sort((left, right) => right.rating - left.rating);
  db.ratings.forEach((entry, idx) => {
    entry.rank = idx + 1;
  });
}

function buildLiveReplay(matchId, trace, generatedBy) {
  const payload = buildReplayPayload(matchId, trace);
  const replayRef = {
    contractVersion: 'v1',
    replayId: `live_replay_${matchId}`,
    matchId,
    traceFormat: trace.traceFormat,
    traceSha256: replayPayloadHash(payload),
    frameCount: trace.frames.length,
    eventCount: trace.events.length,
    storage: {
      provider: 'http',
      uri: `/api/live/replays/${matchId}`,
      expiresAt: null
    }
  };
  const check = validateReplayRef(replayRef);
  if (!check.ok) {
    throw new Error(`live replayRef invalid: ${check.errors.join('; ')}`);
  }
  return {
    replayRef,
    replayPayload: payload,
    generatedBy
  };
}

function winnerFromTrace(trace) {
  if (trace.result.winnerId == null) return 'draw';
  return trace.result.winnerId === 0 ? 'A' : 'B';
}

function processMatch(db, matchRecord, job) {
  const spec = matchRecord.spec;
  const warriorA = findWarrior(db, spec.warriorARef);
  const warriorB = findWarrior(db, spec.warriorBRef);
  if (!warriorA || !warriorB) {
    throw new Error('one or both warrior refs not found in live datastore');
  }

  const execution = runMatch(
    { name: warriorA.name, source: warriorA.source },
    { name: warriorB.name, source: warriorB.source },
    spec.settings,
    spec.seed
  );
  if (!execution.ok) {
    throw new Error(`live match execution failed: ${execution.errors.join('; ')}`);
  }

  const generatedBy = {
    system: 'live-worker',
    runId: job.jobId,
    commitSha: process.env.GITHUB_SHA || '0'.repeat(40)
  };
  const replay = buildLiveReplay(spec.matchId, execution.trace, generatedBy);
  const winner = winnerFromTrace(execution.trace);
  const result = {
    contractVersion: 'v1',
    matchId: spec.matchId,
    specSha256: sha256(JSON.stringify(spec)),
    status: 'completed',
    winner,
    reason: execution.trace.result.reason,
    cycles: execution.trace.result.cycles,
    simulatorVersion: SIMULATOR_VERSION,
    generatedAt: nowIso(),
    generatedBy,
    replayRef: replay.replayRef
  };
  const resultCheck = validateMatchResult(result);
  if (!resultCheck.ok) {
    throw new Error(`live matchResult invalid: ${resultCheck.errors.join('; ')}`);
  }

  const replayIdx = db.replays.findIndex((entry) => entry.matchId === spec.matchId);
  const replayRecord = {
    matchId: spec.matchId,
    replayRef: replay.replayRef,
    replayPayload: replay.replayPayload,
    updatedAt: nowIso()
  };
  if (replayIdx >= 0) db.replays.splice(replayIdx, 1, replayRecord);
  else db.replays.push(replayRecord);

  matchRecord.result = result;
  matchRecord.status = 'completed';
  matchRecord.updatedAt = nowIso();
  updateRatings(db, spec, winner);
}

function canRun(job) {
  if (job.status !== 'pending') return false;
  if (!job.nextAttemptAt) return true;
  return Date.now() >= Date.parse(job.nextAttemptAt);
}

export function initLiveDatastore() {
  const db = loadLiveDb();
  saveLiveDb(db);
  return { ok: true, stats: liveStats(db) };
}

export function liveStats(db = loadLiveDb()) {
  return {
    warriors: db.warriors.length,
    matches: db.matches.length,
    jobs: db.jobs.length,
    pendingJobs: db.jobs.filter((entry) => entry.status === 'pending').length,
    completedMatches: db.matches.filter((entry) => entry.status === 'completed').length
  };
}

export function submitWarrior(submission) {
  const check = validateWarriorSubmission(submission);
  if (!check.ok) return { ok: false, errors: check.errors };

  const db = loadLiveDb();
  const warrior = upsertWarriorRecord(db, submission);
  saveLiveDb(db);
  return { ok: true, warrior };
}

export function enqueueMatch(spec, options = {}) {
  const check = validateMatchSpec(spec);
  if (!check.ok) return { ok: false, errors: check.errors };

  const limitError = traceLimitError(spec.settings);
  if (limitError) return { ok: false, errors: [limitError] };

  const idempotencyKey = options.idempotencyKey || `match:${spec.matchId}`;
  const db = loadLiveDb();
  const existing = db.matches.find((entry) => entry.idempotencyKey === idempotencyKey || entry.matchId === spec.matchId);
  if (existing) {
    return { ok: true, deduped: true, matchId: existing.matchId, status: existing.status };
  }

  const matchRecord = {
    matchId: spec.matchId,
    idempotencyKey,
    spec,
    status: 'queued',
    attempts: 0,
    maxAttempts: options.maxAttempts || MAX_JOB_ATTEMPTS,
    createdAt: nowIso(),
    updatedAt: nowIso()
  };
  db.matches.push(matchRecord);
  db.jobs.push({
    jobId: randomId('job'),
    type: 'run_match',
    matchId: spec.matchId,
    status: 'pending',
    attempts: 0,
    maxAttempts: matchRecord.maxAttempts,
    nextAttemptAt: nowIso(),
    lastError: null,
    createdAt: nowIso(),
    updatedAt: nowIso()
  });
  saveLiveDb(db);
  return { ok: true, deduped: false, matchId: spec.matchId, status: 'queued' };
}

export function getMatchStatus(matchId) {
  const db = loadLiveDb();
  const match = db.matches.find((entry) => entry.matchId === matchId);
  if (!match) return { ok: false, errors: ['match not found'] };
  return {
    ok: true,
    matchId,
    status: match.status,
    result: match.result || null,
    attempts: match.attempts || 0
  };
}

export function getReplay(matchId) {
  const db = loadLiveDb();
  const replay = db.replays.find((entry) => entry.matchId === matchId);
  if (!replay) return { ok: false, errors: ['replay not found'] };
  return {
    ok: true,
    matchId,
    replay: replay.replayPayload,
    replayRef: replay.replayRef
  };
}

export function getLeaderboard() {
  const db = loadLiveDb();
  return {
    ok: true,
    leaderboard: {
      ladderId: 'live-alpha',
      season: '2026-S1',
      updatedAt: nowIso(),
      entries: [...db.ratings]
    }
  };
}

export function processNextLiveJob() {
  const db = loadLiveDb();
  const job = db.jobs.find((entry) => canRun(entry));
  if (!job) {
    return { ok: true, processed: false, reason: 'no_pending_jobs' };
  }

  const match = db.matches.find((entry) => entry.matchId === job.matchId);
  if (!match) {
    job.status = 'failed';
    job.lastError = 'match record missing';
    job.updatedAt = nowIso();
    saveLiveDb(db);
    return { ok: false, processed: false, errors: ['match record missing for pending job'] };
  }

  job.status = 'running';
  job.updatedAt = nowIso();
  match.status = 'running';
  match.updatedAt = nowIso();

  try {
    processMatch(db, match, job);
    job.status = 'done';
    job.attempts += 1;
    job.updatedAt = nowIso();
    saveLiveDb(db);
    return { ok: true, processed: true, matchId: match.matchId, status: 'completed' };
  } catch (error) {
    match.result = null;
    job.attempts += 1;
    job.lastError = String(error.message || error);
    job.updatedAt = nowIso();
    match.attempts = job.attempts;
    match.updatedAt = nowIso();

    if (job.attempts >= (job.maxAttempts || MAX_JOB_ATTEMPTS)) {
      job.status = 'failed';
      match.status = 'failed';
    } else {
      job.status = 'pending';
      job.nextAttemptAt = new Date(Date.now() + RETRY_DELAY_MS).toISOString();
      match.status = 'queued';
    }
    saveLiveDb(db);
    return { ok: false, processed: true, matchId: match.matchId, errors: [job.lastError] };
  }
}

export function processLiveJobsUntilIdle(maxJobs = 20) {
  const outcomes = [];
  for (let i = 0; i < maxJobs; i += 1) {
    const step = processNextLiveJob();
    outcomes.push(step);
    if (!step.processed) break;
  }
  return {
    ok: true,
    outcomes,
    stats: liveStats()
  };
}
