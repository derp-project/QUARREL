import { validateLeaderboardEntry } from '../../../src/contracts/v1/validators.js';

const INITIAL_RATING = 1000;
const WIN_POINTS = 12;
const DRAW_POINTS = 2;

/** @returns a new ladder with one completed match applied. */
export function applyResult(ladder, spec, result) {
  const entries = new Map(ladder.entries.map((entry) => [`${entry.ownerLogin}/${entry.warriorId}`, { ...entry }]));

  function entryFor({ ownerLogin, warriorId }) {
    const key = `${ownerLogin}/${warriorId}`;
    if (!entries.has(key)) {
      entries.set(key, {
        contractVersion: 'v1',
        ladderId: ladder.ladderId,
        season: ladder.season,
        rank: 0,
        warriorId,
        ownerLogin,
        rating: INITIAL_RATING,
        wins: 0,
        losses: 0,
        draws: 0,
        matchesPlayed: 0,
        updatedAt: result.generatedAt
      });
    }
    return entries.get(key);
  }

  function record(entry, outcome, points) {
    entry[outcome] += 1;
    entry.rating += points;
    entry.matchesPlayed += 1;
    entry.updatedAt = result.generatedAt;
  }

  const a = entryFor(spec.warriorARef);
  const b = entryFor(spec.warriorBRef);
  if (a !== b) {
    if (result.winner === 'draw') {
      record(a, 'draws', DRAW_POINTS);
      record(b, 'draws', DRAW_POINTS);
    } else {
      const [winner, loser] = result.winner === 'A' ? [a, b] : [b, a];
      record(winner, 'wins', WIN_POINTS);
      record(loser, 'losses', -WIN_POINTS);
    }
  }

  const ranked = [...entries.values()].sort((left, right) => right.rating - left.rating);
  ranked.forEach((entry, idx) => {
    entry.rank = idx + 1;
    const check = validateLeaderboardEntry(entry);
    if (!check.ok) {
      throw new Error(`Invalid leaderboard entry ${entry.ownerLogin}/${entry.warriorId}: ${check.errors.join('; ')}`);
    }
  });
  return { ...ladder, updatedAt: result.generatedAt, entries: ranked };
}
