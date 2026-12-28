import { makeDat, mod } from '../simulator/types.js';
import { normalizeInstructionSet } from '../simulator/instructionSets.js';
import { resolveInstructionModifier } from '../simulator/modifiers.js';
import { resolveOperandAddress, resolveOperandRead } from './addressing.js';
import { withValues } from './instructions.js';

function makeStepOutcome(pc, coreSize) {
  return {
    nextPc: mod(pc + 1, coreSize),
    writes: [],
    died: false,
    spawned: null,
    spawnTarget: null
  };
}

function writeCell({ core, warrior }, outcome, address, instruction) {
  core[address] = { instruction, owner: warrior.id };
  outcome.writes.push(address);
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
  // The assembler has already resolved it for every instruction in a match.
  if (instruction.appliedModifier) return instruction.appliedModifier;
  const resolved = resolveInstructionModifier(instruction, instructionSet);
  if (!resolved.ok) {
    throw new Error(`Invalid instruction modifier at runtime: ${resolved.error}`);
  }
  return resolved.modifier;
}

// The A-operand field that MOV and arithmetic put in each field of the target, or null to leave it.
const SOURCE_FIELDS = Object.freeze({
  A: { a: 'a', b: null },
  B: { a: null, b: 'b' },
  AB: { a: null, b: 'a' },
  BA: { a: 'b', b: null },
  F: { a: 'a', b: 'b' },
  X: { a: 'b', b: 'a' },
  I: { a: 'a', b: 'b' }
});

function resolveSourceFields(instruction, instructionSet) {
  const modifier = resolveRuntimeModifier(instruction, instructionSet);
  const fields = SOURCE_FIELDS[modifier];
  if (!fields) throw new Error(`Unsupported ${instruction.opcode} modifier "${modifier}".`);
  return fields;
}

function executeDat(context) {
  const { pc, coreSize } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  resolveOperandRead(context, context.instruction.a, outcome.writes);
  resolveOperandRead(context, context.instruction.b, outcome.writes);
  outcome.died = true;
  return outcome;
}

function executeMov(context) {
  const { core, instruction, pc, coreSize, instructionSet } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const aResolved = resolveOperandRead(context, instruction.a, outcome.writes);
  const dst = resolveOperandAddress(context, instruction.b, outcome.writes);
  const setId = normalizeInstructionSet(instructionSet);

  if (setId === 'cwg-84') {
    // A CWG '84 cell is one integer: MOV copies all of it, and a bare immediate decodes as DAT.
    writeCell(context, outcome, dst, aResolved.immediate ? withValues(makeDat(), 0, aResolved.value) : aResolved.instruction);
    return outcome;
  }

  const ira = aResolved.instruction;
  if (resolveRuntimeModifier(instruction, setId) === 'I') {
    writeCell(context, outcome, dst, ira);
    return outcome;
  }

  const source = resolveSourceFields(instruction, setId);
  const target = core[dst].instruction;
  const aValue = source.a ? ira[source.a].value : target.a.value;
  const bValue = source.b ? ira[source.b].value : target.b.value;
  writeCell(context, outcome, dst, withValues(target, aValue, bValue));
  return outcome;
}

function executeMath(context, operation, { divisionLike = false } = {}) {
  const { core, instruction, pc, coreSize, instructionSet } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const aResolved = resolveOperandRead(context, instruction.a, outcome.writes);
  const bResolved = resolveOperandRead(context, instruction.b, outcome.writes);
  const dst = bResolved.address;
  const target = core[dst].instruction;
  const setId = normalizeInstructionSet(instructionSet);

  if (setId === 'cwg-84') {
    const bValue = mod(operation(target.b.value, aResolved.value), coreSize);
    writeCell(context, outcome, dst, withValues(target, target.a.value, bValue));
    return outcome;
  }

  const source = resolveSourceFields(instruction, setId);
  const values = { a: target.a.value, b: target.b.value };
  let wrote = false;

  for (const field of ['a', 'b']) {
    if (!source[field]) continue;
    const left = bResolved.instruction[field].value;
    const right = aResolved.instruction[source[field]].value;
    if (divisionLike && right === 0) {
      outcome.died = true;
    } else {
      values[field] = mod(operation(left, right), coreSize);
      wrote = true;
    }
  }

  if (wrote) writeCell(context, outcome, dst, withValues(target, values.a, values.b));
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
  const setId = normalizeInstructionSet(instructionSet);

  if (setId === 'cwg-84') {
    outcome.nextPc = resolveOperandAddress(context, instruction.b, outcome.writes);
    return outcome;
  }

  outcome.nextPc = resolveOperandAddress(context, instruction.a, outcome.writes);
  resolveOperandAddress(context, instruction.b, outcome.writes);
  return outcome;
}

function executeJmz(context) {
  const { instruction, pc, coreSize, instructionSet } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const setId = normalizeInstructionSet(instructionSet);
  const aResolved = resolveOperandRead(context, instruction.a, outcome.writes);
  const bResolved = resolveOperandRead(context, instruction.b, outcome.writes);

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
  const setId = normalizeInstructionSet(instructionSet);
  const aResolved = resolveOperandRead(context, instruction.a, outcome.writes);
  const bResolved = resolveOperandRead(context, instruction.b, outcome.writes);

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
  const { core, instruction, pc, coreSize, instructionSet } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const setId = normalizeInstructionSet(instructionSet);
  const aResolved = resolveOperandRead(context, instruction.a, outcome.writes);
  const bResolved = resolveOperandRead(context, instruction.b, outcome.writes);

  if (setId === 'cwg-84') {
    const target = core[aResolved.address].instruction;
    const bValue = mod(target.b.value - 1, coreSize);
    writeCell(context, outcome, aResolved.address, withValues(target, target.a.value, bValue));
    if (bValue === 0) {
      outcome.nextPc = bResolved.address;
    }
    return outcome;
  }

  const modifier = resolveRuntimeModifier(instruction, setId);
  const fields = DECREMENT_FIELDS[modifier];
  if (!fields) {
    throw new Error(`Unsupported DJN modifier "${modifier}".`);
  }

  // Memory is decremented in place, but the jump tests the value read during operand evaluation.
  // The two differ when an operand's side effect changed the target cell.
  const target = core[bResolved.address].instruction;
  const values = { a: target.a.value, b: target.b.value };
  let shouldJump = false;
  for (const field of fields) {
    values[field] = mod(values[field] - 1, coreSize);
    if (mod(bResolved.instruction[field].value - 1, coreSize) !== 0) shouldJump = true;
  }
  writeCell(context, outcome, bResolved.address, withValues(target, values.a, values.b));
  if (shouldJump) {
    outcome.nextPc = aResolved.address;
  }
  return outcome;
}

function executeCmp(context, invert = false) {
  const { instruction, pc, coreSize, instructionSet } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const setId = normalizeInstructionSet(instructionSet);
  const aResolved = resolveOperandRead(context, instruction.a, outcome.writes);
  const bResolved = resolveOperandRead(context, instruction.b, outcome.writes);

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
  const setId = normalizeInstructionSet(instructionSet);
  const aResolved = resolveOperandRead(context, instruction.a, outcome.writes);
  const bResolved = resolveOperandRead(context, instruction.b, outcome.writes);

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
  const setId = normalizeInstructionSet(instructionSet);

  if (setId === 'cwg-84') {
    outcome.spawnTarget = resolveOperandAddress(context, instruction.b, outcome.writes);
    return outcome;
  }

  outcome.spawnTarget = resolveOperandAddress(context, instruction.a, outcome.writes);
  resolveOperandAddress(context, instruction.b, outcome.writes);
  return outcome;
}

function executeNop(context) {
  const { instruction, pc, coreSize, instructionSet } = context;
  const outcome = makeStepOutcome(pc, coreSize);
  const setId = normalizeInstructionSet(instructionSet);
  if (setId === 'icws-94') {
    resolveOperandRead(context, instruction.a, outcome.writes);
    resolveOperandRead(context, instruction.b, outcome.writes);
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
