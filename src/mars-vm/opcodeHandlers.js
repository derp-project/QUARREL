import { mod } from '../simulator/types.js';
import { normalizeInstructionSet } from '../simulator/instructionSets.js';
import { readValue, resolveAddress } from './addressing.js';
import { cloneInstruction } from './instructions.js';

function makeStepOutcome(pc, coreSize) {
  return {
    nextPc: mod(pc + 1, coreSize),
    writes: [],
    died: false,
    spawned: null,
    spawnTarget: null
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

function executeMath({ core, pc, instruction, warrior, coreSize, op, dieOnZeroDivisor = false }) {
  const outcome = makeStepOutcome(pc, coreSize);
  const srcVal = readValue(core, pc, instruction.a, coreSize);
  if (dieOnZeroDivisor && srcVal === 0) {
    outcome.died = true;
    return outcome;
  }

  const dst = resolveAddress(pc, instruction.b, coreSize);
  const target = cloneInstruction(core[dst].instruction);

  target.b.value = op(target.b.value, srcVal);
  core[dst] = { instruction: target, owner: warrior.id };
  outcome.writes.push(dst);

  return outcome;
}

function executeAdd(context) {
  return executeMath({ ...context, op: (dst, src) => dst + src });
}

function executeSub(context) {
  return executeMath({ ...context, op: (dst, src) => dst - src });
}

function executeMul(context) {
  return executeMath({ ...context, op: (dst, src) => dst * src });
}

function executeDiv(context) {
  return executeMath({
    ...context,
    op: (dst, src) => Math.trunc(dst / src),
    dieOnZeroDivisor: true
  });
}

function executeMod(context) {
  return executeMath({
    ...context,
    op: (dst, src) => dst % src,
    dieOnZeroDivisor: true
  });
}

function executeJmp({ pc, instruction, coreSize, instructionSet }) {
  const setId = normalizeInstructionSet(instructionSet);
  const targetOperand = setId === 'cwg-84' ? instruction.b : instruction.a;
  return {
    ...makeStepOutcome(pc, coreSize),
    nextPc: resolveAddress(pc, targetOperand, coreSize)
  };
}

function executeJmz({ core, pc, instruction, coreSize, instructionSet }) {
  const outcome = makeStepOutcome(pc, coreSize);
  const setId = normalizeInstructionSet(instructionSet);
  const testOperand = setId === 'cwg-84' ? instruction.a : instruction.b;
  const jumpOperand = setId === 'cwg-84' ? instruction.b : instruction.a;
  const testVal = readValue(core, pc, testOperand, coreSize);

  if (testVal === 0) {
    outcome.nextPc = resolveAddress(pc, jumpOperand, coreSize);
  }

  return outcome;
}

function executeJmn({ core, pc, instruction, coreSize }) {
  const outcome = makeStepOutcome(pc, coreSize);
  const testVal = readValue(core, pc, instruction.b, coreSize);

  if (testVal !== 0) {
    outcome.nextPc = resolveAddress(pc, instruction.a, coreSize);
  }

  return outcome;
}

function executeDjn({ core, pc, instruction, warrior, coreSize, instructionSet }) {
  const setId = normalizeInstructionSet(instructionSet);
  const outcome = makeStepOutcome(pc, coreSize);
  const decrementOperand = setId === 'cwg-84' ? instruction.a : instruction.b;
  const jumpOperand = setId === 'cwg-84' ? instruction.b : instruction.a;
  const jumpWhenZero = setId === 'cwg-84';
  const targetAddr = resolveAddress(pc, decrementOperand, coreSize);
  const target = cloneInstruction(core[targetAddr].instruction);

  target.b.value -= 1;
  core[targetAddr] = { instruction: target, owner: warrior.id };
  outcome.writes.push(targetAddr);

  if ((jumpWhenZero && target.b.value === 0) || (!jumpWhenZero && target.b.value !== 0)) {
    outcome.nextPc = resolveAddress(pc, jumpOperand, coreSize);
  }

  return outcome;
}

function executeCmp({ core, pc, instruction, coreSize, instructionSet }) {
  const outcome = makeStepOutcome(pc, coreSize);
  const left = readValue(core, pc, instruction.a, coreSize);
  const right = readValue(core, pc, instruction.b, coreSize);
  const setId = normalizeInstructionSet(instructionSet);
  const shouldSkip = setId === 'cwg-84' ? left !== right : left === right;
  if (shouldSkip) {
    outcome.nextPc = mod(pc + 2, coreSize);
  }
  return outcome;
}

function executeSne({ core, pc, instruction, coreSize }) {
  const outcome = makeStepOutcome(pc, coreSize);
  const left = readValue(core, pc, instruction.a, coreSize);
  const right = readValue(core, pc, instruction.b, coreSize);
  if (left !== right) {
    outcome.nextPc = mod(pc + 2, coreSize);
  }
  return outcome;
}

function executeSlt({ core, pc, instruction, coreSize }) {
  const outcome = makeStepOutcome(pc, coreSize);
  const left = readValue(core, pc, instruction.a, coreSize);
  const right = readValue(core, pc, instruction.b, coreSize);
  if (left < right) {
    outcome.nextPc = mod(pc + 2, coreSize);
  }
  return outcome;
}

function executeSpl({ pc, instruction, coreSize }) {
  const outcome = makeStepOutcome(pc, coreSize);
  outcome.spawnTarget = resolveAddress(pc, instruction.a, coreSize);
  return outcome;
}

function executeNop({ pc, coreSize }) {
  return makeStepOutcome(pc, coreSize);
}

const OPCODE_HANDLERS = Object.freeze({
  ADD: executeAdd,
  CMP: executeCmp,
  DAT: executeDat,
  DIV: executeDiv,
  DJZ: executeDjn,
  DJN: executeDjn,
  JMP: executeJmp,
  JMN: executeJmn,
  JMZ: executeJmz,
  MOD: executeMod,
  MOV: executeMov,
  MUL: executeMul,
  NOP: executeNop,
  SEQ: executeCmp,
  SLT: executeSlt,
  SPL: executeSpl,
  SNE: executeSne,
  SUB: executeSub
});

export function executeInstruction(context) {
  const handler = OPCODE_HANDLERS[context.instruction.opcode] || executeNop;
  return handler(context);
}
