import { createMatchPlayer } from '../mars-vm/player.js';
import { startMatch } from '../mars-vm/trace.js';
import { RANKED_RULESET } from '../simulator/rulesets.js';
import { SIMULATOR_VERSION } from '../simulator/types.js';

/**
 * The hill, shared by the workflow that referees it and the page that shows it. Warriors are
 * identified by the issue that submitted them, so each version is distinct.
 * A challenge records the results of every round from the challenger's side: W, L or D.
 */
const POINTS = Object.freeze({ W: 3, D: 1, L: 0 });
const BATTLE_ID = /^(\d+)\.(\d+)\.(\d+)$/;

/** Where a submission's record lives. Grouped by thousand, as GitHub advises at most 3,000 files in a folder. */
export function recordPath(folder, issue) {
  return `${folder}/${Math.floor(issue / 1000)}/${issue}.json`;
}

/** Who goes first, and where the warriors start, in a round numbered from 1. */
function roundSetup(challenger, opponent, seed, round) {
  // Moving first can matter, so take turns.
  const challengerFirst = round % 2 === 1;
  return {
    challengerId: challengerFirst ? 0 : 1,
    seed: seed + round,
    warriors: challengerFirst ? [challenger, opponent] : [opponent, challenger]
  };
}

function resultFor(challengerId, { winnerId }) {
  if (winnerId == null) return 'D';
  return winnerId === challengerId ? 'W' : 'L';
}

/**
 * Plays every round of a pairing.
 * @returns {{ results: string, turns: number[] }} One letter and one match length per round
 */
export function playPairing(challenger, opponent, seed, rounds) {
  let results = '';
  const turns = [];
  for (let round = 1; round <= rounds; round += 1) {
    const setup = roundSetup(challenger, opponent, seed, round);
    const { ok, errors, match } = startMatch(...setup.warriors, RANKED_RULESET.settings, setup.seed);
    if (!ok) throw new Error(errors.join('; '));
    while (match.step());
    results += resultFor(setup.challengerId, match.result);
    turns.push(match.result.cycles);
  }
  return { results, turns };
}

/** Re-runs one round of a recorded challenge and confirms it ends as published. */
export function openRound(challenge, opponentIssue, round, challenger, opponent) {
  const failure = (message) => ({ ok: false, errors: [message], player: null });
  const pairing = challenge.pairings.find((entry) => entry.opponent.issue === opponentIssue);
  if (!pairing) return failure(`Submission ${challenge.warrior.issue} did not play submission ${opponentIssue}.`);
  if (!pairing.results[round - 1]) return failure(`That pairing has ${pairing.results.length} rounds.`);
  if (challenge.rulesetVersion !== RANKED_RULESET.id) {
    return failure(`This battle used the ${challenge.rulesetVersion} rules, which this version of QUARREL can't play.`);
  }

  const setup = roundSetup(challenger, opponent, challenge.seed, round);
  const opened = createMatchPlayer(...setup.warriors, RANKED_RULESET.settings, setup.seed);
  if (!opened.ok) return opened;
  const { result } = opened.player;
  const matches =
    resultFor(setup.challengerId, result) === pairing.results[round - 1] && result.cycles === pairing.turns[round - 1];
  if (matches) return opened;
  return failure(
    challenge.simulatorVersion === SIMULATOR_VERSION
      ? 'Verification failed: re-running this battle does not give the published result.'
      : `This battle was refereed by ${challenge.simulatorVersion}, and ${SIMULATOR_VERSION} plays it differently.`
  );
}

export function parseBattleId(battleId) {
  const parts = BATTLE_ID.exec(battleId)?.slice(1).map(Number);
  return parts ? { challenger: parts[0], opponent: parts[1], round: parts[2] } : null;
}

export function countResults(results) {
  const counts = { W: 0, L: 0, D: 0 };
  for (const letter of results) counts[letter] += 1;
  return counts;
}

/**
 * Finds the challenge in which two submissions met.
 * @param {Map<number, object>} challenges Challenge records by issue
 * @returns {{ challenge: object, pairing: object, flipped: boolean } | null} `flipped` when `second` was the challenger
 */
export function findPairing(challenges, first, second) {
  for (const [challenger, opponent] of [[first, second], [second, first]]) {
    const challenge = challenges.get(challenger);
    const pairing = challenge?.pairings.find((entry) => entry.opponent.issue === opponent);
    if (pairing) return { challenge, pairing, flipped: challenger === second };
  }
  return null;
}

function countsFor(challenges, issue, opponent) {
  const found = findPairing(challenges, issue, opponent);
  if (!found) throw new Error(`No record of submission ${issue} playing submission ${opponent}.`);
  const { W, L, D } = countResults(found.pairing.results);
  return found.flipped ? { W: L, L: W, D } : { W, L, D };
}

/** Scores warriors against each other, best first. The older submission wins ties. */
export function rankWarriors(warriors, challenges) {
  const scored = warriors.map((warrior) => {
    const total = { W: 0, L: 0, D: 0 };
    let points = 0;
    for (const other of warriors) {
      if (other.issue === warrior.issue) continue;
      const counts = countsFor(challenges, warrior.issue, other.issue);
      const rounds = counts.W + counts.L + counts.D;
      for (const letter of Object.keys(total)) total[letter] += counts[letter];
      points += ((counts.W * POINTS.W + counts.D * POINTS.D) * 100) / rounds;
    }
    const score = Math.round((points / Math.max(1, warriors.length - 1)) * 100) / 100;
    return { ...warrior, score, wins: total.W, losses: total.L, draws: total.D };
  });
  return scored
    .sort((a, b) => b.score - a.score || a.issue - b.issue)
    .map((entry, index) => ({ rank: index + 1, ...entry }));
}

/** Counts the challenges a warrior on the hill has survived. Challengers that fell short don't count. */
export function countDefences(issue, challenges) {
  const placed = [...challenges.values()].filter(({ verdict }) => verdict.rank !== null);
  return placed.filter(({ pairings }) => pairings.some(({ opponent }) => opponent.issue === issue)).length;
}

/** Ranks a challenger with the hill, then drops whoever no longer fits. */
export function settleChallenge(members, challenger, challenges, hillSize) {
  const standings = rankWarriors([...members, challenger], challenges);
  const staying = standings.slice(0, hillSize);
  return { entries: rankWarriors(staying, challenges), dropped: standings.slice(hillSize) };
}
