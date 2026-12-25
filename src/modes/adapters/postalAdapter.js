import { openReplay } from '../../replay/replay.js';
import { settingsLimitError } from '../../simulator/limits.js';
import { validateMatchSpec, validateWarriorSubmission } from '../../contracts/v1/validators.js';

const STORAGE_KEYS = Object.freeze({
  token: 'quarrel.postal.token',
  owner: 'quarrel.postal.repoOwner',
  repo: 'quarrel.postal.repoName',
  branch: 'quarrel.postal.branch'
});

const DEFAULT_POLICY = Object.freeze({
  maxQueueSize: 500,
  maxPendingPerRequesterDay: 25
});

function failure(message) {
  return { ok: false, errors: [message] };
}

function toBase64Utf8(text) {
  const encoded = encodeURIComponent(text).replace(/%([0-9A-F]{2})/g, (_, hex) =>
    String.fromCharCode(Number.parseInt(hex, 16))
  );
  if (typeof btoa === 'function') {
    return btoa(encoded);
  }
  return Buffer.from(encoded, 'binary').toString('base64');
}

const UNPINNED_SHA = '0'.repeat(64);

async function githubRequest(config, method, endpoint, body, accept = 'application/vnd.github+json') {
  const response = await fetch(`https://api.github.com${endpoint}`, {
    method,
    headers: {
      Accept: accept,
      Authorization: `Bearer ${config.token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json'
    },
    body: body ? JSON.stringify(body) : undefined
  });

  if (response.status === 204) {
    return { ok: true, data: null };
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.message || `${method} ${endpoint} failed with ${response.status}`;
    return { ok: false, error: message, status: response.status, data };
  }

  return { ok: true, data };
}

function readConfig() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }
  const token = window.localStorage.getItem(STORAGE_KEYS.token) || '';
  const owner = window.localStorage.getItem(STORAGE_KEYS.owner) || '';
  const repo = window.localStorage.getItem(STORAGE_KEYS.repo) || '';
  const branch = window.localStorage.getItem(STORAGE_KEYS.branch) || 'main';
  if (!token || !owner || !repo) {
    return null;
  }
  return { token, owner, repo, branch };
}

async function readRepoFile(config, targetPath) {
  const endpoint = `/repos/${config.owner}/${config.repo}/contents/${targetPath}?ref=${encodeURIComponent(config.branch)}`;
  const response = await githubRequest(config, 'GET', endpoint);
  if (!response.ok && response.status === 404) {
    return { ok: true, exists: false, sha: null, content: null };
  }
  if (!response.ok) return response;

  // The contents API leaves out the body of files over 1 MB, which a long queue or ladder can reach.
  if (response.data.encoding === 'none') {
    const raw = await githubRequest(config, 'GET', endpoint, undefined, 'application/vnd.github.raw+json');
    if (!raw.ok) return raw;
    return { ok: true, exists: true, sha: response.data.sha, content: JSON.stringify(raw.data), raw: response.data };
  }

  const encoded = (response.data.content || '').replace(/\n/g, '');
  const binary =
    typeof atob === 'function' ? atob(encoded) : Buffer.from(encoded, 'base64').toString('binary');
  const decoded = decodeURIComponent(
    binary
      .split('')
      .map((ch) => `%${ch.charCodeAt(0).toString(16).padStart(2, '0')}`)
      .join('')
  );
  return { ok: true, exists: true, sha: response.data.sha, content: decoded, raw: response.data };
}

async function writeRepoFile(config, targetPath, rawContent, message, sha = undefined) {
  const endpoint = `/repos/${config.owner}/${config.repo}/contents/${targetPath}`;
  const body = {
    message,
    content: toBase64Utf8(rawContent),
    branch: config.branch
  };
  if (sha) body.sha = sha;
  return githubRequest(config, 'PUT', endpoint, body);
}

async function dispatchPostalWorkflow(config) {
  const endpoint = `/repos/${config.owner}/${config.repo}/actions/workflows/postal-run-matches.yml/dispatches`;
  return githubRequest(config, 'POST', endpoint, { ref: config.branch });
}

async function loadPostalPolicy(config) {
  const file = await readRepoFile(config, 'ladder/policy.json');
  if (!file.ok || !file.exists) {
    return { ...DEFAULT_POLICY };
  }
  try {
    return {
      ...DEFAULT_POLICY,
      ...JSON.parse(file.content)
    };
  } catch {
    return { ...DEFAULT_POLICY };
  }
}

/** Fills in the registered source hash, so the match runs exactly the version that was queued. */
async function pinWarrior(config, ref) {
  if (ref.sourceSha256 !== UNPINNED_SHA) return { ok: true, ref };
  const label = `${ref.ownerLogin}/${ref.warriorId}`;
  const manifest = await readRepoFile(config, `warriors/${ref.ownerLogin}/${ref.warriorId}.json`);
  if (!manifest.ok) return manifest;
  if (!manifest.exists) return { ok: false, error: `Warrior ${label} has not been submitted.` };
  return { ok: true, ref: { ...ref, sourceSha256: JSON.parse(manifest.content).warrior.sourceSha256 } };
}

export function createPostalAdapter() {
  return {
    id: 'postal',
    name: 'Postal',
    capabilities: {
      ranked: true,
      submissions: true,
      leaderboard: true,
      replayLookup: true
    },

    async compileAndRunFromEditor() {
      return failure('Postal mode does not execute matches locally. Submit to ranked queue once wired.');
    },

    async submitWarrior(submission) {
      const config = readConfig();
      if (!config) return failure('Postal mode not configured. Set token/repo settings first.');

      const validation = validateWarriorSubmission(submission);
      if (!validation.ok) return { ok: false, errors: validation.errors };

      const ownerDir = `warriors/${submission.author.login}`;
      const redPath = `${ownerDir}/${submission.warrior.warriorId}.red`;
      const jsonPath = `${ownerDir}/${submission.warrior.warriorId}.json`;

      const redExisting = await readRepoFile(config, redPath);
      if (!redExisting.ok) return failure(redExisting.error);
      const jsonExisting = await readRepoFile(config, jsonPath);
      if (!jsonExisting.ok) return failure(jsonExisting.error);

      const redWrite = await writeRepoFile(
        config,
        redPath,
        submission.warrior.source,
        `feat(postal): submit warrior source ${submission.warrior.warriorId}`,
        redExisting.sha || undefined
      );
      if (!redWrite.ok) return failure(redWrite.error);

      const jsonWrite = await writeRepoFile(
        config,
        jsonPath,
        JSON.stringify(submission, null, 2),
        `feat(postal): submit warrior manifest ${submission.warrior.warriorId}`,
        jsonExisting.sha || undefined
      );
      if (!jsonWrite.ok) return failure(jsonWrite.error);

      return {
        ok: true,
        submissionId: submission.submissionId,
        paths: [redPath, jsonPath]
      };
    },

    async requestMatch(spec) {
      const config = readConfig();
      if (!config) return failure('Postal mode not configured. Set token/repo settings first.');

      const validation = validateMatchSpec(spec);
      if (!validation.ok) return { ok: false, errors: validation.errors };

      const queuePath = 'ladder/match-queue.json';
      const queueExisting = await readRepoFile(config, queuePath);
      if (!queueExisting.ok) return failure(queueExisting.error);

      const queue = queueExisting.exists ? JSON.parse(queueExisting.content) : { pending: [] };
      queue.pending = Array.isArray(queue.pending) ? queue.pending : [];
      const policy = await loadPostalPolicy(config);

      if (queue.pending.length >= policy.maxQueueSize) {
        return failure(`Queue is full (maxQueueSize=${policy.maxQueueSize}). Try later.`);
      }

      const nowTs = Number.isFinite(Date.parse(spec.requestedAt)) ? Date.parse(spec.requestedAt) : Date.now();
      const oneDayMs = 24 * 60 * 60 * 1000;
      const recentByRequester = queue.pending.filter((entry) => {
        if (entry.requestedBy !== spec.requestedBy) return false;
        const ts = Number.isFinite(Date.parse(entry.requestedAt)) ? Date.parse(entry.requestedAt) : 0;
        return nowTs - ts <= oneDayMs;
      }).length;
      if (recentByRequester >= policy.maxPendingPerRequesterDay) {
        return failure(
          `Requester pending cap hit (${recentByRequester}/${policy.maxPendingPerRequesterDay} in last 24h).`
        );
      }

      const limitError = settingsLimitError(spec.settings, policy);
      if (limitError) return failure(limitError);

      const pinnedA = await pinWarrior(config, spec.warriorARef);
      if (!pinnedA.ok) return failure(pinnedA.error);
      const pinnedB = await pinWarrior(config, spec.warriorBRef);
      if (!pinnedB.ok) return failure(pinnedB.error);

      queue.pending.push({ ...spec, warriorARef: pinnedA.ref, warriorBRef: pinnedB.ref });

      const queueWrite = await writeRepoFile(
        config,
        queuePath,
        JSON.stringify(queue, null, 2),
        `feat(postal): enqueue match ${spec.matchId}`,
        queueExisting.sha || undefined
      );
      if (!queueWrite.ok) return failure(queueWrite.error);

      const dispatch = await dispatchPostalWorkflow(config);
      if (!dispatch.ok) {
        return failure(`Match queued but workflow dispatch failed: ${dispatch.error}`);
      }

      return { ok: true, matchId: spec.matchId, status: 'queued' };
    },

    async getMatchStatus(matchId) {
      const config = readConfig();
      if (!config) return failure('Postal mode not configured. Set token/repo settings first.');

      const resultPath = `results/matches/${matchId}.json`;
      const result = await readRepoFile(config, resultPath);
      if (!result.ok) return failure(result.error);
      if (result.exists) {
        const parsed = JSON.parse(result.content);
        return { ok: true, matchId, status: parsed.status, errors: parsed.errors, result: parsed };
      }

      const queue = await readRepoFile(config, 'ladder/match-queue.json');
      if (!queue.ok) return failure(queue.error);
      if (queue.exists) {
        const parsed = JSON.parse(queue.content);
        const pending = Array.isArray(parsed.pending) && parsed.pending.some((entry) => entry.matchId === matchId);
        if (pending) return { ok: true, matchId, status: 'queued' };
      }

      return { ok: true, matchId, status: 'unknown' };
    },

    async getReplay(matchId) {
      const config = readConfig();
      if (!config) return failure('Postal mode not configured. Set token/repo settings first.');
      const replay = await readRepoFile(config, `replays/${matchId}.json`);
      if (!replay.ok) return failure(replay.error);
      if (!replay.exists) return failure('Replay not found.');
      const result = await readRepoFile(config, `results/matches/${matchId}.json`);
      if (!result.ok) return failure(result.error);
      if (!result.exists) return failure('Match result not found, so the replay cannot be verified.');
      const opened = await openReplay(JSON.parse(replay.content), JSON.parse(result.content));
      return opened.ok ? { ok: true, matchId, player: opened.player } : opened;
    },

    async getLeaderboard() {
      const config = readConfig();
      if (!config) return failure('Postal mode not configured. Set token/repo settings first.');
      const leaderboard = await readRepoFile(config, 'ladder/current.json');
      if (!leaderboard.ok) return failure(leaderboard.error);
      if (!leaderboard.exists) return failure('Leaderboard not found.');
      return { ok: true, leaderboard: JSON.parse(leaderboard.content) };
    }
  };
}
