import test from 'node:test';
import assert from 'node:assert/strict';
import { recordMatch, sha256Hex } from '../scripts/postal/lib/replay-integrity.mjs';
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

/** Serves `files` (path -> { json, encoding? }) through a fake contents API and records writes. */
function fakeRepository(files) {
  const writes = {};
  global.btoa = (text) => Buffer.from(text, 'binary').toString('base64');
  global.atob = (text) => Buffer.from(text, 'base64').toString('binary');
  global.window = {
    localStorage: makeLocalStorage({
      'quarrel.postal.token': 'token',
      'quarrel.postal.repoOwner': 'owner',
      'quarrel.postal.repoName': 'repo'
    })
  };
  global.fetch = async (url, options = {}) => {
    if (String(url).includes('/dispatches')) return jsonResponse(204, {});
    const name = new URL(url).pathname.split('/contents/')[1];
    if (options.method === 'PUT') {
      writes[name] = JSON.parse(Buffer.from(JSON.parse(options.body).content, 'base64').toString('utf8'));
      return jsonResponse(200, {});
    }
    const file = files[name];
    if (!file) return jsonResponse(404, { message: 'not found' });
    if (options.headers.Accept.includes('raw')) return jsonResponse(200, file.json);
    if (file.large) return jsonResponse(200, { sha: 's', encoding: 'none', content: '' });
    return jsonResponse(200, { sha: 's', encoding: 'base64', content: Buffer.from(JSON.stringify(file.json)).toString('base64') });
  };
  return writes;
}

function unpinnedSpec(overrides = {}) {
  const ref = (warriorId) => ({ warriorId, ownerLogin: 'alice', sourceSha256: '0'.repeat(64) });
  return {
    contractVersion: 'v1',
    matchId: 'm1',
    mode: 'postal',
    requestedBy: 'alice',
    requestedAt: '2026-05-23T12:00:00.000Z',
    rulesetVersion: 'mvp-1',
    seed: 1,
    settings: { coreSize: 128, maxCycles: 600, processLimit: 32 },
    warriorARef: ref('a'),
    warriorBRef: ref('b'),
    ...overrides
  };
}

test('postal adapter pins queued warriors to their registered source', async () => {
  const manifest = (sha) => ({ json: { warrior: { sourceSha256: sha.repeat(64) } } });
  const files = { 'warriors/alice/a.json': manifest('a') };
  const writes = fakeRepository(files);
  const missing = await createPostalAdapter().requestMatch(unpinnedSpec());
  assert.match(missing.errors[0], /alice\/b has not been submitted/);

  files['warriors/alice/b.json'] = manifest('b');
  assert.equal((await createPostalAdapter().requestMatch(unpinnedSpec())).ok, true);
  const [queued] = writes['ladder/match-queue.json'].pending;
  assert.equal(queued.warriorARef.sourceSha256, 'a'.repeat(64));
  assert.equal(queued.warriorBRef.sourceSha256, 'b'.repeat(64));
});

test('postal adapter accepts standard settings and rejects larger ones', async () => {
  const manifest = { json: { warrior: { sourceSha256: 'a'.repeat(64) } } };
  const files = { 'warriors/alice/a.json': manifest, 'warriors/alice/b.json': manifest };
  fakeRepository(files);
  const settings = { coreSize: 8000, maxCycles: 160000, processLimit: 8000 };
  const request = (overrides) =>
    createPostalAdapter().requestMatch(unpinnedSpec({ settings: { ...settings, ...overrides } }));
  assert.deepEqual((await request()).errors, undefined);
  assert.match((await request({ maxCycles: 160001 })).errors[0], /too large: maxCycles 160001 \(limit 160000\)/);
  files['ladder/policy.json'] = { json: { maxCoreSize: 800 } };
  assert.match((await request()).errors[0], /coreSize 8000 \(limit 800\)/);
  files['ladder/policy.json'] = { json: { maxTurns: 'lots' } };
  assert.match((await request({ maxCycles: 1e9 })).errors[0], /limit 160000/);
});

test('postal adapter reports failed matches and verifies replays', async () => {
  const source = 'JMP 0';
  const ref = (warriorId) => ({ ownerLogin: 'alice', warriorId, sourceSha256: sha256Hex(source) });
  const spec = {
    ...unpinnedSpec({ settings: { coreSize: 80, maxCycles: 100, processLimit: 4 } }),
    matchId: 'm2',
    warriorARef: ref('a'),
    warriorBRef: ref('b')
  };
  const { replay, outcome, trace } = recordMatch(spec, [{ name: 'a', source }, { name: 'b', source }]);
  const published = { matchId: 'm2', specSha256: sha256Hex(JSON.stringify(spec)), ...outcome, replayRef: trace };
  fakeRepository({
    'results/matches/m1.json': { json: { status: 'failed', errors: ['boom'] } },
    'replays/m2.json': { json: replay },
    'replays/m3.json': { json: replay },
    'results/matches/m2.json': { json: published, large: true },
    'results/matches/m3.json': { json: { ...published, winner: 'B' } }
  });
  const status = await createPostalAdapter().getMatchStatus('m1');
  assert.equal(status.status, 'failed');
  assert.deepEqual(status.errors, ['boom']);
  const opened = await createPostalAdapter().getReplay('m2');
  assert.deepEqual(opened.errors, undefined);
  assert.equal(opened.player.lastFrame, 100);
  assert.match((await createPostalAdapter().getReplay('m3')).errors[0], /does not match the published result/);
  assert.match((await createPostalAdapter().getReplay('m4')).errors[0], /Replay not found/);
});
