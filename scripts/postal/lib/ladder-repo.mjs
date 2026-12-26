import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { recordPath } from '../../../src/ranked/hill.js';
import { readJson, writeJson, writeText } from './files.mjs';

/** The account GitHub Actions acts as, so results are signed by the referee and not by a person. */
const BOT = Object.freeze({
  name: 'github-actions[bot]',
  email: '41898282+github-actions[bot]@users.noreply.github.com'
});

/** Passes the token to git through the environment, so it is never written to disk or shown in arguments. */
function authEnv(remote, token) {
  if (!token || !remote.startsWith('https://')) return {};
  const credentials = Buffer.from(`x-access-token:${token}`).toString('base64');
  return {
    GIT_CONFIG_COUNT: '1',
    GIT_CONFIG_KEY_0: `http.${new URL(remote).origin}/.extraheader`,
    GIT_CONFIG_VALUE_0: `AUTHORIZATION: basic ${credentials}`
  };
}

/** Opens the branch that holds the hill, starting it if the repository doesn't have one yet. */
export function openLadderRepo({ dir, remote, branch, token }) {
  const env = { ...process.env, ...authEnv(remote, token), GIT_TERMINAL_PROMPT: '0' };
  const git = (...args) =>
    execFileSync('git', args, { cwd: dir, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
  const file = (name) => path.join(dir, name);

  fs.mkdirSync(dir, { recursive: true });
  git('init', '--quiet', `--initial-branch=${branch}`);
  git('remote', 'add', 'origin', remote);
  git('config', 'user.name', BOT.name);
  git('config', 'user.email', BOT.email);
  if (git('ls-remote', '--heads', 'origin', `refs/heads/${branch}`).trim()) {
    git('fetch', '--quiet', 'origin', `refs/heads/${branch}`);
    git('reset', '--quiet', '--hard', 'FETCH_HEAD');
  }

  const listRecords = (folder) =>
    fs.existsSync(file(folder))
      ? fs.readdirSync(file(folder), { recursive: true }).filter((name) => name.endsWith('.json')).map((name) => `${folder}/${name}`)
      : [];

  const repo = {
    hill: () => readJson(file('hill.json'), { entries: [] }),
    writeHill: (hill) => writeJson(file('hill.json'), hill),
    submission: (issue) => readJson(file(recordPath('submissions', issue)), null),
    submissions: () => listRecords('submissions').map((name) => readJson(file(name))),
    challenge: (issue) => readJson(file(recordPath('challenges', issue)), null),
    // One line per pairing keeps these readable without a line for each of thousands of rounds.
    writeChallenge({ pairings, ...rest }) {
      const lines = pairings.map((pairing) => `    ${JSON.stringify(pairing)}`).join(',\n');
      const head = JSON.stringify(rest, null, 2).replace(/\n}$/, '');
      writeText(file(recordPath('challenges', rest.warrior.issue)), `${head},\n  "pairings": [${lines ? `\n${lines}\n  ` : ''}]\n}\n`);
    },
    writeSubmission(submission, source) {
      writeJson(file(recordPath('submissions', submission.issue)), submission);
      writeText(file(submission.path), source);
    },
    /** The commit that introduced a submission, and so its source. */
    commitOf: (issue) => git('log', '--diff-filter=A', '--format=%H', '-1', '--', recordPath('submissions', issue)).trim(),
    sourceAt: ({ commit, path: sourcePath }) => git('show', `${commit}:${sourcePath}`),
    /** Commits everything and pushes. Fails if someone else has changed the branch since it was opened. */
    publish(message) {
      git('add', '--all');
      git('commit', '--quiet', '-m', message);
      git('push', '--quiet', 'origin', `HEAD:refs/heads/${branch}`);
    }
  };
  return repo;
}
