import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeReplayIndex, upsertReplayItem } from '../scripts/postal/lib/replay-index.mjs';

test('normalizeReplayIndex returns safe default structure', () => {
  assert.deepEqual(normalizeReplayIndex(null), { items: [] });
  assert.deepEqual(normalizeReplayIndex({ nope: true }), { items: [] });
});

test('upsertReplayItem inserts and updates by matchId, newest-first ordering', () => {
  let index = { items: [] };
  index = upsertReplayItem(index, {
    matchId: 'm1',
    replayId: 'r1',
    generatedAt: '2026-05-23T10:00:00.000Z'
  });
  index = upsertReplayItem(index, {
    matchId: 'm2',
    replayId: 'r2',
    generatedAt: '2026-05-23T11:00:00.000Z'
  });
  assert.equal(index.items[0].matchId, 'm2');
  assert.equal(index.items[1].matchId, 'm1');

  index = upsertReplayItem(index, {
    matchId: 'm1',
    replayId: 'r1b',
    generatedAt: '2026-05-23T12:00:00.000Z'
  });
  assert.equal(index.items.length, 2);
  assert.equal(index.items[0].matchId, 'm1');
  assert.equal(index.items[0].replayId, 'r1b');
});
