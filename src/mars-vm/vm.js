import { DEFAULT_SETTINGS } from '../simulator/types.js';
import { initializeBattlefieldWithPolicy } from './battlefield.js';
import { cloneInstruction } from './instructions.js';
import { executeInstruction } from './opcodeHandlers.js';
import { makeEvent, makeFrame } from './recording.js';
import { makeCycleLimitResult, makeTerminalResult } from './results.js';
import { aliveWarriors, applyProcessOutcome, pickWarrior } from './scheduler.js';
import { normalizeInstructionProfile, normalizeInstructionSet } from '../simulator/instructionSets.js';
import { normalizeStartPolicy } from '../simulator/types.js';

export function executeMatch(programA, programB, settings = {}) {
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
    seed: mergedSettings.seed
  });
  const processBook = new Map(
    warriors.map((warrior) => [
      warrior.id,
      {
        queueIds: warrior.queue.map((_, idx) => idx + 1),
        nextId: warrior.queue.length + 1
      }
    ])
  );

  const frames = [makeFrame(0, core, warriors, null, null, [])];
  const events = [];
  let cycle = 0;
  let turn = 0;
  let result = { winnerId: null, reason: 'cycle_limit', cycles: 0 };

  while (cycle < maxCycles) {
    const live = aliveWarriors(warriors);
    if (live.length <= 1) {
      result = makeTerminalResult(live, cycle);
      break;
    }

    const warrior = pickWarrior(warriors, turn);
    if (!warrior) {
      result = { winnerId: null, reason: 'mutual_destruction', cycles: cycle };
      break;
    }

    const processState = processBook.get(warrior.id) || { queueIds: [], nextId: 1 };
    while (processState.queueIds.length < warrior.queue.length) {
      processState.queueIds.push(processState.nextId);
      processState.nextId += 1;
    }

    const pc = warrior.queue.shift();
    let processId = processState.queueIds.shift();
    if (processId == null) {
      processId = processState.nextId;
      processState.nextId += 1;
    }
    const instruction = cloneInstruction(core[pc].instruction);
    const outcome = executeInstruction({
      core,
      pc,
      instruction,
      warrior,
      coreSize,
      processLimit,
      instructionSet: mergedSettings.instructionSet
    });
    const scheduledOutcome = applyProcessOutcome(warrior, outcome, processLimit);
    if (!scheduledOutcome.died) {
      processState.queueIds.push(processId);
    }
    if (scheduledOutcome.spawned != null) {
      processState.queueIds.push(processState.nextId);
      processState.nextId += 1;
    }
    processBook.set(warrior.id, processState);

    events.push(makeEvent(cycle, warrior.id, processId, pc, instruction, scheduledOutcome, coreSize));

    cycle += 1;
    turn = (turn + 1) % warriors.length;
    frames.push(makeFrame(cycle, core, warriors, warrior.id, pc, scheduledOutcome.writes));
  }

  if (cycle >= maxCycles) {
    result = makeCycleLimitResult(aliveWarriors(warriors), cycle);
  }

  return {
    traceVersion: 2,
    traceFormat: 'quarrel-trace-v2',
    settings: mergedSettings,
    frames,
    events,
    result
  };
}
