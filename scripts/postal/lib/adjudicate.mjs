import { SIMULATOR_VERSION } from '../../../src/simulator/types.js';
import { settingsLimitError } from '../../../src/simulator/limits.js';
import { validateMatchResult, validateMatchSpec } from '../../../src/contracts/v1/validators.js';
import { recordMatch, sha256Hex } from './replay-integrity.mjs';

function loadPinnedWarrior(ref, readSource) {
  const label = `${ref.ownerLogin}/${ref.warriorId}`;
  const source = readSource(ref);
  if (source == null) throw new Error(`Warrior ${label} is not registered.`);
  if (sha256Hex(source) !== ref.sourceSha256.toLowerCase()) {
    throw new Error(`Warrior ${label} changed after this match was requested; queue it again.`);
  }
  return { name: ref.warriorId, source };
}

function playMatch(spec, { readSource, policy }) {
  const limitError = settingsLimitError(spec.settings, policy);
  if (limitError) throw new Error(limitError);
  const warriorA = loadPinnedWarrior(spec.warriorARef, readSource);
  const warriorB = loadPinnedWarrior(spec.warriorBRef, readSource);
  const recording = recordMatch(spec, [warriorA, warriorB]);
  if (!recording.ok) throw new Error(recording.errors.slice(0, 10).join('; '));
  return recording;
}

/**
 * Adjudicates one queued match. Problems with the match itself produce a `failed` result rather
 * than an exception, so the queue keeps moving and the requester can see what went wrong.
 * @returns {{ result: object, replayText: string|null } | { rejected: string[] }}
 *   `rejected` means the spec is malformed, so there is no trustworthy ID to file a result under.
 */
export function adjudicate(spec, { readSource, policy, generatedBy, now }) {
  const specCheck = validateMatchSpec(spec);
  if (!specCheck.ok) return { rejected: specCheck.errors };

  const base = {
    contractVersion: 'v1',
    matchId: spec.matchId,
    specSha256: sha256Hex(JSON.stringify(spec)),
    simulatorVersion: SIMULATOR_VERSION,
    generatedAt: now,
    generatedBy
  };

  let recording;
  try {
    recording = playMatch(spec, { readSource, policy });
  } catch (error) {
    const result = { ...base, status: 'failed', reason: 'error', errors: [error.message] };
    return { result, replayText: null };
  }

  const result = {
    ...base,
    status: 'completed',
    ...recording.outcome,
    replayRef: {
      contractVersion: 'v1',
      replayId: `replay_${spec.matchId}`,
      matchId: spec.matchId,
      ...recording.trace,
      storage: { provider: 'github-pages', uri: `replays/${spec.matchId}.json`, expiresAt: null }
    }
  };
  const resultCheck = validateMatchResult(result);
  if (!resultCheck.ok) {
    throw new Error(`MatchResult validation failed (${spec.matchId}): ${resultCheck.errors.join('; ')}`);
  }
  return { result, replayText: JSON.stringify(recording.replay) };
}
