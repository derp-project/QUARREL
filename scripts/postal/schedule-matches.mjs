import fs from 'node:fs';
import path from 'node:path';
import { readPostalPolicy } from './lib/policy.mjs';

const ROOT = process.cwd();
const WARRIORS_DIR = path.join(ROOT, 'warriors');
const QUEUE_PATH = path.join(ROOT, 'ladder', 'match-queue.json');

const POLICY = process.env.POSTAL_SCHEDULER_POLICY || 'round_robin_sample';

function walk(dir, ext) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(full, ext));
      continue;
    }
    if (entry.isFile() && entry.name.endsWith(ext)) {
      files.push(full);
    }
  }
  return files;
}

function readQueue() {
  if (!fs.existsSync(QUEUE_PATH)) return { pending: [] };
  return JSON.parse(fs.readFileSync(QUEUE_PATH, 'utf8'));
}

function readWarriorManifests() {
  const files = walk(WARRIORS_DIR, '.json');
  return files
    .map((file) => JSON.parse(fs.readFileSync(file, 'utf8')))
    .filter((manifest) => manifest?.warrior?.warriorId && manifest?.author?.login);
}

function makeMatchSpec(a, b, seed, now) {
  return {
    contractVersion: 'v1',
    matchId: `match_${a.author.login}_${a.warrior.warriorId}_vs_${b.author.login}_${b.warrior.warriorId}_${seed}`,
    mode: 'postal',
    requestedBy: 'scheduler',
    requestedAt: now,
    rulesetVersion: a.warrior.rulesetVersion || b.warrior.rulesetVersion || 'mvp-1',
    seed,
    settings: {
      coreSize: 128,
      maxCycles: 600,
      processLimit: 32
    },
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
}

function generateRoundRobinCandidates(manifests, now) {
  const candidates = [];
  for (let i = 0; i < manifests.length; i += 1) {
    for (let j = i + 1; j < manifests.length; j += 1) {
      const a = manifests[i];
      const b = manifests[j];
      const seed = (i + 1) * 100000 + (j + 1);
      candidates.push(makeMatchSpec(a, b, seed, now));
    }
  }
  return candidates;
}

function main() {
  const policy = readPostalPolicy();
  const budget = Number.parseInt(
    process.env.POSTAL_SCHEDULER_BUDGET || String(policy.maxScheduledMatchesPerRun),
    10
  );
  const queue = readQueue();
  queue.pending = Array.isArray(queue.pending) ? queue.pending : [];
  const queueSlotsRemaining = Math.max(0, policy.maxQueueSize - queue.pending.length);
  if (queueSlotsRemaining === 0) {
    console.log(`[postal:schedule-matches] Queue full at maxQueueSize=${policy.maxQueueSize}.`);
    return;
  }

  const manifests = readWarriorManifests();
  if (manifests.length < 2) {
    console.log('[postal:schedule-matches] Need at least 2 warrior manifests. No matches scheduled.');
    return;
  }

  const now = new Date().toISOString();
  let candidates = [];
  if (POLICY === 'round_robin_sample') {
    candidates = generateRoundRobinCandidates(manifests, now);
  } else {
    throw new Error(`Unknown scheduling policy: ${POLICY}`);
  }

  const existingMatchIds = new Set(queue.pending.map((entry) => entry.matchId));
  const toAdd = [];
  for (const candidate of candidates) {
    if (toAdd.length >= budget) break;
    if (toAdd.length >= queueSlotsRemaining) break;
    if (existingMatchIds.has(candidate.matchId)) continue;
    toAdd.push(candidate);
  }

  if (toAdd.length === 0) {
    console.log('[postal:schedule-matches] No new matches added.');
    return;
  }

  queue.pending.push(...toAdd);
  queue.scheduledAt = now;
  queue.policy = POLICY;
  queue.budget = budget;
  queue.maxQueueSize = policy.maxQueueSize;
  fs.writeFileSync(QUEUE_PATH, JSON.stringify(queue, null, 2));
  console.log(
    `[postal:schedule-matches] Added ${toAdd.length} matches (policy=${POLICY}, budget=${budget}, queueSlotsRemaining=${queueSlotsRemaining}).`
  );
}

main();
