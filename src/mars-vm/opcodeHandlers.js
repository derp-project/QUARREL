import { mod } from '../simulator/types.js';
import { readValue, resolveAddress } from './addressing.js';
import { cloneInstruction } from './instructions.js';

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

export function executeInstruction(context) {
  const handler = OPCODE_HANDLERS[context.instruction.opcode] || executeNop;
  return handler(context);
}
