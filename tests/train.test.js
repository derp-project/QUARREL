// Runs the real trainer against a stand-in for GitHub's file server.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { playPairing, recordPath } from '../src/ranked/hill.js';
import { forecast } from '../scripts/train/lib/forecast.mjs';
import { sha256Hex } from '../scripts/postal/lib/files.mjs';

const DWARF = ';name Dwarf\nADD #4, 3\nMOV 2, @2\nJMP -2\nDAT #0, #0\n';
const TARGET = ';name Target\nJMP 1\nJMP 1\nJMP 1\nJMP -3\n';
const IMP = ';name Imp\nMOV 0, 1\n';

async function makeHill(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'quarrel-train-test-'));
  const member = (issue, ownerLogin, name, source) => ({
    rank: issue,
    issue,
    ownerLogin,
    warriorId: name.toLowerCase(),
    name,
    sourceSha256: sha256Hex(source),
    path: `warriors/${ownerLogin}/${name.toLowerCase()}.red`,
    commit: `c${issue}`
  });
  const target = member(1, 'alice', 'Target', TARGET);
  const imp = member(2, 'bob', 'Imp', IMP);
  const { results } = playPairing({ name: 'Imp', source: IMP }, { name: 'Target', source: TARGET }, 5, 4);
  const files = {
    '/o/r/ladder/hill.json': JSON.stringify({ updatedAt: '2026-01-01T00:00:00.000Z', entries: [target, imp] }),
    [`/o/r/c1/${target.path}`]: TARGET,
    [`/o/r/c2/${imp.path}`]: IMP,
    [`/o/r/ladder/${recordPath('challenges', 1)}`]: JSON.stringify({ warrior: target, pairings: [] }),
    [`/o/r/ladder/${recordPath('challenges', 2)}`]: JSON.stringify({ warrior: imp, pairings: [{ opponent: target, results }] })
  };
  const requests = [];
  const state = { down: false };
  const server = http.createServer((request, response) => {
    requests.push(request.url);
    const body = state.down ? undefined : files[decodeURIComponent(request.url)];
    response.writeHead(body === undefined ? 404 : 200);
    response.end(body);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => {
    server.close();
    fs.rmSync(root, { recursive: true, force: true });
  });

  const train = (source, ...options) => {
    const file = path.join(root, 'mine.red');
    fs.writeFileSync(file, source);
    const args = [path.resolve('scripts/train/train.mjs'), file, '--repo', 'o/r', '--rounds', '4', ...options];
    const env = { ...process.env, QUARREL_TRAIN_DIR: path.join(root, 'cache'), QUARREL_RAW_URL: `http://127.0.0.1:${server.address().port}` };
    return new Promise((resolve) => {
      execFile(process.execPath, args, { env }, (error, stdout, stderr) => resolve({ code: error?.code ?? 0, stdout, stderr }));
    });
  };
  return { train, requests, files, state, root };
}

const report = ({ code, stdout, stderr }) => {
  assert.equal(code, 0, stderr);
  return JSON.parse(stdout);
};

test('the trainer plays the battles the referee would and predicts a place', async (t) => {
  const { train } = await makeHill(t);
  const result = report(await train(DWARF, '--json', '--seed', '7'));
  const official = playPairing({ name: 'Dwarf', source: DWARF }, { name: 'Imp', source: IMP }, 7, 4).results;
  const imp = result.opponents.find(({ name }) => name === 'Imp');
  assert.equal(imp.wins, (official.split('W').length - 1) * 25);
  assert.equal(result.opponents.find(({ name }) => name === 'Target').wins, 100);
  assert.equal(result.rank, 1);
  assert.equal(result.likely.placed, 1);
  const again = report(await train(DWARF, '--json', '--seed', '7'));
  assert.deepEqual(again.opponents, result.opponents);
});

test('the trainer keeps its copy of the hill and works without a connection', async (t) => {
  const { train, requests, state } = await makeHill(t);
  report(await train(DWARF, '--json'));
  assert.equal(requests.length, 5);
  report(await train(DWARF, '--json'));
  assert.equal(requests.length, 6, 'only the standings are fetched again');
  state.down = true;
  assert.match(report(await train(DWARF, '--json')).notes[0], /last copy/);
});

test('the trainer refuses a source that is not the one that fought', async (t) => {
  const { train, files } = await makeHill(t);
  files['/o/r/c2/warriors/bob/imp.red'] = DWARF;
  const { code, stderr } = await train(DWARF);
  assert.equal(code, 1);
  assert.match(stderr, /Imp is damaged/);
});

test('the trainer chooses opponents by name, number, twin and ;kill', async (t) => {
  const { train } = await makeHill(t);
  const names = async (...args) => report(await train(...args, '--json')).opponents.map(({ name }) => name);
  assert.deepEqual(await names(DWARF, '--against', 'imp'), ['Imp']);
  assert.deepEqual(await names(DWARF, '--against', '#1'), ['Target']);
  assert.deepEqual(await names(IMP), ['Target']);
  assert.deepEqual(await names(`;kill Imp\n${DWARF}`), ['Target', 'Imp']);
  assert.deepEqual(await names(`;kill Imp\n${DWARF}`, '--as', 'BOB'), ['Target']);
  assert.deepEqual(await names(`;kill Imp\n${DWARF}`, '--as', 'alice'), ['Target', 'Imp']);
  const { code, stderr } = await train(DWARF, '--against', 'nobody');
  assert.equal(code, 1);
  assert.match(stderr, /no "nobody"/);
});

test('the trainer explains bad input without a stack trace', async (t) => {
  const { train } = await makeHill(t);
  for (const [source, ...options] of [['FOO 1'], [DWARF, '--rounds', 'x'], [DWARF, '--pmars', '/no/such/pmars']]) {
    const { code, stdout, stderr } = await train(source, ...options);
    assert.equal(code, 1);
    assert.equal(stdout, '');
    assert.doesNotMatch(stderr, /\n\s+at /);
  }
});

test('the trainer passes the ranked rules to pMARS and reads its counts', async (t) => {
  const { train, root } = await makeHill(t);
  const fake = path.join(root, 'pmars');
  fs.writeFileSync(fake, `#!${process.execPath}\nrequire('fs').writeFileSync(${JSON.stringify(path.join(root, 'args'))}, process.argv.slice(2).join(' '));\nconsole.log('Results: 3 0 1');\n`, { mode: 0o755 });
  const result = report(await train(DWARF, '--json', '--pmars', fake));
  assert.deepEqual(result.opponents.map(({ wins, losses, draws }) => [wins, losses, draws]), [[75, 0, 25], [75, 0, 25]]);
  assert.match(fs.readFileSync(path.join(root, 'args'), 'utf8'), /^-b -r 4 -s 8000 -c 80000 -p 8000 -l 100 -d 100 /);
});

test('a forecast is certain only when the rounds were', () => {
  const entry = { issue: 1, ownerLogin: 'alice', warriorId: 'target', name: 'Target' };
  const context = {
    members: [{ entry, challenge: { warrior: entry, pairings: [] } }],
    challenger: { issue: 2, ownerLogin: 'bob', warriorId: 'mine', name: 'Mine' },
    hillSize: 1
  };
  assert.equal(forecast(['WWWW'], context, 100).first, 1);
  assert.equal(forecast(['LLLL'], context, 100).placed, 0);
  const close = forecast(['WL'.repeat(50)], context, 100);
  assert.ok(close.first > 0.2 && close.first < 0.8);
  assert.ok(close.score[0] < close.score[1]);
});
