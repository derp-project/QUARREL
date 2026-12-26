import test from 'node:test';
import assert from 'node:assert/strict';
import { createPostalAdapter } from '../src/modes/adapters/postalAdapter.js';

test('submitting prepares an issue for the player to post, without any token', async () => {
  const response = await createPostalAdapter().submitWarrior({ name: 'My Imp', source: 'MOV 0, 1' });
  assert.equal(response.ok, true);
  assert.equal(response.prefilled, true);
  const url = new URL(response.url);
  assert.equal(url.hostname, 'github.com');
  assert.ok(url.pathname.endsWith('/issues/new'));
  assert.equal(url.searchParams.get('template'), 'warrior.yml');
  assert.equal(url.searchParams.get('source'), ';name My Imp\nMOV 0, 1');
});

test('the player is told what a ;kill line will retire', async () => {
  const { kills } = await createPostalAdapter().submitWarrior({ name: 'New', source: ';kill Old\nMOV 0, 1' });
  assert.deepEqual(kills, { all: false, names: ['Old'] });
});

test('long warriors are left for the player to paste', async () => {
  const source = `;name Long\nMOV 0, 1\n${'; note\n'.repeat(1500)}`;
  const response = await createPostalAdapter().submitWarrior({ name: 'x', source });
  assert.equal(response.prefilled, false);
  assert.equal(response.source, source);
  assert.equal(new URL(response.url).searchParams.get('source'), null);
});

test('problems are reported before anything is sent, and never thrown', async (t) => {
  const realFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = realFetch;
  });
  const adapter = createPostalAdapter();
  assert.match((await adapter.submitWarrior({ name: 'Bad', source: 'NOT REDCODE' })).errors[0], /Unknown opcode/);
  assert.match((await adapter.getReplay('nonsense')).errors[0], /looks like/);
  assert.match((await adapter.requestMatch()).errors[0], /not requested/);

  globalThis.fetch = async () => new Response('', { status: 404 });
  assert.deepEqual((await adapter.getLeaderboard()).leaderboard.entries, []);
  assert.equal((await adapter.getMatchStatus('7')).status, 'unknown');
  globalThis.fetch = async () => {
    throw new Error('offline');
  };
  assert.deepEqual(await adapter.getLeaderboard(), { ok: false, errors: ['offline'] });
});

test('the hill is read from the fresher API when it answers', async (t) => {
  const realFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = realFetch;
  });
  globalThis.fetch = async (url) =>
    new Response(JSON.stringify({ entries: [{ name: new URL(url).hostname }] }));
  const { leaderboard } = await createPostalAdapter().getLeaderboard();
  assert.equal(leaderboard.entries[0].name, 'api.github.com');
});
