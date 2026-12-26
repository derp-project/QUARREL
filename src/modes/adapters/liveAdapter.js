import { validateMatchSpec, validateWarriorSubmission } from '../../contracts/v1/validators.js';
import { openReplay } from '../../replay/replay.js';
import { RANKED_RULESET } from '../../simulator/rulesets.js';

const STORAGE_KEYS = Object.freeze({
  baseUrl: 'quarrel.live.baseUrl',
  alpha: 'quarrel.live.alpha'
});

function failure(message) {
  return { ok: false, errors: [message] };
}

function readBaseUrl() {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  return window.localStorage.getItem(STORAGE_KEYS.baseUrl) || 'http://127.0.0.1:8787';
}

function alphaEnabled() {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  return window.localStorage.getItem(STORAGE_KEYS.alpha) === '1';
}

async function callLive(baseUrl, method, pathname, body, headers = {}) {
  const response = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers
    },
    body: body != null ? JSON.stringify(body) : undefined
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    return { ok: false, errors: data?.errors || [`${method} ${pathname} failed`] };
  }
  return data;
}

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export function createLiveAdapter() {
  return {
    id: 'live',
    name: 'Live',
    capabilities: {
      ranked: true,
      submissions: true,
      leaderboard: true,
      replayLookup: true
    },

    async compileAndRunFromEditor({ warriorA, warriorB, settings, seed }) {
      if (!alphaEnabled()) return failure('Live mode is alpha-gated. Set quarrel.live.alpha=1 to enable.');
      const baseUrl = readBaseUrl();
      if (!baseUrl) return failure('Live mode base URL missing.');

      const ownerLogin = 'local-alpha';
      const mkSubmission = async (slot, warrior) => {
        const warriorId = `${slugify(warrior.name) || `warrior-${slot}`}-${Date.now().toString(36)}`;
        const sourceSha256 = await sha256Hex(warrior.source);
        return {
          contractVersion: 'v1',
          submissionId: `live_sub_${warriorId}`,
          createdAt: new Date().toISOString(),
          author: {
            provider: 'github',
            login: ownerLogin,
            id: 0
          },
          warrior: {
            warriorId,
            name: warrior.name,
            source: warrior.source,
            sourceSha256,
            rulesetVersion: RANKED_RULESET.id
          },
          provenance: {
            repository: 'local/live-alpha',
            ref: 'refs/heads/local',
            commitSha: '0'.repeat(40)
          }
        };
      };

      const subA = await mkSubmission('a', warriorA);
      const subB = await mkSubmission('b', warriorB);
      const saveA = await this.submitWarrior(subA);
      if (!saveA.ok) return saveA;
      const saveB = await this.submitWarrior(subB);
      if (!saveB.ok) return saveB;

      const matchId = `live_${Date.now().toString(36)}`;
      const spec = {
        contractVersion: 'v1',
        matchId,
        mode: 'live',
        requestedBy: ownerLogin,
        requestedAt: new Date().toISOString(),
        rulesetVersion: RANKED_RULESET.id,
        seed,
        settings,
        warriorARef: {
          warriorId: subA.warrior.warriorId,
          ownerLogin,
          sourceSha256: subA.warrior.sourceSha256
        },
        warriorBRef: {
          warriorId: subB.warrior.warriorId,
          ownerLogin,
          sourceSha256: subB.warrior.sourceSha256
        }
      };
      const queued = await this.requestMatch(spec, `idemp:${matchId}`);
      if (!queued.ok) return queued;

      // Best-effort trigger for local alpha without dedicated worker daemon.
      await callLive(baseUrl, 'POST', '/api/live/jobs/process-one');

      for (let i = 0; i < 20; i += 1) {
        const status = await this.getMatchStatus(matchId);
        if (!status.ok) return status;
        if (status.status === 'completed') {
          const replay = await this.getReplay(matchId);
          if (!replay.ok) return replay;
          return {
            ok: true,
            matchId,
            player: replay.player
          };
        }
        await new Promise((resolve) => setTimeout(resolve, 120));
      }

      return failure('Live match did not complete within local alpha polling window.');
    },

    async submitWarrior(submission) {
      if (!alphaEnabled()) return failure('Live mode is alpha-gated. Set quarrel.live.alpha=1 to enable.');
      const check = validateWarriorSubmission(submission);
      if (!check.ok) return { ok: false, errors: check.errors };
      const baseUrl = readBaseUrl();
      if (!baseUrl) return failure('Live mode base URL missing.');
      return callLive(baseUrl, 'POST', '/api/live/warriors', submission);
    },

    async requestMatch(spec, idempotencyKey = undefined) {
      if (!alphaEnabled()) return failure('Live mode is alpha-gated. Set quarrel.live.alpha=1 to enable.');
      const check = validateMatchSpec(spec);
      if (!check.ok) return { ok: false, errors: check.errors };
      const baseUrl = readBaseUrl();
      if (!baseUrl) return failure('Live mode base URL missing.');
      return callLive(baseUrl, 'POST', '/api/live/matches', { spec }, idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {});
    },

    async getMatchStatus(matchId) {
      if (!alphaEnabled()) return failure('Live mode is alpha-gated. Set quarrel.live.alpha=1 to enable.');
      const baseUrl = readBaseUrl();
      if (!baseUrl) return failure('Live mode base URL missing.');
      return callLive(baseUrl, 'GET', `/api/live/matches/${matchId}`);
    },

    async getReplay(matchId) {
      if (!alphaEnabled()) return failure('Live mode is alpha-gated. Set quarrel.live.alpha=1 to enable.');
      const baseUrl = readBaseUrl();
      if (!baseUrl) return failure('Live mode base URL missing.');
      const response = await callLive(baseUrl, 'GET', `/api/live/replays/${matchId}`);
      if (!response.ok) return response;
      const opened = await openReplay(response.replay);
      return opened.ok ? { ok: true, matchId, player: opened.player } : opened;
    },

    async getLeaderboard() {
      if (!alphaEnabled()) return failure('Live mode is alpha-gated. Set quarrel.live.alpha=1 to enable.');
      const baseUrl = readBaseUrl();
      if (!baseUrl) return failure('Live mode base URL missing.');
      return callLive(baseUrl, 'GET', '/api/live/leaderboard');
    }
  };
}
