import test from 'node:test';
import assert from 'node:assert/strict';
import { createPostalAdapter } from '../src/modes/adapters/postalAdapter.js';

function makeLocalStorage(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    }
  };
}

function jsonResponse(status, data) {
  return {
    status,
    ok: status >= 200 && status < 300,
    async json() {
      return data;
    }
  };
}

test('postal adapter getLeaderboard parses GitHub contents payload', async () => {
  global.btoa = (text) => Buffer.from(text, 'binary').toString('base64');
  global.atob = (text) => Buffer.from(text, 'base64').toString('binary');
  global.window = {
    localStorage: makeLocalStorage({
      'quarrel.postal.token': 'token',
      'quarrel.postal.repoOwner': 'owner',
      'quarrel.postal.repoName': 'repo',
      'quarrel.postal.branch': 'main'
    })
  };

  const leaderboard = { ladderId: 'postal-main', entries: [] };
  global.fetch = async () =>
    jsonResponse(200, {
      sha: 'abc123',
      content: Buffer.from(JSON.stringify(leaderboard), 'binary').toString('base64')
    });

  const adapter = createPostalAdapter();
  const result = await adapter.getLeaderboard();
  assert.equal(result.ok, true);
  assert.equal(result.leaderboard.ladderId, 'postal-main');
});

test('postal adapter requestMatch appends queue and dispatches workflow', async () => {
  global.btoa = (text) => Buffer.from(text, 'binary').toString('base64');
  global.atob = (text) => Buffer.from(text, 'base64').toString('binary');
  global.window = {
    localStorage: makeLocalStorage({
      'quarrel.postal.token': 'token',
      'quarrel.postal.repoOwner': 'owner',
      'quarrel.postal.repoName': 'repo',
      'quarrel.postal.branch': 'main'
    })
  };

  const requests = [];
  const queuePayload = { pending: [] };
  global.fetch = async (url, options = {}) => {
    requests.push({ url: String(url), method: options.method || 'GET' });
    if (String(url).includes('/contents/ladder/match-queue.json') && (options.method || 'GET') === 'GET') {
      return jsonResponse(200, {
        sha: 'queue-sha',
        content: Buffer.from(JSON.stringify(queuePayload), 'binary').toString('base64')
      });
    }
    if (String(url).includes('/contents/ladder/match-queue.json') && options.method === 'PUT') {
      return jsonResponse(200, { commit: { sha: 'new-sha' } });
    }
    if (String(url).includes('/actions/workflows/postal-run-matches.yml/dispatches')) {
      return jsonResponse(204, {});
    }
    return jsonResponse(404, { message: 'not found' });
  };

  const adapter = createPostalAdapter();
  const spec = {
    contractVersion: 'v1',
    matchId: 'match_test_1',
    mode: 'postal',
    requestedBy: 'alice',
    requestedAt: '2026-05-23T12:00:00.000Z',
    rulesetVersion: 'mvp-1',
    seed: 1,
    settings: { coreSize: 128, maxCycles: 600, processLimit: 32 },
    warriorARef: { warriorId: 'a', ownerLogin: 'alice', sourceSha256: 'a'.repeat(64) },
    warriorBRef: { warriorId: 'b', ownerLogin: 'bob', sourceSha256: 'b'.repeat(64) }
  };

  const response = await adapter.requestMatch(spec);
  assert.equal(response.ok, true);
  assert.equal(response.status, 'queued');
  assert.ok(requests.some((entry) => entry.method === 'PUT'));
  assert.ok(requests.some((entry) => entry.url.includes('/dispatches')));
});

test('postal adapter requestMatch rejects when queue policy limit reached', async () => {
  global.btoa = (text) => Buffer.from(text, 'binary').toString('base64');
  global.atob = (text) => Buffer.from(text, 'base64').toString('binary');
  global.window = {
    localStorage: makeLocalStorage({
      'quarrel.postal.token': 'token',
      'quarrel.postal.repoOwner': 'owner',
      'quarrel.postal.repoName': 'repo',
      'quarrel.postal.branch': 'main'
    })
  };

  global.fetch = async (url, options = {}) => {
    const str = String(url);
    if (str.includes('/contents/ladder/match-queue.json') && (options.method || 'GET') === 'GET') {
      return jsonResponse(200, {
        sha: 'queue-sha',
        content: Buffer.from(
          JSON.stringify({
            pending: Array.from({ length: 1 }, (_, idx) => ({
              matchId: `m${idx}`,
              requestedBy: 'alice',
              requestedAt: '2026-05-23T11:00:00.000Z'
            }))
          }),
          'binary'
        ).toString('base64')
      });
    }
    if (str.includes('/contents/ladder/policy.json') && (options.method || 'GET') === 'GET') {
      return jsonResponse(200, {
        sha: 'policy-sha',
        content: Buffer.from(JSON.stringify({ maxQueueSize: 1 }), 'binary').toString('base64')
      });
    }
    return jsonResponse(404, { message: 'not found' });
  };

  const adapter = createPostalAdapter();
  const spec = {
    contractVersion: 'v1',
    matchId: 'match_test_2',
    mode: 'postal',
    requestedBy: 'alice',
    requestedAt: '2026-05-23T12:00:00.000Z',
    rulesetVersion: 'mvp-1',
    seed: 1,
    settings: { coreSize: 128, maxCycles: 600, processLimit: 32 },
    warriorARef: { warriorId: 'a', ownerLogin: 'alice', sourceSha256: 'a'.repeat(64) },
    warriorBRef: { warriorId: 'b', ownerLogin: 'bob', sourceSha256: 'b'.repeat(64) }
  };

  const response = await adapter.requestMatch(spec);
  assert.equal(response.ok, false);
  assert.ok(response.errors[0].includes('Queue is full'));
});
