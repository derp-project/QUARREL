// Runs the real Postal script against a stand-in for the GitHub API and a real git remote.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execFile, execFileSync } from 'node:child_process';
import { createPostalAdapter } from '../src/modes/adapters/postalAdapter.js';

const SCRIPT = path.resolve('scripts/postal/process-submissions.mjs');
const DWARF = ';name Dwarf\nADD #4, 3\nMOV 2, @2\nJMP -2\nDAT #0, #0';
// Four cells long, so the Dwarf, which bombs every fourth cell, always hits it.
const TARGET = ';name Target\nJMP 1\nJMP 1\nJMP 1\nJMP -3';
const IMP = ';name Imp\nMOV 0, 1';
const ALICE = { id: 1, login: 'alice', type: 'User' };
const BOB = { id: 2, login: 'bob', type: 'User' };
const CAROL = { id: 3, login: 'Carol-C', type: 'User' };

const asForm = (source) => `### Warrior source\n\n\`\`\`text\n${source}\n\`\`\`\n`;

async function makePostal(t, policy = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'quarrel-postal-'));
  const remote = path.join(root, 'remote.git');
  execFileSync('git', ['init', '--quiet', '--bare', remote]);
  const policyFile = path.join(root, 'policy.json');
  fs.writeFileSync(policyFile, JSON.stringify({ roundsPerPairing: 4, ...policy }));

  const issues = [];
  const state = { failComments: false, beforePush: null };
  const server = http.createServer((request, response) => {
    let body = '';
    request.on('data', (chunk) => (body += chunk));
    request.on('end', () => {
      const url = new URL(request.url, 'http://localhost');
      const reply = (status, value) => {
        response.writeHead(status, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify(value));
      };
      if (request.method === 'GET' && url.pathname === '/repos/o/r/issues') {
        return reply(200, url.searchParams.get('page') === '1' ? issues.filter((issue) => issue.state === 'open') : []);
      }
      const [, number, comments] = /^\/repos\/o\/r\/issues\/(\d+)(\/comments)?$/.exec(url.pathname) ?? [];
      const issue = issues.find((entry) => entry.number === Number(number));
      if (!issue || (comments && state.failComments)) return reply(500, { message: 'broken' });
      if (comments) issue.replies.push(JSON.parse(body).body);
      else Object.assign(issue, JSON.parse(body));
      return reply(200, {});
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => {
    server.close();
    fs.rmSync(root, { recursive: true, force: true });
  });

  const git = (...args) => execFileSync('git', ['--git-dir', remote, ...args], { encoding: 'utf8', stdio: 'pipe' });
  const postal = {
    state,
    git,
    show: (name) => git('show', `ladder:${name}`),
    read: (name) => JSON.parse(postal.show(name)),
    open(user, body, extra = {}) {
      const issue = { number: issues.length + 1, state: 'open', title: 'x', user, body, replies: [], ...extra };
      issues.push(issue);
      return issue;
    },
    run: () =>
      new Promise((resolve) => {
        const env = {
          ...process.env,
          GITHUB_API_URL: `http://127.0.0.1:${server.address().port}`,
          GITHUB_REPOSITORY: 'o/r',
          GITHUB_TOKEN: 'secret-token',
          POSTAL_REMOTE: remote,
          POSTAL_POLICY_FILE: policyFile
        };
        execFile(process.execPath, [SCRIPT], { env }, (error, stdout, stderr) => resolve({ code: error?.code ?? 0, stdout, stderr }));
      }),
    standings: () => postal.read('hill.json').entries.map((entry) => `${entry.ownerLogin}/${entry.warriorId}`)
  };
  return postal;
}

/** Serves the bare remote to the browser's adapter as raw.githubusercontent.com would. */
function browseRemote(t, postal) {
  const realFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = realFetch;
  });
  globalThis.fetch = async (url) => {
    // Leave the API out, so this also covers falling back to raw files.
    if (new URL(url).hostname !== 'raw.githubusercontent.com') return new Response('', { status: 403 });
    const [, , , ref, ...file] = new URL(url).pathname.split('/').map(decodeURIComponent);
    try {
      return new Response(postal.git('show', `${ref}:${file.join('/')}`));
    } catch {
      return new Response('', { status: 404 });
    }
  };
  return createPostalAdapter();
}

test('submissions fight for the hill, get replies, and every round can be re-run in the browser', async (t) => {
  const postal = await makePostal(t);
  const dwarf = postal.open(ALICE, asForm(DWARF));
  const target = postal.open(BOB, asForm(TARGET));
  const bug = postal.open(CAROL, 'The page is blank.');
  const { code, stderr } = await postal.run();
  assert.equal(code, 0, stderr);

  assert.deepEqual(postal.standings(), ['alice/dwarf', 'bob/target']);
  const [first] = postal.read('hill.json').entries;
  assert.deepEqual([first.rank, first.score, first.wins, first.losses, first.draws], [1, 300, 4, 0, 0]);
  assert.deepEqual([dwarf.state, target.state, bug.state], ['closed', 'closed', 'open']);
  assert.match(dwarf.replies[0], /#1 of 1/);
  assert.match(target.replies[0], /#2 of 2.*\n[^]*alice\/dwarf` \| 0 \| 4 \| 0/);
  assert.deepEqual(bug.replies, []);
  assert.match(postal.git('log', '--format=%an', 'ladder'), /^(github-actions\[bot\]\n)+$/);

  const adapter = browseRemote(t, postal);
  assert.equal((await adapter.getLeaderboard()).leaderboard.entries.length, 2);
  const pairing = await adapter.getPairing(1, 2);
  assert.deepEqual([pairing.challenger, pairing.wins, pairing.losses], [2, 4, 0]);
  // Rounds take turns at who moves first.
  assert.deepEqual((await adapter.getReplay('2.1.1')).player.names, ['Target', 'Dwarf']);
  assert.deepEqual((await adapter.getReplay('2.1.2')).player.names, ['Dwarf', 'Target']);
  assert.match((await adapter.getReplay('2.1.5')).errors[0], /has 4 rounds/);
  assert.match((await adapter.getReplay('1.2.1')).errors[0], /No battle found/);
});

test('a newcomer pushes off the lowest warrior, and loses ties', async (t) => {
  const postal = await makePostal(t, { hillSize: 2 });
  postal.open(ALICE, asForm(DWARF));
  postal.open(BOB, asForm(TARGET));
  const idle = postal.open(CAROL, asForm(';name Idle\nJMP 1\nJMP 1\nJMP 1\nJMP 1\nJMP -4'));
  assert.equal((await postal.run()).code, 0);
  // Idle and Target both lose every round to the Dwarf and draw with each other.
  assert.deepEqual(postal.standings(), ['alice/dwarf', 'bob/target']);
  assert.match(idle.replies[0], /wasn't enough/);

  const second = postal.open(CAROL, asForm(';name Dwarf Two\nJMP 2\nDAT #0, #0\nADD #4, -1\nMOV -2, @-2\nJMP -2'));
  assert.equal((await postal.run()).code, 0);
  assert.ok(postal.standings().includes('Carol-C/dwarf-two'));
  assert.match(second.replies[0], /pushed off `bob\/target`/);
});

test('a new version replaces the old one but leaves its battles watchable', async (t) => {
  const postal = await makePostal(t);
  postal.open(ALICE, asForm(DWARF));
  postal.open(BOB, asForm(TARGET));
  postal.open(ALICE, asForm(DWARF.replace('ADD', 'NOP\nADD')));
  assert.equal((await postal.run()).code, 0);
  assert.deepEqual(postal.read('hill.json').entries.map((entry) => entry.issue).sort(), [2, 3]);
  assert.deepEqual(postal.read('challenges/0/3.json').pairings.map((pairing) => pairing.opponent.issue), [2]);
  const opened = await browseRemote(t, postal).getReplay('2.1.1');
  assert.deepEqual(opened.errors, undefined);
});

test('bad submissions are explained and never reach the ladder branch', async (t) => {
  const postal = await makePostal(t, { maxWarriorsPerOwner: 1, maxSubmissionsPerOwnerDay: 2 });
  postal.open(ALICE, asForm(DWARF));
  const cases = [
    [postal.open(BOB, asForm(';name Bad\nNOT REDCODE @everyone')), /Unknown opcode/],
    [postal.open(BOB, asForm('MOV 0, 1')), /Add a line such as ";name/],
    [postal.open(BOB, asForm(';name Long\nFOR 101\nDAT 0, 0\nROF')), /the limit is 100/],
    [postal.open(BOB, asForm(`;name Big\nMOV 0, 1\n${';'.repeat(20000)}`)), /the limit is 20000/],
    [postal.open(BOB, asForm(DWARF.replace('Dwarf', 'Mine ; honest'))), /already on the hill as alice\/dwarf/],
    [postal.open({ id: 9, login: 'some[bot]', type: 'Bot' }, asForm(IMP)), /Only personal/],
    [postal.open(ALICE, asForm(IMP)), /already have 1 warriors on the hill \(dwarf\)/],
    [postal.open(ALICE, asForm(DWARF.replace('ADD', 'NOP\nADD'))), /#1 of 1/],
    [postal.open(ALICE, asForm(DWARF)), /2 warriors in 24 hours/]
  ];
  const { code, stderr } = await postal.run();
  assert.equal(code, 0, stderr);
  for (const [issue, expected] of cases) {
    assert.equal(issue.state, 'closed');
    assert.equal(issue.replies.length, 1);
    assert.match(issue.replies[0], expected);
  }
  assert.deepEqual(postal.git('ls-tree', '-r', '--name-only', 'ladder', 'submissions/').trim().split('\n'), [
    'submissions/0/1.json',
    'submissions/0/9.json'
  ]);
});

test('a reply that failed is sent by the next run without fighting again', async (t) => {
  const postal = await makePostal(t);
  const issue = postal.open(ALICE, asForm(DWARF));
  postal.state.failComments = true;
  const failed = await postal.run();
  assert.equal(failed.code, 1);
  assert.doesNotMatch(failed.stdout + failed.stderr, /secret-token/);
  const tip = postal.git('rev-parse', 'ladder');

  postal.state.failComments = false;
  assert.equal((await postal.run()).code, 0);
  assert.equal(issue.replies.length, 1);
  assert.equal(issue.state, 'closed');
  assert.equal(postal.git('rev-parse', 'ladder'), tip);
});

test('a run that died after admitting a warrior resumes with the same seed and source', async (t) => {
  const postal = await makePostal(t);
  const issue = postal.open(ALICE, asForm(DWARF));
  assert.equal((await postal.run()).code, 0);
  // Rewind to just after the warrior was committed, and edit the issue as a player might.
  postal.git('update-ref', 'refs/heads/ladder', 'ladder~1');
  const { seed, sourceSha256 } = postal.read('submissions/0/1.json');
  Object.assign(issue, { state: 'open', body: asForm(IMP) });
  assert.equal((await postal.run()).code, 0);
  const challenge = postal.read('challenges/0/1.json');
  assert.equal(challenge.seed, seed);
  assert.equal(challenge.warrior.sourceSha256, sourceSha256);
});
