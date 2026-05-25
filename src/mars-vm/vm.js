import { DEFAULT_SETTINGS, makeDat, mod } from '../simulator/types.js';

function cloneInstruction(inst) {
  return {
    opcode: inst.opcode,
    a: { ...inst.a },
    b: { ...inst.b },
    line: inst.line
  };
}

function readValue(core, pc, operand, coreSize) {
  if (operand.mode === '#') {
    return operand.value;
  }
  const idx = mod(pc + operand.value, coreSize);
  return core[idx].instruction.b.value;
}

function resolveAddress(pc, operand, coreSize) {
  return mod(pc + operand.value, coreSize);
}

function makeFrame(cycle, core, warriors, activeWarriorId, pc, writes = []) {
  return {
    cycle,
    activeWarriorId,
    pc,
    writes: [...writes],
    owners: core.map((cell) => cell.owner),
    opcodes: core.map((cell) => cell.instruction.opcode),
    processes: warriors.map((warrior) => ({
      warriorId: warrior.id,
      queue: [...warrior.queue]
    }))
  };
}

function makeEmptyCore(coreSize) {
  return Array.from({ length: coreSize }, () => ({
    instruction: makeDat(),
    owner: null
  }));
}

function placeProgram(core, program, start, owner, coreSize) {
  program.instructions.forEach((inst, idx) => {
    const address = mod(start + idx, coreSize);
    core[address] = { instruction: cloneInstruction(inst), owner };
  });
}

function initializeBattlefield(programA, programB, coreSize) {
  const core = makeEmptyCore(coreSize);
  const startA = mod(programA.origin || 0, coreSize);
  const startB = mod(startA + Math.floor(coreSize / 2), coreSize);

  placeProgram(core, programA, startA, 0, coreSize);
  placeProgram(core, programB, startB, 1, coreSize);

  return {
    core,
    warriors: [
      { id: 0, name: programA.name, queue: [startA] },
      { id: 1, name: programB.name, queue: [startB] }
    ]
  };
}

function pickWarrior(warriors, turn) {
  for (let offset = 0; offset < warriors.length; offset += 1) {
    const candidate = warriors[(turn + offset) % warriors.length];
    if (candidate.queue.length > 0) {
      return candidate;
    }
  }
  return null;
}

function aliveWarriors(warriors) {
  return warriors.filter((warrior) => warrior.queue.length > 0);
}

function makeTerminalResult(live, cycle) {
  return {
    winnerId: live.length === 1 ? live[0].id : null,
    reason: live.length === 1 ? 'elimination' : 'mutual_destruction',
    cycles: cycle
  };
}

function makeCycleLimitResult(live, cycle) {
  return {
    winnerId: live.length === 1 ? live[0].id : null,
    reason: 'cycle_limit',
    cycles: cycle
  };
}

function makeStepOutcome(pc, coreSize) {
  return {
    nextPc: mod(pc + 1, coreSize),
    writes: [],
    died: false,
    spawned: null
  };
}

function executeDat({ pc, coreSize }) {
  return {
    ...makeStepOutcome(pc, coreSize),
    died: true
  };
}

function executeMov({ core, pc, instruction, warrior, coreSize }) {
  const outcome = makeStepOutcome(pc, coreSize);
  const dst = resolveAddress(pc, instruction.b, coreSize);

  if (instruction.a.mode === '#') {
    const target = cloneInstruction(core[dst].instruction);
    target.b.value = instruction.a.value;
    core[dst] = { instruction: target, owner: warrior.id };
  } else {
    const src = resolveAddress(pc, instruction.a, coreSize);
    core[dst] = { instruction: cloneInstruction(core[src].instruction), owner: warrior.id };
  }

  outcome.writes.push(dst);
  return outcome;
}

function executeAdd({ core, pc, instruction, warrior, coreSize }) {
  const outcome = makeStepOutcome(pc, coreSize);
  const srcVal = readValue(core, pc, instruction.a, coreSize);
  const dst = resolveAddress(pc, instruction.b, coreSize);
  const target = cloneInstruction(core[dst].instruction);

  target.b.value += srcVal;
  core[dst] = { instruction: target, owner: warrior.id };
  outcome.writes.push(dst);

  return outcome;
}

function executeJmp({ pc, instruction, coreSize }) {
  return {
    ...makeStepOutcome(pc, coreSize),
    nextPc: resolveAddress(pc, instruction.a, coreSize)
  };
}

function executeJmz({ core, pc, instruction, coreSize }) {
  const outcome = makeStepOutcome(pc, coreSize);
  const testVal = readValue(core, pc, instruction.b, coreSize);

  if (testVal === 0) {
    outcome.nextPc = resolveAddress(pc, instruction.a, coreSize);
  }

  return outcome;
}

function executeDjn({ core, pc, instruction, warrior, coreSize }) {
  const outcome = makeStepOutcome(pc, coreSize);
  const targetAddr = resolveAddress(pc, instruction.b, coreSize);
  const target = cloneInstruction(core[targetAddr].instruction);

  target.b.value -= 1;
  core[targetAddr] = { instruction: target, owner: warrior.id };
  outcome.writes.push(targetAddr);

  if (target.b.value !== 0) {
    outcome.nextPc = resolveAddress(pc, instruction.a, coreSize);
  }

  return outcome;
}

function executeSpl({ pc, instruction, warrior, coreSize, processLimit }) {
  const outcome = makeStepOutcome(pc, coreSize);
  const splitPc = resolveAddress(pc, instruction.a, coreSize);

  if (warrior.queue.length < processLimit) {
    warrior.queue.push(splitPc);
    outcome.spawned = splitPc;
  }

  return outcome;
}

function executeNop({ pc, coreSize }) {
  return makeStepOutcome(pc, coreSize);
}

const OPCODE_HANDLERS = Object.freeze({
  ADD: executeAdd,
  DAT: executeDat,
  DJN: executeDjn,
  JMP: executeJmp,
  JMZ: executeJmz,
  MOV: executeMov,
  NOP: executeNop,
  SPL: executeSpl
});

function executeInstruction(context) {
  const handler = OPCODE_HANDLERS[context.instruction.opcode] || executeNop;
  return handler(context);
}

function makeEvent(cycle, warriorId, pc, instruction, outcome) {
  return {
    cycle,
    warriorId,
    pc,
    opcode: instruction.opcode,
    writes: outcome.writes,
    nextPc: outcome.died ? null : outcome.nextPc,
    spawned: outcome.spawned,
    died: outcome.died
  };
}

export function executeMatch(programA, programB, settings = {}) {
  const mergedSettings = {
    ...DEFAULT_SETTINGS,
    ...settings
  };
  const { coreSize, maxCycles, processLimit } = mergedSettings;
  const { core, warriors } = initializeBattlefield(programA, programB, coreSize);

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

    const pc = warrior.queue.shift();
    const instruction = cloneInstruction(core[pc].instruction);
    const outcome = executeInstruction({ core, pc, instruction, warrior, coreSize, processLimit });

    if (!outcome.died) {
      warrior.queue.push(outcome.nextPc);
    }

    events.push(makeEvent(cycle, warrior.id, pc, instruction, outcome));

    cycle += 1;
    turn = (turn + 1) % warriors.length;
    frames.push(makeFrame(cycle, core, warriors, warrior.id, pc, outcome.writes));
  }

  if (cycle >= maxCycles) {
    result = makeCycleLimitResult(aliveWarriors(warriors), cycle);
  }

  return {
    settings: mergedSettings,
    frames,
    events,
    result
  };
}
