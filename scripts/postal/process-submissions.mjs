// Referees every open warrior submission. Runs in the Postal workflow; see ADR 0002.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isSameWarrior, settleChallenge } from '../../src/ranked/hill.js';
import { sourceFromIssue } from '../../src/ranked/submission.js';
import { RANKED_RULESET } from '../../src/simulator/rulesets.js';
import { SIMULATOR_VERSION } from '../../src/simulator/types.js';
import { playPairings } from './lib/battles.mjs';
import { createGithubClient } from './lib/github.mjs';
import { openLadderRepo } from './lib/ladder-repo.mjs';
import { readPostalPolicy } from './lib/policy.mjs';
import { rejectionReply, verdictReply } from './lib/replies.mjs';
import { reviewSubmission } from './lib/submission.mjs';

const POLICY_FILE = fileURLToPath(new URL('../../ladder/policy.json', import.meta.url));
const WORKFLOW_FILE = 'postal.yml';
/** Stop starting new challenges after this long, well inside the workflow's timeout. */
const TIME_BUDGET_MS = 15 * 60 * 1000;

function requireEnv(name) {
  if (!process.env[name]) throw new Error(`${name} is not set. This script is meant to run in GitHub Actions.`);
  return process.env[name];
}

/** Commits the warrior and its seed before any battle, so the seed can't depend on the results. */
function admit(repo, { warrior, source }) {
  const submission = {
    ...warrior,
    path: `warriors/${warrior.ownerLogin}/${warrior.warriorId}.red`,
    seed: crypto.randomInt(2 ** 31),
    submittedAt: new Date().toISOString()
  };
  repo.writeSubmission(submission, source);
  repo.publish(`submit: ${warrior.ownerLogin}/${warrior.warriorId} (#${warrior.issue})`);
  return submission;
}

async function referee(repo, { seed, submittedAt, ...submission }, policy) {
  const warrior = { ...submission, commit: repo.commitOf(submission.issue) };
  const members = repo.hill().entries.map(({ rank, score, wins, losses, draws, ...member }) => member);
  const opponents = members.filter((member) => !isSameWarrior(member, warrior));
  const contender = (entry) => ({ name: entry.name, source: repo.sourceAt(entry) });

  const outcomes = await playPairings(contender(warrior), opponents.map(contender), seed, policy.roundsPerPairing);
  const challenge = {
    contractVersion: 'v1',
    rulesetVersion: RANKED_RULESET.id,
    simulatorVersion: SIMULATOR_VERSION,
    warrior,
    seed,
    rounds: policy.roundsPerPairing,
    playedAt: new Date().toISOString(),
    pairings: opponents.map((opponent, index) => ({ opponent, ...outcomes[index] }))
  };

  const challenges = new Map(members.map(({ issue }) => [issue, repo.challenge(issue)]));
  challenges.set(warrior.issue, challenge);
  const { entries, dropped } = settleChallenge(members, warrior, challenges, policy.hillSize);
  const placed = entries.find((entry) => entry.issue === warrior.issue);
  challenge.verdict = {
    rank: placed?.rank ?? null,
    score: (placed ?? dropped.find((entry) => entry.issue === warrior.issue)).score,
    hillCount: entries.length,
    dropped: dropped.map(({ issue, ownerLogin, warriorId }) => ({ issue, ownerLogin, warriorId }))
  };

  repo.writeChallenge(challenge);
  repo.writeHill({
    contractVersion: 'v1',
    ladderId: 'postal-main',
    rulesetVersion: RANKED_RULESET.id,
    updatedAt: challenge.playedAt,
    hillSize: policy.hillSize,
    entries
  });
  repo.publish(`battle: ${warrior.ownerLogin}/${warrior.warriorId} (#${warrior.issue}) ${placed ? `takes #${placed.rank}` : 'falls short'}`);
  return challenge;
}

async function handleIssue(issue, { github, openRepo, policy }) {
  // Start from the published branch each time, so a failure can't leak into the next submission.
  const repo = openRepo();
  let challenge = repo.challenge(issue.number);
  if (!challenge) {
    let submission = repo.submission(issue.number);
    if (!submission) {
      const review = reviewSubmission(issue, {
        hill: repo.hill(),
        admitted: repo.submissions(),
        sourceOf: repo.sourceAt,
        policy,
        now: new Date()
      });
      if (review.errors.length > 0) {
        await github.comment(issue.number, rejectionReply(review.errors));
        await github.close(issue.number, 'not_planned');
        return 'rejected';
      }
      submission = admit(repo, review);
    }
    challenge = await referee(repo, submission, policy);
  }
  await github.comment(issue.number, verdictReply(challenge));
  await github.close(issue.number, 'completed');
  return challenge.verdict.rank ? `placed #${challenge.verdict.rank}` : 'fell short';
}

async function main() {
  const repository = requireEnv('GITHUB_REPOSITORY');
  const token = requireEnv('GITHUB_TOKEN');
  const github = createGithubClient({ apiUrl: process.env.GITHUB_API_URL || 'https://api.github.com', repository, token });
  const workspace = fs.mkdtempSync(path.join(process.env.RUNNER_TEMP || os.tmpdir(), 'quarrel-ladder-'));
  let opened = 0;
  const openRepo = () =>
    openLadderRepo({
      dir: path.join(workspace, String((opened += 1))),
      remote: process.env.POSTAL_REMOTE || `${process.env.GITHUB_SERVER_URL || 'https://github.com'}/${repository}.git`,
      branch: process.env.POSTAL_LADDER_BRANCH || 'ladder',
      token
    });

  const policy = readPostalPolicy(process.env.POSTAL_POLICY_FILE || POLICY_FILE);
  const deadline = Date.now() + TIME_BUDGET_MS;
  const waiting = (await github.listOpenIssues()).filter((issue) => sourceFromIssue(issue.body) !== null);
  console.log(`[postal] ${waiting.length} open submissions.`);

  for (const [index, issue] of waiting.entries()) {
    if (Date.now() > deadline) {
      console.log(`[postal] Out of time with ${waiting.length - index} left; starting another run.`);
      await github.startWorkflow(WORKFLOW_FILE, requireEnv('GITHUB_REF_NAME'));
      return;
    }
    try {
      console.log(`[postal] #${issue.number}: ${await handleIssue(issue, { github, openRepo, policy })}`);
    } catch (error) {
      // Leave the issue open for the next run, and let the others go ahead.
      console.error(`[postal] #${issue.number} failed: ${error.stack}`);
      process.exitCode = 1;
    }
  }
}

await main();
