import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { buildReplayPayload, replayPayloadHash, serializeReplayPayload } from './lib/replay-integrity.mjs';
import { upsertReplayItem } from './lib/replay-index.mjs';
import { runMatch } from '../../src/mars-vm/trace.js';
import {
  validateLeaderboardEntry,
  validateMatchResult,
  validateMatchSpec,
  validateReplayRef
} from '../../src/contracts/v1/validators.js';

const ROOT = process.cwd();
const QUEUE_PATH = path.join(ROOT, 'ladder', 'match-queue.json');
const RESULTS_DIR = path.join(ROOT, 'results', 'matches');
const REPLAYS_DIR = path.join(ROOT, 'replays');
const REPLAY_INDEX_PATH = path.join(REPLAYS_DIR, 'index.json');
const LADDER_PATH = path.join(ROOT, 'ladder', 'current.json');
const MATCH_BUDGET = Number.parseInt(process.env.POSTAL_MATCH_BUDGET || '50', 10);

function sha256(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function readJson(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function loadWarriorSource(ownerLogin, warriorId) {
  const file = path.join(ROOT, 'warriors', ownerLogin, `${warriorId}.red`);
  if (!fs.existsSync(file)) {
    throw new Error(`Missing warrior source file: ${path.relative(ROOT, file)}`);
  }
  return fs.readFileSync(file, 'utf8');
}

function summarizeReplay(matchId, trace) {
  const replayPayload = buildReplayPayload(matchId, trace);
  const replayText = serializeReplayPayload(replayPayload);
  const replaySha = replayPayloadHash(replayPayload);
  const replayRef = {
    contractVersion: 'v1',
    replayId: `replay_${matchId}`,
    matchId,
    traceFormat: 'quarrel-trace-v1',
    traceSha256: replaySha,
    frameCount: trace.frames.length,
    eventCount: trace.events.length,
    storage: {
      provider: 'github-pages',
      uri: `replays/${matchId}.json`,
      expiresAt: null
    }
  };
  return { replayPayload, replayRef, replayText };
}

function updateLadder(leaderboard, matchSpec, matchResult) {
  const makeKey = (owner, warriorId) => `${owner}/${warriorId}`;
  const aKey = makeKey(matchSpec.warriorARef.ownerLogin, matchSpec.warriorARef.warriorId);
  const bKey = makeKey(matchSpec.warriorBRef.ownerLogin, matchSpec.warriorBRef.warriorId);
  const map = new Map((leaderboard.entries || []).map((entry) => [makeKey(entry.ownerLogin, entry.warriorId), entry]));

  function ensureEntry(key, ownerLogin, warriorId) {
    if (map.has(key)) return map.get(key);
    const fresh = {
      contractVersion: 'v1',
      ladderId: 'postal-main',
      season: '2026-S1',
      rank: 0,
      warriorId,
      ownerLogin,
      rating: 1000,
      wins: 0,
      losses: 0,
      draws: 0,
      matchesPlayed: 0,
      updatedAt: new Date().toISOString()
    };
    map.set(key, fresh);
    return fresh;
  }

  const a = ensureEntry(aKey, matchSpec.warriorARef.ownerLogin, matchSpec.warriorARef.warriorId);
  const b = ensureEntry(bKey, matchSpec.warriorBRef.ownerLogin, matchSpec.warriorBRef.warriorId);

  if (matchResult.winner === 'A') {
    a.wins += 1;
    b.losses += 1;
    a.rating += 12;
    b.rating -= 12;
  } else if (matchResult.winner === 'B') {
    b.wins += 1;
    a.losses += 1;
    b.rating += 12;
    a.rating -= 12;
  } else {
    a.draws += 1;
    b.draws += 1;
    a.rating += 2;
    b.rating += 2;
  }

  [a, b].forEach((entry) => {
    entry.matchesPlayed = entry.wins + entry.losses + entry.draws;
    entry.updatedAt = new Date().toISOString();
    const check = validateLeaderboardEntry(entry);
    if (!check.ok) {
      throw new Error(`Invalid leaderboard entry for ${entry.ownerLogin}/${entry.warriorId}: ${check.errors.join('; ')}`);
    }
  });

  const sorted = Array.from(map.values()).sort((left, right) => right.rating - left.rating);
  sorted.forEach((entry, idx) => {
    entry.rank = idx + 1;
  });
  return {
    ladderId: 'postal-main',
    season: '2026-S1',
    updatedAt: new Date().toISOString(),
    entries: sorted
  };
}

function runOneMatch(spec) {
  const validation = validateMatchSpec(spec);
  if (!validation.ok) {
    throw new Error(`Invalid MatchSpec (${spec.matchId}): ${validation.errors.join('; ')}`);
  }

  const warriorA = {
    name: spec.warriorARef.warriorId,
    source: loadWarriorSource(spec.warriorARef.ownerLogin, spec.warriorARef.warriorId)
  };
  const warriorB = {
    name: spec.warriorBRef.warriorId,
    source: loadWarriorSource(spec.warriorBRef.ownerLogin, spec.warriorBRef.warriorId)
  };

  const execution = runMatch(warriorA, warriorB, spec.settings, spec.seed);
  if (!execution.ok) {
    throw new Error(`Execution failed (${spec.matchId}): ${execution.errors.join('; ')}`);
  }

  const { replayPayload, replayRef, replayText } = summarizeReplay(spec.matchId, execution.trace);
  const replayCheck = validateReplayRef(replayRef);
  if (!replayCheck.ok) {
    throw new Error(`ReplayRef validation failed (${spec.matchId}): ${replayCheck.errors.join('; ')}`);
  }

  const winner = execution.trace.result.winnerId === null ? 'draw' : execution.trace.result.winnerId === 0 ? 'A' : 'B';
  const result = {
    contractVersion: 'v1',
    matchId: spec.matchId,
    specSha256: sha256(JSON.stringify(spec)),
    status: 'completed',
    winner,
    reason: execution.trace.result.reason,
    cycles: execution.trace.result.cycles,
    simulatorVersion: 'quarrel-sim-v1',
    generatedAt: new Date().toISOString(),
    generatedBy: {
      system: 'github-actions',
      runId: process.env.GITHUB_RUN_ID || 'local',
      commitSha: process.env.GITHUB_SHA || '0'.repeat(40)
    },
    replayRef
  };

  const resultCheck = validateMatchResult(result);
  if (!resultCheck.ok) {
    throw new Error(`MatchResult validation failed (${spec.matchId}): ${resultCheck.errors.join('; ')}`);
  }

  return { result, replayPayload, replayText, replayRef };
}

function main() {
  ensureDir(RESULTS_DIR);
  ensureDir(REPLAYS_DIR);

  const queue = readJson(QUEUE_PATH, { pending: [] });
  const pending = Array.isArray(queue.pending) ? queue.pending : [];
  if (pending.length === 0) {
    console.log('[postal:run-matches] No queued matches. Nothing to do.');
    return;
  }

  const batch = pending.slice(0, MATCH_BUDGET);
  const remainder = pending.slice(MATCH_BUDGET);

  const processed = [];
  let replayIndex = readJson(REPLAY_INDEX_PATH, { items: [] });
  let leaderboard = readJson(LADDER_PATH, {
    ladderId: 'postal-main',
    season: '2026-S1',
    updatedAt: new Date().toISOString(),
    entries: []
  });

  for (const spec of batch) {
    const { result, replayText, replayRef } = runOneMatch(spec);
    fs.writeFileSync(path.join(RESULTS_DIR, `${spec.matchId}.json`), JSON.stringify(result, null, 2));
    fs.writeFileSync(path.join(REPLAYS_DIR, `${spec.matchId}.json`), replayText);
    replayIndex = upsertReplayItem(replayIndex, {
      replayId: replayRef.replayId,
      matchId: replayRef.matchId,
      uri: replayRef.storage.uri,
      traceSha256: replayRef.traceSha256,
      frameCount: replayRef.frameCount,
      eventCount: replayRef.eventCount,
      generatedAt: result.generatedAt,
      simulatorVersion: result.simulatorVersion,
      generatedBy: result.generatedBy,
      retentionClass: 'durable-repo',
      mirrors: [
        {
          provider: 'github-actions-artifact',
          runId: result.generatedBy.runId,
          note: 'Workflow uploads results/replays as artifacts per run'
        }
      ]
    });
    leaderboard = updateLadder(leaderboard, spec, result);
    processed.push(spec.matchId);
  }

  fs.writeFileSync(REPLAY_INDEX_PATH, JSON.stringify(replayIndex, null, 2));
  fs.writeFileSync(LADDER_PATH, JSON.stringify(leaderboard, null, 2));
  fs.writeFileSync(
    QUEUE_PATH,
    JSON.stringify(
      {
        remaining: remainder.length,
        pending: remainder,
        processedAt: new Date().toISOString(),
        lastProcessedMatchIds: processed,
        matchBudget: MATCH_BUDGET
      },
      null,
      2
    )
  );

  console.log(
    `[postal:run-matches] Processed ${processed.length} matches (budget=${MATCH_BUDGET}, remaining=${remainder.length}).`
  );
}

main();
