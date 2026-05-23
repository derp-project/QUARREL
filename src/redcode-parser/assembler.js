import { makeDat, mod } from '../simulator/types.js';

const OPERAND_RULES = Object.freeze({
  DAT: [0, 2],
  MOV: [2, 2],
  ADD: [2, 2],
  JMP: [1, 1],
  JMZ: [2, 2],
  DJN: [2, 2],
  SPL: [1, 1],
  NOP: [0, 0]
});

function parseNumeric(value) {
  const n = Number.parseInt(String(value), 10);
  return Number.isFinite(n) ? n : null;
}

function resolveValue(raw, constants, labels, line, errors) {
  if (raw == null || raw === '') return 0;
  const numeric = parseNumeric(raw);
  if (numeric != null) return numeric;
  if (Object.hasOwn(constants, raw)) return constants[raw];
  if (Object.hasOwn(labels, raw)) return labels[raw];
  errors.push(`Line ${line}: Unknown symbol "${raw}".`);
  return 0;
}

function validateOperands(opcode, count, line, errors) {
  const [min, max] = OPERAND_RULES[opcode] ?? [0, 0];
  if (count < min || count > max) {
    errors.push(`Line ${line}: ${opcode} expects ${min === max ? min : `${min}-${max}`} operands, got ${count}.`);
    return false;
  }
  return true;
}

function makeInstruction(stmt, constants, labels, errors) {
  const { opcode, operands, line } = stmt;
  if (!validateOperands(opcode, operands.length, line, errors)) {
    return null;
  }

  const [rawA, rawB] = operands;

  const a = rawA
    ? {
        mode: rawA.mode,
        value: resolveValue(rawA.value, constants, labels, line, errors)
      }
    : { ...makeDat().a };

  const b = rawB
    ? {
        mode: rawB.mode,
        value: resolveValue(rawB.value, constants, labels, line, errors)
      }
    : { ...makeDat().b };

  return { opcode, a, b, line };
}

export function assembleProgram(name, parsed, coreSize = 128) {
  const errors = [...parsed.errors];
  const constants = {};
  const labels = {};
  const instructionStmts = [];
  let origin = 0;

  parsed.statements.forEach((stmt) => {
    if (stmt.type === 'constant') {
      if (!stmt.label) {
        errors.push(`Line ${stmt.line}: EQU requires a label name.`);
        return;
      }
      const constantValue = stmt.operands[0]?.value;
      const parsedValue = parseNumeric(constantValue);
      if (parsedValue == null) {
        errors.push(`Line ${stmt.line}: EQU value must be numeric.`);
        return;
      }
      constants[stmt.label] = parsedValue;
      return;
    }

    if (stmt.type === 'directive') {
      if (stmt.opcode === 'ORG') {
        const maybeOrigin = parseNumeric(stmt.operands[0]?.value);
        if (maybeOrigin == null) {
          errors.push(`Line ${stmt.line}: ORG requires numeric operand.`);
        } else {
          origin = maybeOrigin;
        }
      }
      return;
    }

    if (stmt.label) {
      labels[stmt.label] = instructionStmts.length;
    }

    instructionStmts.push(stmt);
  });

  const instructions = [];
  instructionStmts.forEach((stmt) => {
    const instruction = makeInstruction(stmt, constants, labels, errors);
    if (instruction) {
      instructions.push(instruction);
    }
  });

  if (instructions.length === 0) {
    errors.push('Program contains no instructions.');
  }

  return {
    name,
    origin: mod(origin, coreSize),
    instructions,
    errors
  };
}
