// Runs the real Postal scripts against a throwaway repository layout.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { validateMatchResult } from '../src/contracts/v1/validators.js';
import { openReplay } from '../src/replay/replay.js';
import { RANKED_RULESET, rankedRulesError } from '../src/simulator/rulesets.js';
import { sha256Hex } from '../scripts/postal/lib/replay-integrity.mjs';

const SCRIPTS = path.resolve('scripts/postal');
const NOW = '2026-05-23T12:00:00.000Z';
const DWARF = 'ADD #4, 3\nMOV 2, @2\nJMP -2\nDAT #0, #0';

function makeRepo(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'quarrel-postal-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = (name) => path.join(root, name);
  const repo = {
    exists: (name) => fs.existsSync(file(name)),
    text: (name) => fs.readFileSync(file(name), 'utf8'),
    read: (name) => JSON.parse(repo.text(name)),
    write(name, content) {
      fs.mkdirSync(path.dirname(file(name)), { recursive: true });
      fs.writeFileSync(file(name), typeof content === 'string' ? content : JSON.stringify(content));
    },
    run: (script) => execFileSync(process.execPath, [path.join(SCRIPTS, `${script}.mjs`)], { cwd: root, encoding: 'utf8', stdio: 'pipe' }),
    validate: () => spawnSync(process.execPath, [path.join(SCRIPTS, 'validate-warriors.mjs')], { cwd: root, encoding: 'utf8' }),
    addWarrior(login, warriorId, source, overrides = {}) {
      repo.write(`warriors/${login}/${warriorId}.red`, source);
      repo.write(`warriors/${login}/${warriorId}.json`, {
        contractVersion: 'v1',
        submissionId: `sub_${warriorId}`,
        createdAt: NOW,
        author: { provider: 'github', login: overrides.login ?? login, id: 1 },
        warrior: { warriorId, name: warriorId, source, sourceSha256: overrides.sha ?? sha256Hex(source), rulesetVersion: RANKED_RULESET.id },
        provenance: { repository: 'a/b', ref: 'refs/heads/main', commitSha: '0'.repeat(40) }
      });
    },
    enqueue: (...specs) => repo.write('ladder/match-queue.json', { pending: specs })
  };
  return repo;
}

function spec(matchId, a, b, overrides = {}) {
  const ref = ([ownerLogin, warriorId, source]) => ({ ownerLogin, warriorId, sourceSha256: sha256Hex(source) });
  return {
    contractVersion: 'v1',
    matchId,
    mode: 'postal',
    requestedBy: 'alice',
    requestedAt: NOW,
    rulesetVersion: RANKED_RULESET.id,
    seed: 1,
    settings: { ...RANKED_RULESET.settings },
    warriorARef: ref(a),
    warriorBRef: ref(b),
    ...overrides
  };
}

test('a first match on an empty ladder is adjudicated, ranked and replayable', async (t) => {
  const repo = makeRepo(t);
  repo.addWarrior('alice', 'dwarf', DWARF);
  // Four cells long, so the Dwarf, which bombs every fourth cell, always hits it.
  const idle = 'JMP 1\nJMP 1\nJMP 1\nJMP -3';
  repo.addWarrior('bob', 'idle', idle);
  repo.enqueue(spec('m1', ['alice', 'dwarf', DWARF], ['bob', 'idle', idle]));
  repo.run('run-matches');

  const result = repo.read('results/matches/m1.json');
  assert.deepEqual(validateMatchResult(result), { ok: true, errors: [] });
  assert.equal(result.winner, 'A');
  assert.deepEqual((await openReplay(repo.read('replays/m1.json'), result)).errors, []);
  assert.deepEqual(
    repo.read('ladder/current.json').entries.map((entry) => [entry.rank, entry.warriorId, entry.rating]),
    [[1, 'dwarf', 1012], [2, 'idle', 988]]
  );
});

test('a match between published warriors produces a small replay that verifies', async (t) => {
  const repo = makeRepo(t);
  const published = (name) => fs.readFileSync(`docs/reference/warriors/${name}.red`, 'utf8');
  const a = ['alice', 'phoenix', published('phoenix')];
  const b = ['bob', 'timescape', published('timescape')];
  repo.addWarrior(...a);
  repo.addWarrior(...b);
  repo.enqueue(spec('standard', a, b));
  repo.run('run-matches');

  const result = repo.read('results/matches/standard.json');
  assert.equal(result.status, 'completed', result.errors?.join('; '));
  assert.ok(repo.text('replays/standard.json').length < 20_000);
  // Resubmitting a warrior must not affect replays of earlier matches.
  repo.addWarrior('alice', 'phoenix', 'JMP 0');
  const opened = await openReplay(repo.read('replays/standard.json'), result);
  assert.deepEqual(opened.errors, []);
  assert.equal(opened.player.lastFrame, result.cycles);
});

test('bad requests fail individually and do not block the queue', (t) => {
  const repo = makeRepo(t);
  const good = ['alice', 'dwarf', DWARF];
  const broken = ['bob', 'broken', 'NOT REDCODE'];
  repo.addWarrior(...good);
  repo.addWarrior(...broken);
  const long = ['bob', 'long', 'FOR 101\nDAT 0, 0\nROF'];
  repo.addWarrior(...long);
  repo.enqueue(
    null,
    spec('../../escape', good, good),
    spec('uncompilable', good, broken),
    spec('missing', good, ['bob', 'ghost', 'x']),
    spec('stale', good, ['bob', 'broken', 'an older version']),
    spec('small', good, good, { settings: { ...RANKED_RULESET.settings, coreSize: 800 } }),
    spec('unnamed', good, good, { rulesetVersion: 'mvp-1' }),
    spec('long', good, long),
    spec('fine', good, good)
  );
  repo.run('run-matches');

  assert.deepEqual(repo.read('ladder/match-queue.json').pending, []);
  for (const [id, message] of [['uncompilable', /Unknown opcode/], ['missing', /not registered/], ['stale', /changed after/], ['small', /coreSize is 800/], ['unnamed', /rulesetVersion is mvp-1/], ['long', /the limit is 100/]]) {
    const result = repo.read(`results/matches/${id}.json`);
    assert.equal(validateMatchResult(result).ok, true);
    assert.equal(result.status, 'failed');
    assert.match(result.errors[0], message);
  }
  assert.equal(repo.read('results/matches/fine.json').status, 'completed');
});

test('a repeated match ID neither replaces a result nor counts twice', (t) => {
  const repo = makeRepo(t);
  const a = ['alice', 'dwarf', DWARF];
  const b = ['bob', 'idle', 'JMP 0'];
  repo.addWarrior(...a);
  repo.addWarrior(...b);
  repo.enqueue(spec('m1', a, b));
  repo.run('run-matches');
  const before = [repo.text('results/matches/m1.json'), repo.text('ladder/current.json')];
  repo.enqueue(spec('m1', b, a));
  repo.run('run-matches');
  assert.deepEqual([repo.text('results/matches/m1.json'), repo.text('ladder/current.json')], before);
});

test('the scheduler plays each pairing once per source version', (t) => {
  const repo = makeRepo(t);
  repo.addWarrior('alice', 'dwarf', DWARF);
  repo.addWarrior('bob', 'idle', 'JMP 0');
  repo.addWarrior('carol', 'imp', 'MOV 0, 1');
  const cycle = () => {
    repo.run('schedule-matches');
    repo.run('run-matches');
    repo.run('snapshot-season');
    return repo.read('ladder/current.json').entries.reduce((sum, entry) => sum + entry.matchesPlayed, 0) / 2;
  };
  assert.equal(cycle(), 3);
  assert.equal(cycle(), 3);
  assert.equal(repo.read('ladder/seasons/index.json').items.length, 1);

  repo.addWarrior('bob', 'idle', 'JMP 0, 1');
  assert.equal(cycle(), 5);
  assert.equal(repo.read('ladder/seasons/index.json').items.length, 2);
});

test('validation catches tampered, misfiled and malformed warriors; the scheduler skips them', (t) => {
  const repo = makeRepo(t);
  repo.addWarrior('alice', 'dwarf', DWARF);
  repo.addWarrior('bob', 'idle', 'JMP 0');
  assert.equal(repo.validate().status, 0);

  repo.addWarrior('mallory', 'tampered', 'JMP 0', { sha: 'a'.repeat(64) });
  repo.addWarrior('mallory', 'impostor', 'JMP 0', { login: 'alice' });
  repo.write('warriors/mallory/garbage.json', '{nope');
  const { status, stderr } = repo.validate();
  assert.equal(status, 1);
  assert.match(stderr, /sourceSha256 does not match/);
  assert.match(stderr, /manifest belongs at/);
  assert.match(stderr, /invalid JSON/);

  repo.run('schedule-matches');
  const { pending } = repo.read('ladder/match-queue.json');
  assert.equal(pending.length, 1);
  assert.equal(rankedRulesError(pending[0]), null);
});
