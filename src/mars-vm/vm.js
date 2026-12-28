import { DEFAULT_SETTINGS } from '../simulator/types.js';
import { initializeBattlefieldWithPolicy } from './battlefield.js';
import { executeInstruction } from './opcodeHandlers.js';
import { ProcessQueue } from './processQueue.js';
import { makeEvent, makeFrame } from './recording.js';
import { makeCycleLimitResult, makeTerminalResult } from './results.js';
import { aliveWarriors, applyProcessOutcome, pickWarrior } from './scheduler.js';
import { normalizeInstructionProfile, normalizeInstructionSet } from '../simulator/instructionSets.js';
import { normalizeStartPolicy } from '../simulator/types.js';

/**
 * Sets up a match that advances one turn at a time and keeps only its current state, so callers
 * choose what to record. `result` is null until the match is over.
 */
export function createMatch(programA, programB, settings = {}) {
  const mergedSettings = {
    ...DEFAULT_SETTINGS,
    ...settings
  };
  mergedSettings.instructionSet = normalizeInstructionSet(mergedSettings.instructionSet);
  mergedSettings.instructionProfile = normalizeInstructionProfile(
    mergedSettings.instructionProfile,
    mergedSettings.instructionSet
  );
  mergedSettings.startPolicy = normalizeStartPolicy(mergedSettings.startPolicy);
  const { coreSize, maxCycles, processLimit } = mergedSettings;
  const { core, warriors } = initializeBattlefieldWithPolicy(programA, programB, coreSize, {
    startPolicy: mergedSettings.startPolicy,
    seed: mergedSettings.seed,
    minDistance: mergedSettings.minDistance
  });
  // Mirrors each warrior's process queue with stable process IDs for the execution log.
  const processIds = warriors.map(({ queue }) => ({
    queue: new ProcessQueue(queue.map((_, idx) => idx + 1)),
    nextId: queue.length + 1
  }));
  for (const warrior of warriors) warrior.queue = new ProcessQueue(warrior.queue);

  const match = { settings: mergedSettings, core, warriors, cycle: 0, result: null, step };

  function settle() {
    // Called every turn, so leave early while the match goes on.
    if (match.cycle < maxCycles && warriors.every((warrior) => warrior.queue.length > 0)) return;
    const live = aliveWarriors(warriors);
    if (match.cycle >= maxCycles) match.result = makeCycleLimitResult(live, match.cycle);
    else if (live.length <= 1) match.result = makeTerminalResult(live, match.cycle);
  }

  /** Runs one turn and describes it, or returns null once the match is over. */
  function step() {
    if (match.result) return null;
    const warrior = pickWarrior(warriors, match.cycle);
    const ids = processIds[warrior.id];
    const pc = warrior.queue.shift();
    const processId = ids.queue.shift();
    const instruction = core[pc].instruction;
    const executed = executeInstruction({
      core,
      pc,
      instruction,
      warrior,
      coreSize,
      processLimit,
      instructionSet: mergedSettings.instructionSet
    });
    const outcome = applyProcessOutcome(warrior, executed, processLimit);
    if (!outcome.died) ids.queue.push(processId);
    if (outcome.spawned != null) {
      ids.queue.push(ids.nextId);
      ids.nextId += 1;
    }

    const turn = { cycle: match.cycle, warriorId: warrior.id, processId, pc, instruction, outcome };
    match.cycle += 1;
    settle();
    return turn;
  }

  settle();
  return match;
}

/** Plays a whole match, recording every frame and event. Memory grows with coreSize * maxCycles. */
export function executeMatch(programA, programB, settings = {}) {
  const match = createMatch(programA, programB, settings);
  const { core, warriors } = match;
  const frames = [makeFrame(0, core, warriors, null, null, [])];
  const events = [];
  for (let turn = match.step(); turn; turn = match.step()) {
    events.push(makeEvent(turn, match.settings.coreSize));
    frames.push(makeFrame(match.cycle, core, warriors, turn.warriorId, turn.pc, turn.outcome.writes));
  }

  return {
    traceVersion: 2,
    traceFormat: 'quarrel-trace-v2',
    settings: match.settings,
    frames,
    events,
    result: match.result
  };
}
