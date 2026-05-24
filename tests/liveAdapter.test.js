import test from 'node:test';
import assert from 'node:assert/strict';
import { createLiveAdapter } from '../src/modes/adapters/liveAdapter.js';

function makeStorage(seed = {}) {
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

test('live adapter is alpha-gated by default', async () => {
  global.window = { localStorage: makeStorage({}) };
  const adapter = createLiveAdapter();
  const out = await adapter.getLeaderboard();
  assert.equal(out.ok, false);
  assert.ok(out.errors[0].includes('alpha-gated'));
});

test('live adapter calls leaderboard endpoint when alpha enabled', async () => {
  global.window = {
    localStorage: makeStorage({
      'quarrel.live.alpha': '1',
      'quarrel.live.baseUrl': 'http://127.0.0.1:8787'
    })
  };
  global.fetch = async () => jsonResponse(200, { ok: true, leaderboard: { entries: [] } });
  const adapter = createLiveAdapter();
  const out = await adapter.getLeaderboard();
  assert.equal(out.ok, true);
  assert.ok(Array.isArray(out.leaderboard.entries));
});
