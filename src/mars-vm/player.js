import { makeEvent, makeFrame } from './recording.js';
import { startMatch } from './trace.js';

const RECENT_TURNS = 32;

/**
 * Plays a match back by re-running it, holding only the current turn in memory. Moving forward
 * steps the simulator; moving back restarts it.
 * Frame 0 is the initial load, and frame N is the state after N turns.
 */
export function createMatchPlayer(warriorA, warriorB, settings, seed = 0) {
  const first = startMatch(warriorA, warriorB, settings, seed);
  if (!first.ok) return { ok: false, errors: first.errors, player: null };

  let match = first.match;
  let recent = [[], []];
  let lastTurn = null;

  function advance() {
    lastTurn = match.step();
    const turns = recent[lastTurn.warriorId];
    turns.push(lastTurn);
    if (turns.length > RECENT_TURNS) turns.shift();
  }

  function restart() {
    match = startMatch(warriorA, warriorB, settings, seed).match;
    recent = [[], []];
    lastTurn = null;
  }

  const toEvent = (turn) => makeEvent(turn, match.settings.coreSize);

  while (!match.result) advance();

  const player = {
    names: [warriorA.name, warriorB.name],
    seed,
    settings: match.settings,
    result: match.result,
    lastFrame: match.cycle,

    /** Moves to a frame, clamped to the match, and returns it. */
    seek(index) {
      const target = Math.max(0, Math.min(player.lastFrame, index));
      if (target < match.cycle) restart();
      while (match.cycle < target) advance();
      const { core, warriors, cycle } = match;
      return makeFrame(
        cycle,
        core,
        warriors,
        lastTurn?.warriorId ?? null,
        lastTurn?.pc ?? null,
        lastTurn?.outcome.writes ?? []
      );
    },

    /** The turn that produced the current frame, or null at the initial load. */
    currentEvent: () => (lastTurn ? toEvent(lastTurn) : null),

    /** A warrior's latest turns up to the current frame, oldest first (at most 32). */
    recentEvents: (warriorId, count = RECENT_TURNS) => recent[warriorId].slice(-count).map(toEvent)
  };
  return { ok: true, errors: [], player };
}
