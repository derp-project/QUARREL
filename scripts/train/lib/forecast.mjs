import { settleChallenge } from '../../../src/ranked/hill.js';

const TRIALS = 400;

/** What the referee would announce for these results. */
export function verdictFor(results, { members, challenger, hillSize }) {
  const opponents = members.map(({ entry }) => entry);
  const challenges = new Map(members.map(({ entry, challenge }) => [entry.issue, challenge]));
  const pairings = opponents.map((opponent, index) => ({ opponent, results: results[index] }));
  challenges.set(challenger.issue, { warrior: challenger, pairings });
  const { entries, dropped } = settleChallenge(opponents, challenger, challenges, hillSize);
  const isOurs = ({ issue }) => issue === challenger.issue;
  const placed = entries.find(isOurs);
  return { rank: placed?.rank ?? null, score: (placed ?? dropped.find(isOurs)).score };
}

/**
 * Estimates how an official challenge would vary. Each trial redraws the rounds we played, because
 * they were partly luck, and then draws an official challenge from those.
 */
export function forecast(results, context, officialRounds, random = Math.random) {
  const draw = (letters, count) => {
    let drawn = '';
    for (let round = 0; round < count; round += 1) drawn += letters[Math.floor(random() * letters.length)];
    return drawn;
  };
  const trials = Array.from({ length: TRIALS }, () =>
    verdictFor(results.map((letters) => draw(draw(letters, letters.length), officialRounds)), context)
  );
  const middle80 = (values) => {
    const sorted = values.sort((a, b) => a - b);
    return [sorted[Math.floor(TRIALS * 0.1)], sorted[Math.floor(TRIALS * 0.9)]];
  };
  const ranks = middle80(trials.map(({ rank }) => rank ?? Infinity));
  return {
    score: middle80(trials.map(({ score }) => score)),
    rank: ranks.map((rank) => (rank === Infinity ? null : rank)),
    first: trials.filter(({ rank }) => rank === 1).length / TRIALS,
    placed: trials.filter(({ rank }) => rank !== null).length / TRIALS
  };
}
