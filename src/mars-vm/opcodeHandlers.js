import { mod } from '../simulator/types.js';
import { normalizeInstructionSet } from '../simulator/instructionSets.js';
import { applyDeferredAddressSideEffects, resolveAddress, resolveOperandRead, resolveOperandWriteAddress } from './addressing.js';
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

function makeAddressingContext({ core, pc, warrior, coreSize }, outcome) {
  return {
    core,
    pc,
    coreSize,
    warriorId: warrior?.id ?? null,
    writes: outcome.writes
  };
}

function resolveReadOperand(addressing, operand) {
  const deferredPost = [];
  const resolved = resolveOperandRead(addressing, operand, deferredPost);
  applyDeferredAddressSideEffects(addressing, deferredPost);
  return resolved;
}

function resolveWriteOperand(addressing, operand) {
  const deferredPost = [];
  const resolved = resolveOperandWriteAddress(addressing, operand, deferredPost);
  applyDeferredAddressSideEffects(addressing, deferredPost);
  return resolved;
}

function toTargetAddress(pc, coreSize, operand, resolved) {
  if (resolved.address == null) {
    return resolveAddress(pc, operand, coreSize);
  }
  return resolved.address;
}

function executeDat({ pc, coreSize }) {
  return {
    ...makeStepOutcome(pc, coreSize),
    died: true
  };
}

function executeMov(context) {
  const { core, pc, instruction, warrior, coreSize } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const addressing = makeAddressingContext(context, outcome);
  const source = resolveReadOperand(addressing, instruction.a);
  const destination = resolveWriteOperand(addressing, instruction.b);
  const dst = toTargetAddress(pc, coreSize, instruction.b, destination);

  if (source.immediate) {
    const target = cloneInstruction(core[dst].instruction);
    target.b.value = source.value;
    core[dst] = { instruction: target, owner: warrior.id };
  } else {
    core[dst] = { instruction: cloneInstruction(core[source.address].instruction), owner: warrior.id };
  }

  outcome.writes.push(dst);
  return outcome;
}

function executeMath(context, op, dieOnZeroDivisor = false) {
  const { core, pc, instruction, warrior, coreSize } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const addressing = makeAddressingContext(context, outcome);
  const source = resolveReadOperand(addressing, instruction.a);
  const destination = resolveWriteOperand(addressing, instruction.b);
  const dst = toTargetAddress(pc, coreSize, instruction.b, destination);

  if (dieOnZeroDivisor && source.value === 0) {
    outcome.died = true;
    return outcome;
  }

  const target = cloneInstruction(core[dst].instruction);
  target.b.value = op(target.b.value, source.value);
  core[dst] = { instruction: target, owner: warrior.id };
  outcome.writes.push(dst);

  return outcome;
}

function executeAdd(context) {
  return executeMath(context, (dst, src) => dst + src);
}

function executeSub(context) {
  return executeMath(context, (dst, src) => dst - src);
}

function executeMul(context) {
  return executeMath(context, (dst, src) => dst * src);
}

function executeDiv(context) {
  return executeMath(context, (dst, src) => Math.trunc(dst / src), true);
}

function executeMod(context) {
  return executeMath(context, (dst, src) => dst % src, true);
}

function executeJmp(context) {
  const { pc, instruction, coreSize, instructionSet } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const addressing = makeAddressingContext(context, outcome);
  const setId = normalizeInstructionSet(instructionSet);
  const targetOperand = setId === 'cwg-84' ? instruction.b : instruction.a;
  const resolvedTarget = resolveWriteOperand(addressing, targetOperand);
  outcome.nextPc = toTargetAddress(pc, coreSize, targetOperand, resolvedTarget);
  return outcome;
}

function executeJmz(context) {
  const { pc, instruction, coreSize, instructionSet } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const addressing = makeAddressingContext(context, outcome);
  const setId = normalizeInstructionSet(instructionSet);
  const testOperand = setId === 'cwg-84' ? instruction.a : instruction.b;
  const jumpOperand = setId === 'cwg-84' ? instruction.b : instruction.a;
  const aValue = resolveReadOperand(addressing, instruction.a);
  const bValue = resolveReadOperand(addressing, instruction.b);
  const testValue = testOperand === instruction.a ? aValue.value : bValue.value;

  if (testValue === 0) {
    const jumpResolution = jumpOperand === instruction.a ? aValue : bValue;
    outcome.nextPc = toTargetAddress(pc, coreSize, jumpOperand, jumpResolution);
  }

  return outcome;
}

function executeJmn(context) {
  const { pc, instruction, coreSize } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const addressing = makeAddressingContext(context, outcome);
  const aValue = resolveReadOperand(addressing, instruction.a);
  const bValue = resolveReadOperand(addressing, instruction.b);

  if (bValue.value !== 0) {
    outcome.nextPc = toTargetAddress(pc, coreSize, instruction.a, aValue);
  }

  return outcome;
}

function executeDjn(context) {
  const { core, pc, instruction, warrior, coreSize, instructionSet } = context;
  const setId = normalizeInstructionSet(instructionSet);
  const outcome = makeStepOutcome(pc, coreSize);
  const addressing = makeAddressingContext(context, outcome);
  const aValue = resolveReadOperand(addressing, instruction.a);
  const bValue = resolveReadOperand(addressing, instruction.b);
  const decrementOperand = setId === 'cwg-84' ? instruction.a : instruction.b;
  const jumpOperand = setId === 'cwg-84' ? instruction.b : instruction.a;
  const jumpWhenZero = setId === 'cwg-84';
  const decrementResolution = decrementOperand === instruction.a ? aValue : bValue;
  const jumpResolution = jumpOperand === instruction.a ? aValue : bValue;
  const targetAddr = toTargetAddress(pc, coreSize, decrementOperand, decrementResolution);
  const target = cloneInstruction(core[targetAddr].instruction);

  target.b.value -= 1;
  core[targetAddr] = { instruction: target, owner: warrior.id };
  outcome.writes.push(targetAddr);

  if ((jumpWhenZero && target.b.value === 0) || (!jumpWhenZero && target.b.value !== 0)) {
    outcome.nextPc = toTargetAddress(pc, coreSize, jumpOperand, jumpResolution);
  }

  return outcome;
}

function executeCmp(context) {
  const { instruction, pc, coreSize, instructionSet } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const addressing = makeAddressingContext(context, outcome);
  const aValue = resolveReadOperand(addressing, instruction.a);
  const bValue = resolveReadOperand(addressing, instruction.b);
  const setId = normalizeInstructionSet(instructionSet);
  const shouldSkip = setId === 'cwg-84' ? aValue.value !== bValue.value : aValue.value === bValue.value;
  if (shouldSkip) {
    outcome.nextPc = mod(pc + 2, coreSize);
  }
  return outcome;
}

function executeSne(context) {
  const { instruction, pc, coreSize } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const addressing = makeAddressingContext(context, outcome);
  const aValue = resolveReadOperand(addressing, instruction.a);
  const bValue = resolveReadOperand(addressing, instruction.b);
  if (aValue.value !== bValue.value) {
    outcome.nextPc = mod(pc + 2, coreSize);
  }
  return outcome;
}

function executeSlt(context) {
  const { instruction, pc, coreSize } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const addressing = makeAddressingContext(context, outcome);
  const aValue = resolveReadOperand(addressing, instruction.a);
  const bValue = resolveReadOperand(addressing, instruction.b);
  if (aValue.value < bValue.value) {
    outcome.nextPc = mod(pc + 2, coreSize);
  }
  return outcome;
}

function executeSpl(context) {
  const { pc, instruction, coreSize } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const addressing = makeAddressingContext(context, outcome);
  const spawnOperand = resolveWriteOperand(addressing, instruction.a);
  outcome.spawnTarget = toTargetAddress(pc, coreSize, instruction.a, spawnOperand);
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
