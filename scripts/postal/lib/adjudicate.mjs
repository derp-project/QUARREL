import { runMatch } from '../../../src/mars-vm/trace.js';
import { SIMULATOR_VERSION } from '../../../src/simulator/types.js';
import { traceLimitError } from '../../../src/simulator/limits.js';
import { validateMatchResult, validateMatchSpec } from '../../../src/contracts/v1/validators.js';
import { buildReplayPayload, serializeReplayPayload, sha256Hex } from './replay-integrity.mjs';

function winnerFromTrace(trace) {
  if (trace.result.winnerId === null) return 'draw';
  return trace.result.winnerId === 0 ? 'A' : 'B';
}

function loadPinnedWarrior(ref, readSource) {
  const label = `${ref.ownerLogin}/${ref.warriorId}`;
  const source = readSource(ref);
  if (source == null) throw new Error(`Warrior ${label} is not registered.`);
  if (sha256Hex(source) !== ref.sourceSha256.toLowerCase()) {
    throw new Error(`Warrior ${label} changed after this match was requested; queue it again.`);
  }
  return { name: ref.warriorId, source };
}

function playMatch(spec, { readSource, maxTraceCells }) {
  const limitError = traceLimitError(spec.settings, maxTraceCells);
  if (limitError) throw new Error(limitError);
  const warriorA = loadPinnedWarrior(spec.warriorARef, readSource);
  const warriorB = loadPinnedWarrior(spec.warriorBRef, readSource);
  const execution = runMatch(warriorA, warriorB, spec.settings, spec.seed);
  if (!execution.ok) throw new Error(execution.errors.slice(0, 10).join('; '));
  return execution.trace;
}

/**
 * Adjudicates one queued match. Problems with the match itself produce a `failed` result rather
 * than an exception, so the queue keeps moving and the requester can see what went wrong.
 * @returns {{ result: object, replayText: string|null } | { rejected: string[] }}
 *   `rejected` means the spec is malformed, so there is no trustworthy ID to file a result under.
 */
export function adjudicate(spec, { readSource, maxTraceCells, generatedBy, now }) {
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

  let trace;
  try {
    trace = playMatch(spec, { readSource, maxTraceCells });
  } catch (error) {
    const result = { ...base, status: 'failed', reason: 'error', errors: [error.message] };
    return { result, replayText: null };
  }

  const replayText = serializeReplayPayload(buildReplayPayload(spec.matchId, trace));
  const result = {
    ...base,
    status: 'completed',
    winner: winnerFromTrace(trace),
    reason: trace.result.reason,
    cycles: trace.result.cycles,
    replayRef: {
      contractVersion: 'v1',
      replayId: `replay_${spec.matchId}`,
      matchId: spec.matchId,
      traceFormat: trace.traceFormat,
      traceSha256: sha256Hex(replayText),
      frameCount: trace.frames.length,
      eventCount: trace.events.length,
      storage: { provider: 'github-pages', uri: `replays/${spec.matchId}.json`, expiresAt: null }
    }
  };
  const resultCheck = validateMatchResult(result);
  if (!resultCheck.ok) {
    throw new Error(`MatchResult validation failed (${spec.matchId}): ${resultCheck.errors.join('; ')}`);
  }
  return { result, replayText };
}
