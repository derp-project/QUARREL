import { makeDat, mod } from '../simulator/types.js';
import { normalizeInstructionSet } from '../simulator/instructionSets.js';
import { resolveInstructionModifier } from '../simulator/modifiers.js';
import { applyDeferredAddressSideEffects, resolveOperandRead, resolveOperandWriteAddress } from './addressing.js';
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

function valueMatchesModifier(modifier, ira, irb, comparison) {
  switch (modifier) {
    case 'A':
      return comparison(ira.a.value, irb.a.value);
    case 'B':
      return comparison(ira.b.value, irb.b.value);
    case 'AB':
      return comparison(ira.a.value, irb.b.value);
    case 'BA':
      return comparison(ira.b.value, irb.a.value);
    case 'F':
      return comparison(ira.a.value, irb.a.value) && comparison(ira.b.value, irb.b.value);
    case 'X':
      return comparison(ira.a.value, irb.b.value) && comparison(ira.b.value, irb.a.value);
    case 'I':
      return (
        ira.opcode === irb.opcode &&
        (ira.appliedModifier ?? ira.modifier ?? null) === (irb.appliedModifier ?? irb.modifier ?? null) &&
        ira.a.mode === irb.a.mode &&
        ira.a.value === irb.a.value &&
        ira.b.mode === irb.b.mode &&
        ira.b.value === irb.b.value
      );
    default:
      return false;
  }
}

function resolveRuntimeModifier(instruction, instructionSet) {
  const resolved = resolveInstructionModifier(instruction, instructionSet);
  if (!resolved.ok) {
    throw new Error(`Invalid instruction modifier at runtime: ${resolved.error}`);
  }
  return resolved.modifier;
}

function arithCases(modifier) {
  switch (modifier) {
    case 'A':
      return [{ targetField: 'a', leftField: 'a', rightField: 'a' }];
    case 'B':
      return [{ targetField: 'b', leftField: 'b', rightField: 'b' }];
    case 'AB':
      return [{ targetField: 'b', leftField: 'b', rightField: 'a' }];
    case 'BA':
      return [{ targetField: 'a', leftField: 'a', rightField: 'b' }];
    case 'X':
      return [
        { targetField: 'b', leftField: 'b', rightField: 'a' },
        { targetField: 'a', leftField: 'a', rightField: 'b' }
      ];
    case 'I':
    case 'F':
    default:
      return [
        { targetField: 'a', leftField: 'a', rightField: 'a' },
        { targetField: 'b', leftField: 'b', rightField: 'b' }
      ];
  }
}

function executeDat(context) {
  const { pc, coreSize } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const addressing = makeAddressingContext(context, outcome);
  resolveReadOperand(addressing, context.instruction.a);
  resolveReadOperand(addressing, context.instruction.b);
  outcome.died = true;
  return outcome;
}

function executeMov(context) {
  const { core, instruction, warrior, pc, coreSize, instructionSet } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const addressing = makeAddressingContext(context, outcome);
  const aResolved = resolveReadOperand(addressing, instruction.a);
  const bResolved = resolveWriteOperand(addressing, instruction.b);
  const dst = bResolved.address;
  const setId = normalizeInstructionSet(instructionSet);

  if (setId === 'cwg-84') {
    // A CWG '84 cell is one integer: MOV copies all of it, and a bare immediate decodes as DAT.
    const target = aResolved.immediate ? makeDat() : cloneInstruction(aResolved.instruction);
    if (aResolved.immediate) {
      target.b.value = aResolved.value;
    }
    core[dst] = { instruction: target, owner: warrior.id };
    outcome.writes.push(dst);
    return outcome;
  }

  const modifier = resolveRuntimeModifier(instruction, setId);
  const ira = aResolved.instruction;
  const target = cloneInstruction(core[dst].instruction);

  switch (modifier) {
    case 'A':
      target.a.value = ira.a.value;
      break;
    case 'B':
      target.b.value = ira.b.value;
      break;
    case 'AB':
      target.b.value = ira.a.value;
      break;
    case 'BA':
      target.a.value = ira.b.value;
      break;
    case 'F':
      target.a.value = ira.a.value;
      target.b.value = ira.b.value;
      break;
    case 'X':
      target.b.value = ira.a.value;
      target.a.value = ira.b.value;
      break;
    case 'I':
      core[dst] = { instruction: cloneInstruction(ira), owner: warrior.id };
      outcome.writes.push(dst);
      return outcome;
    default:
      throw new Error(`Unsupported MOV modifier "${modifier}".`);
  }

  core[dst] = { instruction: target, owner: warrior.id };
  outcome.writes.push(dst);
  return outcome;
}

function executeMath(context, operation, { divisionLike = false } = {}) {
  const { core, instruction, warrior, pc, coreSize, instructionSet } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const addressing = makeAddressingContext(context, outcome);
  const aResolved = resolveReadOperand(addressing, instruction.a);
  const bResolved = resolveReadOperand(addressing, instruction.b);
  const dst = bResolved.address;
  const setId = normalizeInstructionSet(instructionSet);

  if (setId === 'cwg-84') {
    const src = aResolved.value;
    const target = cloneInstruction(core[dst].instruction);
    target.b.value = mod(operation(target.b.value, src), coreSize);
    core[dst] = { instruction: target, owner: warrior.id };
    outcome.writes.push(dst);
    return outcome;
  }

  const modifier = resolveRuntimeModifier(instruction, setId);
  const ira = aResolved.instruction;
  const irb = bResolved.instruction;
  const target = cloneInstruction(core[dst].instruction);
  const cases = arithCases(modifier);
  let wrote = false;
  let divByZero = false;

  cases.forEach((entry) => {
    const left = irb[entry.leftField].value;
    const right = ira[entry.rightField].value;
    if (divisionLike && right === 0) {
      divByZero = true;
      return;
    }
    target[entry.targetField].value = mod(operation(left, right), coreSize);
    wrote = true;
  });

  if (wrote) {
    core[dst] = { instruction: target, owner: warrior.id };
    outcome.writes.push(dst);
  }
  if (divisionLike && divByZero) {
    outcome.died = true;
  }

  return outcome;
}

function executeAdd(context) {
  return executeMath(context, (left, right) => left + right);
}

function executeSub(context) {
  return executeMath(context, (left, right) => left - right);
}

function executeMul(context) {
  return executeMath(context, (left, right) => left * right);
}

function executeDiv(context) {
  return executeMath(context, (left, right) => Math.trunc(left / right), { divisionLike: true });
}

function executeMod(context) {
  return executeMath(context, (left, right) => left % right, { divisionLike: true });
}

function executeJmp(context) {
  const { instruction, pc, coreSize, instructionSet } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const addressing = makeAddressingContext(context, outcome);
  const setId = normalizeInstructionSet(instructionSet);

  if (setId === 'cwg-84') {
    const jumpResolved = resolveWriteOperand(addressing, instruction.b);
    outcome.nextPc = jumpResolved.address;
    return outcome;
  }

  const jumpResolved = resolveWriteOperand(addressing, instruction.a);
  resolveReadOperand(addressing, instruction.b);
  outcome.nextPc = jumpResolved.address;
  return outcome;
}

function executeJmz(context) {
  const { instruction, pc, coreSize, instructionSet } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const addressing = makeAddressingContext(context, outcome);
  const setId = normalizeInstructionSet(instructionSet);
  const aResolved = resolveReadOperand(addressing, instruction.a);
  const bResolved = resolveReadOperand(addressing, instruction.b);

  if (setId === 'cwg-84') {
    if (aResolved.value === 0) {
      outcome.nextPc = bResolved.address;
    }
    return outcome;
  }

  const modifier = resolveRuntimeModifier(instruction, setId);
  const irb = bResolved.instruction;
  let shouldJump = false;
  switch (modifier) {
    case 'A':
    case 'BA':
      shouldJump = irb.a.value === 0;
      break;
    case 'B':
    case 'AB':
      shouldJump = irb.b.value === 0;
      break;
    case 'F':
    case 'X':
    case 'I':
      shouldJump = irb.a.value === 0 && irb.b.value === 0;
      break;
    default:
      throw new Error(`Unsupported JMZ modifier "${modifier}".`);
  }

  if (shouldJump) {
    outcome.nextPc = aResolved.address;
  }
  return outcome;
}

function executeJmn(context) {
  const { instruction, pc, coreSize, instructionSet } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const addressing = makeAddressingContext(context, outcome);
  const setId = normalizeInstructionSet(instructionSet);
  const aResolved = resolveReadOperand(addressing, instruction.a);
  const bResolved = resolveReadOperand(addressing, instruction.b);

  if (setId === 'cwg-84') {
    if (bResolved.value !== 0) {
      outcome.nextPc = aResolved.address;
    }
    return outcome;
  }

  const modifier = resolveRuntimeModifier(instruction, setId);
  const irb = bResolved.instruction;
  let shouldJump = false;
  switch (modifier) {
    case 'A':
    case 'BA':
      shouldJump = irb.a.value !== 0;
      break;
    case 'B':
    case 'AB':
      shouldJump = irb.b.value !== 0;
      break;
    case 'F':
    case 'X':
    case 'I':
      shouldJump = irb.a.value !== 0 || irb.b.value !== 0;
      break;
    default:
      throw new Error(`Unsupported JMN modifier "${modifier}".`);
  }

  if (shouldJump) {
    outcome.nextPc = aResolved.address;
  }
  return outcome;
}

const DECREMENT_FIELDS = Object.freeze({
  A: ['a'],
  BA: ['a'],
  B: ['b'],
  AB: ['b'],
  F: ['a', 'b'],
  X: ['a', 'b'],
  I: ['a', 'b']
});

function executeDjn(context) {
  const { core, instruction, warrior, pc, coreSize, instructionSet } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const addressing = makeAddressingContext(context, outcome);
  const setId = normalizeInstructionSet(instructionSet);
  const aResolved = resolveReadOperand(addressing, instruction.a);
  const bResolved = resolveReadOperand(addressing, instruction.b);

  if (setId === 'cwg-84') {
    const targetAddr = aResolved.address;
    const target = cloneInstruction(core[targetAddr].instruction);
    target.b.value = mod(target.b.value - 1, coreSize);
    core[targetAddr] = { instruction: target, owner: warrior.id };
    outcome.writes.push(targetAddr);
    if (target.b.value === 0) {
      outcome.nextPc = bResolved.address;
    }
    return outcome;
  }

  const modifier = resolveRuntimeModifier(instruction, setId);
  const targetAddr = bResolved.address;
  const target = cloneInstruction(core[targetAddr].instruction);
  const fields = DECREMENT_FIELDS[modifier];
  if (!fields) {
    throw new Error(`Unsupported DJN modifier "${modifier}".`);
  }

  // Memory is decremented in place, but the jump tests the value read during operand evaluation.
  // The two differ when an operand's side effect changed the target cell.
  fields.forEach((field) => {
    target[field].value = mod(target[field].value - 1, coreSize);
  });
  core[targetAddr] = { instruction: target, owner: warrior.id };
  outcome.writes.push(targetAddr);

  if (fields.some((field) => mod(bResolved.instruction[field].value - 1, coreSize) !== 0)) {
    outcome.nextPc = aResolved.address;
  }
  return outcome;
}

function executeCmp(context, invert = false) {
  const { instruction, pc, coreSize, instructionSet } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const addressing = makeAddressingContext(context, outcome);
  const setId = normalizeInstructionSet(instructionSet);
  const aResolved = resolveReadOperand(addressing, instruction.a);
  const bResolved = resolveReadOperand(addressing, instruction.b);

  if (setId === 'cwg-84') {
    const equal = aResolved.value === bResolved.value;
    const shouldSkip = invert ? !equal : !equal;
    if (shouldSkip) {
      outcome.nextPc = mod(pc + 2, coreSize);
    }
    return outcome;
  }

  const modifier = resolveRuntimeModifier(instruction, setId);
  const equal = valueMatchesModifier(modifier, aResolved.instruction, bResolved.instruction, (left, right) => left === right);
  const shouldSkip = invert ? !equal : equal;
  if (shouldSkip) {
    outcome.nextPc = mod(pc + 2, coreSize);
  }
  return outcome;
}

function executeSlt(context) {
  const { instruction, pc, coreSize, instructionSet } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const addressing = makeAddressingContext(context, outcome);
  const setId = normalizeInstructionSet(instructionSet);
  const aResolved = resolveReadOperand(addressing, instruction.a);
  const bResolved = resolveReadOperand(addressing, instruction.b);

  if (setId === 'cwg-84') {
    if (aResolved.value < bResolved.value) {
      outcome.nextPc = mod(pc + 2, coreSize);
    }
    return outcome;
  }

  const modifier = resolveRuntimeModifier(instruction, setId);
  // SLT.I has no whole-instruction ordering; it compares both fields like SLT.F.
  const less = valueMatchesModifier(modifier === 'I' ? 'F' : modifier, aResolved.instruction, bResolved.instruction, (left, right) => left < right);
  if (less) {
    outcome.nextPc = mod(pc + 2, coreSize);
  }
  return outcome;
}

function executeSpl(context) {
  const { instruction, pc, coreSize, instructionSet } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const addressing = makeAddressingContext(context, outcome);
  const setId = normalizeInstructionSet(instructionSet);

  if (setId === 'cwg-84') {
    const spawnResolved = resolveWriteOperand(addressing, instruction.b);
    outcome.spawnTarget = spawnResolved.address;
    return outcome;
  }

  const spawnResolved = resolveWriteOperand(addressing, instruction.a);
  resolveReadOperand(addressing, instruction.b);
  outcome.spawnTarget = spawnResolved.address;
  return outcome;
}

function executeNop(context) {
  const { instruction, pc, coreSize, instructionSet } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const addressing = makeAddressingContext(context, outcome);
  const setId = normalizeInstructionSet(instructionSet);
  if (setId === 'icws-94') {
    resolveReadOperand(addressing, instruction.a);
    resolveReadOperand(addressing, instruction.b);
  }
  return outcome;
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
  SNE: (context) => executeCmp(context, true),
  SUB: executeSub
});

export function executeInstruction(context) {
  const handler = OPCODE_HANDLERS[context.instruction.opcode] || executeNop;
  return handler(context);
}
