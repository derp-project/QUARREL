import { RANKED_RULESET } from '../../../src/simulator/rulesets.js';
import { sha256Hex } from './replay-integrity.mjs';

function warriorRef({ manifest }) {
  return {
    warriorId: manifest.warrior.warriorId,
    ownerLogin: manifest.author.login,
    sourceSha256: manifest.warrior.sourceSha256
  };
}

/**
 * Builds the match for a pairing. The ID and seed depend only on the ruleset and the two warriors'
 * source, so a pairing is ranked once per version however often the scheduler runs.
 */
function makeMatchSpec(first, second, now) {
  const refs = [warriorRef(first), warriorRef(second)];
  const digest = sha256Hex(JSON.stringify([RANKED_RULESET.id, ...refs]));
  // Moving first is an advantage, so let the digest decide who does.
  if (Number.parseInt(digest[8], 16) % 2 === 1) refs.reverse();
  return {
    contractVersion: 'v1',
    matchId: `sched_${digest.slice(0, 32)}`,
    mode: 'postal',
    requestedBy: 'scheduler',
    requestedAt: now,
    rulesetVersion: RANKED_RULESET.id,
    seed: Number.parseInt(digest.slice(0, 7), 16),
    settings: { ...RANKED_RULESET.settings },
    warriorARef: refs[0],
    warriorBRef: refs[1]
  };
}

/** Returns up to `budget` round-robin matches that `isTaken` says are neither queued nor played. */
export function selectMatches({ warriors, isTaken, budget, now }) {
  const selected = [];
  for (let i = 0; i < warriors.length; i += 1) {
    for (let j = i + 1; j < warriors.length; j += 1) {
      if (selected.length >= budget) return selected;
      const spec = makeMatchSpec(warriors[i], warriors[j], now);
      if (!isTaken(spec.matchId)) selected.push(spec);
    }
  }
  return selected;
}
