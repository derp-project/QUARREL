import fs from 'node:fs';
import path from 'node:path';
import { adjudicate } from './lib/adjudicate.mjs';
import { readJson, writeJson } from './lib/files.mjs';
import { applyResult } from './lib/ladder.mjs';
import { readPostalPolicy } from './lib/policy.mjs';
import { upsertReplayItem } from './lib/replay-index.mjs';

const ROOT = process.cwd();
const QUEUE_PATH = path.join(ROOT, 'ladder', 'match-queue.json');
const LADDER_PATH = path.join(ROOT, 'ladder', 'current.json');
const REPLAY_INDEX_PATH = path.join(ROOT, 'replays', 'index.json');
const MATCH_BUDGET = Number.parseInt(process.env.POSTAL_MATCH_BUDGET || '50', 10);

function readSource({ ownerLogin, warriorId }) {
  const file = path.join(ROOT, 'warriors', ownerLogin, `${warriorId}.red`);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
}

function resultPath(matchId) {
  return path.join(ROOT, 'results', 'matches', `${matchId}.json`);
}

function replayIndexItem({ replayRef, generatedAt, simulatorVersion, generatedBy }) {
  return {
    replayId: replayRef.replayId,
    matchId: replayRef.matchId,
    uri: replayRef.storage.uri,
    traceSha256: replayRef.traceSha256,
    frameCount: replayRef.frameCount,
    eventCount: replayRef.eventCount,
    generatedAt,
    simulatorVersion,
    generatedBy,
    retentionClass: 'durable-repo',
    mirrors: [
      {
        provider: 'github-actions-artifact',
        runId: generatedBy.runId,
        note: 'Workflow uploads results/replays as artifacts per run'
      }
    ]
  };
}

function main() {
  const queue = readJson(QUEUE_PATH, { pending: [] });
  const pending = Array.isArray(queue.pending) ? queue.pending : [];
  if (pending.length === 0) {
    console.log('[postal:run-matches] No queued matches. Nothing to do.');
    return;
  }

  const batch = pending.slice(0, MATCH_BUDGET);
  const remainder = pending.slice(MATCH_BUDGET);
  const { maxTraceCells } = readPostalPolicy();
  const generatedBy = {
    system: 'github-actions',
    runId: process.env.GITHUB_RUN_ID || 'local',
    commitSha: process.env.GITHUB_SHA || '0'.repeat(40)
  };
  let replayIndex = readJson(REPLAY_INDEX_PATH, { items: [] });
  let ladder = readJson(LADDER_PATH, { ladderId: 'postal-main', season: '2026-S1', entries: [] });
  const processed = [];
  let failed = 0;

  for (const spec of batch) {
    const outcome = adjudicate(spec, { readSource, maxTraceCells, generatedBy, now: new Date().toISOString() });
    if (outcome.rejected) {
      failed += 1;
      console.warn(`[postal:run-matches] Dropped malformed request: ${outcome.rejected.join('; ')}`);
      continue;
    }

    const { result, replayText } = outcome;
    // Results are immutable: reusing a match ID must not replace history or count twice.
    if (fs.existsSync(resultPath(result.matchId))) {
      console.warn(`[postal:run-matches] Skipped ${result.matchId}: already adjudicated.`);
      continue;
    }
    writeJson(resultPath(result.matchId), result);
    processed.push(result.matchId);
    if (result.status === 'failed') {
      failed += 1;
      console.warn(`[postal:run-matches] ${result.matchId} failed: ${result.errors.join('; ')}`);
      continue;
    }
    fs.mkdirSync(path.join(ROOT, 'replays'), { recursive: true });
    fs.writeFileSync(path.join(ROOT, 'replays', `${result.matchId}.json`), replayText);
    replayIndex = upsertReplayItem(replayIndex, replayIndexItem(result));
    ladder = applyResult(ladder, spec, result);
  }

  writeJson(REPLAY_INDEX_PATH, replayIndex);
  writeJson(LADDER_PATH, ladder);
  writeJson(QUEUE_PATH, {
    remaining: remainder.length,
    pending: remainder,
    processedAt: new Date().toISOString(),
    lastProcessedMatchIds: processed,
    matchBudget: MATCH_BUDGET
  });
  console.log(
    `[postal:run-matches] Processed ${processed.length} matches (failed=${failed}, budget=${MATCH_BUDGET}, remaining=${remainder.length}).`
  );
}

main();
