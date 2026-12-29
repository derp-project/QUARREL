// Rehearses a ranked challenge on your own machine: plays a warrior against the current hill and
// predicts the referee's verdict. Nothing is submitted or uploaded.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { POSTAL_HOME } from '../../src/modes/adapters/postalAdapter.js';
import { countResults } from '../../src/ranked/hill.js';
import { checkWarrior, warriorIdFor, warriorKills } from '../../src/ranked/submission.js';
import { playPairings } from '../postal/lib/battles.mjs';
import { readPostalPolicy } from '../postal/lib/policy.mjs';
import { forecast, verdictFor } from './lib/forecast.mjs';
import { copyHill } from './lib/hill-copy.mjs';
import { playInPmars } from './lib/pmars.mjs';

const POLICY_FILE = fileURLToPath(new URL('../../ladder/policy.json', import.meta.url));
const CACHE_DIR = fileURLToPath(new URL('../../.train', import.meta.url));

const USAGE = `Usage: npm run train -- <warrior.red> [options]

Plays your warrior against everyone on the hill and predicts the result. Nothing is submitted.

  --rounds <n>      Rounds against each opponent. The default, 100, is what the referee plays.
  --against <list>  Only these opponents: names or submission numbers, separated by commas.
  --as <login>      Your GitHub account, so that your ;kill lines count.
  --seed <n>        Replay the same battles as an earlier run.
  --workers <n>     Battles to play at once. The default leaves two processor cores free.
  --pmars <path>    Play in pMARS, if you have it, instead of QUARREL's simulator.
  --repo <o/name>   Train against the hill of a fork.
  --json            Print the results as JSON.`;

const INVITATION = `Found a way to make this simulator faster, with the same results? Please open a pull request:
https://github.com/${POSTAL_HOME.owner}/${POSTAL_HOME.repo}/pulls
`;

const OPTIONS = {
  rounds: { type: 'string' },
  against: { type: 'string' },
  as: { type: 'string' },
  seed: { type: 'string' },
  workers: { type: 'string' },
  pmars: { type: 'string' },
  repo: { type: 'string', default: `${POSTAL_HOME.owner}/${POSTAL_HOME.repo}` },
  json: { type: 'boolean', default: false },
  help: { type: 'boolean', short: 'h', default: false }
};

function wholeNumber(value, name, { min, fallback }) {
  if (value === undefined) return fallback;
  if (!/^\d+$/.test(value) || Number(value) < min) throw new Error(`--${name} must be a whole number, at least ${min}.`);
  return Number(value);
}

/** Picks who to fight: everyone who would be on the hill, or only those asked for. */
function chooseOpponents(members, { source, program, limits, login, against }) {
  const notes = [];
  const kills = warriorKills(source);
  const killed = new Set(kills.names.map(warriorIdFor));
  let opponents = members;

  if (killed.size > 0 || kills.all) {
    if (login) {
      const isKilled = ({ entry }) =>
        entry.ownerLogin.toLowerCase() === login.toLowerCase() && (kills.all || killed.has(entry.warriorId));
      opponents = opponents.filter((member) => !isKilled(member));
    } else {
      notes.push('Your ;kill lines were ignored. Add --as <your GitHub login> to count them.');
    }
  }
  const twin = opponents.find((member) => checkWarrior(member.source, limits).program === program);
  if (twin) {
    opponents = opponents.filter((member) => member !== twin);
    notes.push(`This program is already on the hill as ${twin.entry.name} (#${twin.entry.issue}), so it doesn't fight itself.`);
  }
  if (!against) return { opponents, notes, wholeHill: true };

  const wanted = against.split(',').map((name) => name.trim()).filter(Boolean);
  const isWanted = ({ entry }, name) => String(entry.issue) === name.replace(/^#/, '') || entry.warriorId === warriorIdFor(name);
  const missing = wanted.find((name) => !opponents.some((member) => isWanted(member, name)));
  if (missing || wanted.length === 0) throw new Error(`There is no "${missing ?? against}" to fight on the hill.`);
  return { opponents: opponents.filter((member) => wanted.some((name) => isWanted(member, name))), notes, wholeHill: false };
}

function printTable(rows) {
  const width = Math.max(...rows.map(({ name }) => name.length), 'Opponent'.length);
  const line = (name, ...cells) => `${name.padEnd(width)} ${cells.map((cell) => String(cell).padStart(6)).join('')}`;
  console.log(line('Opponent', 'Won', 'Lost', 'Drawn'));
  for (const { name, wins, losses, draws } of rows) console.log(line(name, `${wins}%`, `${losses}%`, `${draws}%`));
}

const rankText = (rank) => (rank === null ? 'off the hill' : `#${rank}`);

function printForecast({ rank, score, likely }, officialRounds) {
  const [best, worst] = likely.rank;
  const [low, high] = likely.score.map((value) => value.toFixed(0));
  console.log(rank === null ? `\nIt would miss the hill, with a score of ${score}.` : `\nIt would take #${rank}, with a score of ${score}.`);
  console.log(
    `An official challenge is ${officialRounds} rounds each, so luck matters: 8 times in 10 it would score ${low} to ${high} and finish ${
      best === worst ? rankText(best) : `between ${rankText(best)} and ${rankText(worst)}`
    }.`
  );
  if (likely.first > 0) console.log(`Chance of taking #1: ${Math.max(1, Math.round(likely.first * 100))}%.`);
}

async function main() {
  const { values, positionals } = parseArgs({ options: OPTIONS, allowPositionals: true });
  if (values.help || positionals.length !== 1) {
    console.log(USAGE);
    if (!values.help) process.exitCode = 1;
    return;
  }

  console.error(INVITATION);
  const policy = readPostalPolicy(POLICY_FILE);
  const limits = { maxSourceBytes: policy.maxWarriorSourceBytes };
  const rounds = wholeNumber(values.rounds, 'rounds', { min: 1, fallback: policy.roundsPerPairing });
  const workers = wholeNumber(values.workers, 'workers', { min: 1, fallback: Math.max(1, os.availableParallelism() - 2) });
  const seed = wholeNumber(values.seed, 'seed', { min: 0, fallback: crypto.randomInt(2 ** 31) });
  const [owner, repo, ...rest] = values.repo.split('/');
  if (!owner || !repo || rest.length > 0) throw new Error('--repo looks like owner/name.');

  const [file] = positionals;
  const source = fs.readFileSync(file, 'utf8');
  const { errors, name, warriorId, program } = checkWarrior(source, limits);
  if (errors.length > 0) throw new Error(`${file} can't fight yet:\n${errors.join('\n')}`);

  const hill = await copyHill({
    owner,
    repo,
    branch: POSTAL_HOME.branch,
    cacheDir: process.env.QUARREL_TRAIN_DIR || CACHE_DIR,
    rawUrl: process.env.QUARREL_RAW_URL
  });
  const { opponents, notes, wholeHill } = chooseOpponents(hill.members, {
    source,
    program,
    limits,
    login: values.as,
    against: values.against
  });
  if (hill.offline) notes.unshift('Could not reach GitHub, so this uses the last copy of the hill.');
  if (opponents.length === 0) throw new Error('There is nobody on the hill to fight.');

  // Progress goes to stderr, like the invitation, so that --json output stays clean.
  let played = 0;
  const showProgress = process.stderr.isTTY ? () => process.stderr.write(`\r${(played += 1)} of ${opponents.length} opponents fought`) : undefined;
  const challenger = { name, source };
  const contenders = opponents.map(({ entry, source: theirs }) => ({ name: entry.name, source: theirs }));
  const started = performance.now();
  const outcomes = values.pmars
    ? await playInPmars(values.pmars, challenger, contenders, rounds, { workers, onPlayed: showProgress })
    : await playPairings(challenger, contenders, seed, rounds, { workers, onPlayed: showProgress });
  const seconds = (performance.now() - started) / 1000;
  if (showProgress) process.stderr.write('\r\x1b[K');

  const results = outcomes.map((outcome) => outcome.results);
  const percent = (count) => Math.round((count * 1000) / rounds) / 10;
  const report = {
    name,
    rounds,
    seed: values.pmars ? null : seed,
    hillUpdatedAt: hill.updatedAt,
    seconds: Math.round(seconds * 10) / 10,
    notes,
    opponents: opponents.map(({ entry }, index) => {
      const { W, L, D } = countResults(results[index]);
      return { rank: entry.rank, issue: entry.issue, name: entry.name, wins: percent(W), losses: percent(L), draws: percent(D) };
    })
  };
  if (wholeHill) {
    // The newest submission loses ties, as it would on the real hill.
    const context = {
      members: opponents,
      challenger: { issue: Number.MAX_SAFE_INTEGER, ownerLogin: values.as ?? '', warriorId, name },
      hillSize: policy.hillSize
    };
    Object.assign(report, verdictFor(results, context), { likely: forecast(results, context, policy.roundsPerPairing) });
  }

  if (values.json) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }
  console.log(`${name} against ${wholeHill ? 'the hill' : 'the chosen opponents'}, ${rounds} rounds each\n`);
  printTable(report.opponents);
  if (wholeHill) printForecast(report, policy.roundsPerPairing);
  for (const note of notes) console.log(`\nNote: ${note}`);
  const total = rounds * opponents.length;
  console.log(
    `\n${total.toLocaleString('en-US')} battles in ${seconds.toFixed(1)}s (${(total / seconds).toFixed(0)} a second) in ${
      values.pmars ? 'pMARS' : `QUARREL's simulator. To repeat them, add --seed ${seed}`
    }.`
  );
}

try {
  await main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
