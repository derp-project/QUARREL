import { countResults, findPairing, openRound, parseBattleId, recordPath } from '../../ranked/hill.js';
import { checkWarrior, warriorName, warriorKills } from '../../ranked/submission.js';

/** Where Postal lives unless this browser is set to use a fork. */
export const POSTAL_HOME = Object.freeze({ owner: 'derp-project', repo: 'QUARREL', branch: 'ladder' });

const STORAGE_KEYS = Object.freeze({ owner: 'quarrel.postal.repoOwner', repo: 'quarrel.postal.repoName' });
const MAX_SOURCE_BYTES = 20000; // Matches maxWarriorSourceBytes in ladder/policy.json; the referee has the last word.
/** GitHub refuses very long links without saying where the limit is, so stay well short. */
const MAX_LINK_LENGTH = 6000;

function readHome() {
  const read = (key) => globalThis.window?.localStorage?.getItem(STORAGE_KEYS[key])?.trim();
  return { ...POSTAL_HOME, owner: read('owner') || POSTAL_HOME.owner, repo: read('repo') || POSTAL_HOME.repo };
}

/** The issue that submitted a warrior, with its source and the referee's reply. */
export function submissionUrl(issue) {
  const { owner, repo } = readHome();
  return `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/issues/${encodeURIComponent(issue)}`;
}

async function fetchRaw(ref, file) {
  const { owner, repo } = readHome();
  const url = `https://raw.githubusercontent.com/${[owner, repo, ref, ...file.split('/')].map(encodeURIComponent).join('/')}`;
  const response = await fetch(url);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`GitHub answered ${response.status} for ${file}.`);
  return response.text();
}

async function fetchJson(file) {
  const text = await fetchRaw(readHome().branch, file);
  return text === null ? null : JSON.parse(text);
}

/**
 * Reads the hill through GitHub's API, which lags by a minute where raw files lag by five. It allows
 * 60 requests an hour without a login, so fall back to the raw file when it refuses.
 */
async function fetchHill() {
  const { owner, repo, branch } = readHome();
  const path = [owner, repo].map(encodeURIComponent).join('/');
  try {
    const response = await fetch(`https://api.github.com/repos/${path}/contents/hill.json?ref=${branch}`, {
      headers: { Accept: 'application/vnd.github.raw+json' }
    });
    if (response.ok) return await response.json();
  } catch {
    // Offline or blocked: the raw file gives the answer, or the error to show.
  }
  return fetchJson('hill.json');
}

async function fetchContender({ name, commit, path, sourceSha256 }) {
  const source = await fetchRaw(commit, path);
  if (source === null) throw new Error(`The source of ${name} is missing at commit ${commit}.`);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(source));
  const hex = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
  if (hex !== sourceSha256) throw new Error(`The source of ${name} is not the version that fought.`);
  return { name, source };
}

const failure = (message) => ({ ok: false, errors: [message] });

/** Adapters report problems instead of throwing. */
function reporting(operation) {
  return async (...args) => {
    try {
      return await operation(...args);
    } catch (error) {
      return failure(error.message);
    }
  };
}

export function createPostalAdapter() {
  return {
    id: 'postal',
    name: 'Postal',
    capabilities: { ranked: true, submissions: true, leaderboard: true, replayLookup: true },

    async compileAndRunFromEditor() {
      return failure('Postal battles are refereed on GitHub. Use Local mode to try a warrior here.');
    },

    /**
     * Checks a warrior and prepares the issue that submits it. The player posts it themselves.
     * @returns {Promise<object>} `source` is what to submit; `prefilled` says whether `url` already contains it
     */
    submitWarrior: reporting(async ({ name, source }) => {
      const named = warriorName(source) ? source : `;name ${name}\n${source}`;
      const { errors, name: finalName } = checkWarrior(named, { maxSourceBytes: MAX_SOURCE_BYTES });
      if (errors.length > 0) return { ok: false, errors };

      const { owner, repo } = readHome();
      const link = (fields) =>
        `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/issues/new?${new URLSearchParams(fields)}`;
      const fields = { template: 'warrior.yml', title: `Warrior: ${finalName}` };
      const full = link({ ...fields, source: named });
      const prefilled = full.length <= MAX_LINK_LENGTH;
      return { ok: true, name: finalName, source: named, kills: warriorKills(named), prefilled, url: prefilled ? full : link(fields) };
    }),

    async requestMatch() {
      return failure('Postal battles are not requested: submitting a warrior plays it against the whole hill.');
    },

    /** Looks up a submission by its issue number. */
    getMatchStatus: reporting(async (issue) => {
      if (!/^\d+$/.test(issue)) return failure('Enter the issue number of a submission.');
      const challenge = await fetchJson(recordPath('challenges', issue));
      return { ok: true, matchId: issue, status: challenge ? 'completed' : 'unknown', result: challenge?.verdict };
    }),

    /** Opens one round, checking both sources and the result. `battleId` is challenger.opponent.round. */
    getReplay: reporting(async (battleId) => {
      const id = parseBattleId(battleId);
      if (!id) return failure('A battle ID looks like 42.17.1: challenger, opponent and round.');
      if (!globalThis.crypto?.subtle) return failure('Battles can only be verified over HTTPS or on localhost.');
      const challenge = await fetchJson(recordPath('challenges', id.challenger));
      const pairing = challenge?.pairings.find((entry) => entry.opponent.issue === id.opponent);
      if (!pairing) return failure(`No battle found between submissions ${id.challenger} and ${id.opponent}.`);
      const contenders = await Promise.all([challenge.warrior, pairing.opponent].map(fetchContender));
      const opened = openRound(challenge, id.opponent, id.round, ...contenders);
      return opened.ok ? { ok: true, matchId: battleId, player: opened.player } : opened;
    }),

    /** Finds how two warriors on the hill fared, from the first one's side. */
    getPairing: reporting(async (first, second) => {
      const records = await Promise.all([first, second].map((issue) => fetchJson(recordPath('challenges', issue))));
      const found = findPairing(new Map([[first, records[0]], [second, records[1]]]), first, second);
      if (!found) return failure('Those two have not fought each other.');
      const { W, L, D } = countResults(found.pairing.results);
      return {
        ok: true,
        challenger: found.challenge.warrior.issue,
        opponent: found.pairing.opponent.issue,
        rounds: found.pairing.results.length,
        wins: found.flipped ? L : W,
        losses: found.flipped ? W : L,
        draws: D
      };
    }),

    getLeaderboard: reporting(async () => {
      const hill = await fetchHill();
      return { ok: true, leaderboard: hill ?? { entries: [] } };
    })
  };
}
