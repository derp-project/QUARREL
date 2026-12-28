import { validateMatchSpec } from '../contracts/v1/validators.js';
import { createMatchPlayer } from '../mars-vm/player.js';
import { startMatch } from '../mars-vm/trace.js';
import { settingsLimitError } from '../simulator/limits.js';
import { SIMULATOR_VERSION } from '../simulator/types.js';

/**
 * A replay is the recipe for a match (spec and warrior sources) plus its expected outcome.
 * Playing it back means running the match again and checking the transcript hash.
 */
export const REPLAY_FORMAT = 'quarrel-replay-v1';

export function winnerOf(result) {
  if (result.winnerId == null) return 'draw';
  return result.winnerId === 0 ? 'A' : 'B';
}

/**
 * Runs a match to the end and describes every turn plus the final core and queues as text.
 * Hashes of this text are published, so changing its layout breaks existing replays.
 */
export function transcribeMatch(match) {
  const lines = [];
  for (let turn = match.step(); turn; turn = match.step()) {
    const { died, nextPc, spawned } = turn.outcome;
    lines.push(`${turn.warriorId} ${turn.pc} ${died ? '-' : nextPc} ${spawned ?? '-'}`);
  }
  match.core.forEach(({ instruction, owner }) => {
    const { opcode, appliedModifier, modifier, a, b } = instruction;
    lines.push(`${opcode}.${appliedModifier || modifier || '-'} ${a.mode}${a.value} ${b.mode}${b.value} ${owner ?? '-'}`);
  });
  match.warriors.forEach(({ queue }) => lines.push(queue.toArray().join(' ')));
  const { winnerId, reason, cycles } = match.result;
  lines.push(`${winnerId ?? '-'} ${reason} ${cycles}`);
  return lines.join('\n');
}

async function sha256Hex(text) {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function shapeErrors(replay) {
  if (replay?.format !== REPLAY_FORMAT) return ['Unsupported replay format.'];
  const spec = validateMatchSpec(replay.spec);
  if (!spec.ok) return spec.errors.map((error) => `Replay spec: ${error}`);
  const limitError = settingsLimitError(replay.spec.settings);
  if (limitError) return [limitError];
  const { warriors } = replay;
  const warriorsOk =
    Array.isArray(warriors) &&
    warriors.length === 2 &&
    warriors.every((warrior) => typeof warrior?.name === 'string' && typeof warrior?.source === 'string');
  return warriorsOk ? [] : ['Replay must contain two warriors with a name and source.'];
}

/** Checks that a replay belongs to the published result for the same match. */
async function publishedResultErrors(replay, published) {
  const matches =
    published.matchId === replay.spec.matchId &&
    published.specSha256 === (await sha256Hex(JSON.stringify(replay.spec))) &&
    published.winner === replay.winner &&
    published.replayRef?.traceSha256 === replay.traceSha256;
  return matches ? [] : ['Replay does not match the published result.'];
}

/**
 * Re-runs a replay and confirms it reproduces what was recorded.
 * @param {object} replay
 * @param {object} [published] MatchResult to check the replay against
 * @returns {Promise<{ ok: boolean, errors: string[], player: object|null }>}
 */
export async function openReplay(replay, published = null) {
  const failure = (errors) => ({ ok: false, errors, player: null });
  if (!globalThis.crypto?.subtle) return failure(['Replays can only be verified over HTTPS or on localhost.']);
  const badShape = shapeErrors(replay);
  if (badShape.length > 0) return failure(badShape);

  const { spec, warriors } = replay;
  const refs = [spec.warriorARef, spec.warriorBRef];
  for (const [index, { name, source }] of warriors.entries()) {
    if ((await sha256Hex(source)) !== refs[index].sourceSha256.toLowerCase()) {
      return failure([`Replay source for ${name} is not the version that was queued.`]);
    }
  }
  if (published) {
    const mismatch = await publishedResultErrors(replay, published);
    if (mismatch.length > 0) return failure(mismatch);
  }

  const run = startMatch(...warriors, spec.settings, spec.seed);
  if (!run.ok) return failure(run.errors);
  const traceSha256 = await sha256Hex(transcribeMatch(run.match));
  if (traceSha256 !== replay.traceSha256 || winnerOf(run.match.result) !== replay.winner) {
    return failure([
      replay.simulatorVersion === SIMULATOR_VERSION
        ? 'Replay verification failed: re-running the match gives a different battle.'
        : `This replay was recorded by ${replay.simulatorVersion}, and ${SIMULATOR_VERSION} plays it differently.`
    ]);
  }
  return createMatchPlayer(...warriors, spec.settings, spec.seed);
}
