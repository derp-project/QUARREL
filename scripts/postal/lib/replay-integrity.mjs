import crypto from 'node:crypto';
import { startMatch } from '../../../src/mars-vm/trace.js';
import { REPLAY_FORMAT, transcribeMatch, winnerOf } from '../../../src/replay/replay.js';
import { SIMULATOR_VERSION } from '../../../src/simulator/types.js';

export function sha256Hex(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

/**
 * Plays a ranked match and builds its replay. Shared by the Postal runner and the Live service.
 * Warrior sources are embedded because players can overwrite them after the match.
 * @param {object} spec Valid MatchSpec
 * @param {{ name: string, source: string }[]} warriors Sources pinned by the spec, A then B
 * @returns {{ ok: boolean, errors: string[], outcome?: object, replay?: object, trace?: object }}
 *   `outcome` holds the MatchResult fields and `trace` the ReplayRef fields.
 */
export function recordMatch(spec, warriors) {
  const [a, b] = warriors.map(({ name, source }) => ({ name, source }));
  const { ok, errors, match } = startMatch(a, b, spec.settings, spec.seed);
  if (!ok) return { ok, errors };

  const traceSha256 = sha256Hex(transcribeMatch(match));
  const { reason, cycles } = match.result;
  const winner = winnerOf(match.result);
  return {
    ok,
    errors,
    outcome: { winner, reason, cycles },
    trace: { traceFormat: REPLAY_FORMAT, traceSha256, frameCount: cycles + 1, eventCount: cycles },
    replay: { format: REPLAY_FORMAT, simulatorVersion: SIMULATOR_VERSION, spec, warriors: [a, b], winner, traceSha256 }
  };
}
