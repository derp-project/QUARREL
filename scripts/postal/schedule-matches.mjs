import fs from 'node:fs';
import path from 'node:path';
import { readJson, writeJson } from './lib/files.mjs';
import { readPostalPolicy } from './lib/policy.mjs';
import { selectMatches } from './lib/schedule.mjs';
import { loadWarriors } from './lib/warriors.mjs';

const ROOT = process.cwd();
const QUEUE_PATH = path.join(ROOT, 'ladder', 'match-queue.json');
const POLICY = process.env.POSTAL_SCHEDULER_POLICY || 'round_robin_sample';

function main() {
  if (POLICY !== 'round_robin_sample') throw new Error(`Unknown scheduling policy: ${POLICY}`);
  const policy = readPostalPolicy();
  const budget = Number.parseInt(process.env.POSTAL_SCHEDULER_BUDGET || String(policy.maxScheduledMatchesPerRun), 10);
  const queue = readJson(QUEUE_PATH, { pending: [] });
  queue.pending = Array.isArray(queue.pending) ? queue.pending : [];

  const { warriors, errors } = loadWarriors(ROOT, policy);
  errors.forEach((message) => console.warn(`[postal:schedule-matches] Ignoring ${message}`));

  const queuedIds = new Set(queue.pending.map((entry) => entry?.matchId));
  const now = new Date().toISOString();
  const toAdd = selectMatches({
    warriors,
    budget: Math.min(budget, Math.max(0, policy.maxQueueSize - queue.pending.length)),
    now,
    isTaken: (matchId) =>
      queuedIds.has(matchId) || fs.existsSync(path.join(ROOT, 'results', 'matches', `${matchId}.json`))
  });
  if (toAdd.length === 0) {
    console.log(`[postal:schedule-matches] No new pairings (warriors=${warriors.length}, queued=${queue.pending.length}).`);
    return;
  }

  queue.pending.push(...toAdd);
  writeJson(QUEUE_PATH, { ...queue, scheduledAt: now, policy: POLICY, budget, maxQueueSize: policy.maxQueueSize });
  console.log(`[postal:schedule-matches] Added ${toAdd.length} matches (policy=${POLICY}, budget=${budget}).`);
}

main();
