import { makeDat, mod } from '../simulator/types.js';
import { getInstructionProfile, getInstructionSet } from '../simulator/instructionSets.js';
import { evaluateExpression } from './expression.js';
import { resolveInstructionModifier } from '../simulator/modifiers.js';

/**
 * Resolves an operand or directive expression. Labels become offsets from `currentIndex`,
 * the instruction being assembled; directives such as ORG pass 0 to get absolute positions.
 */
function resolveValue(raw, symbols, currentIndex, line, errors) {
  if (raw == null || raw === '') return 0;
  const { equates, labels, predefined } = symbols;
  const value = evaluateExpression(raw, {
    equates,
    resolveSymbol: (name) => {
      if (Object.hasOwn(labels, name)) return labels[name] - currentIndex;
      if (name === 'CURLINE') return currentIndex;
      return predefined[name] ?? null;
    }
  });
  if (value == null) {
    errors.push(`Line ${line}: Invalid/unknown expression "${raw}".`);
    return 0;
  }
  return value;
}

function validateOperands(opcode, count, line, errors, instructionSet) {
  const [min, max] = instructionSet.operandRules[opcode] ?? [0, 0];
  if (count < min || count > max) {
    errors.push(`Line ${line}: ${opcode} expects ${min === max ? min : `${min}-${max}`} operands, got ${count}.`);
    return false;
  }
  return true;
}

function validateOperandModeMatrix(opcode, a, b, line, errors, instructionSet) {
  if (instructionSet.id !== 'cwg-84') {
    return true;
  }

  const modeError = (operandName, mode) =>
    `Line ${line}: ${opcode} does not allow ${operandName}-operand mode "${mode}" in ${instructionSet.id}.`;

  if (['MOV', 'ADD', 'SUB', 'CMP', 'JMP', 'JMZ'].includes(opcode) && b.mode === '#') {
    errors.push(modeError('B', b.mode));
    return false;
  }
  if (opcode === 'DJZ') {
    if (a.mode === '#') {
      errors.push(modeError('A', a.mode));
      return false;
    }
    if (b.mode === '#') {
      errors.push(modeError('B', b.mode));
      return false;
    }
  }

  return true;
}

function pickOperands(stmt, instructionSet) {
  const [rawFirst, rawSecond] = stmt.operands;
  if (stmt.operands.length !== 1) {
    return [rawFirst, rawSecond];
  }

  const target = instructionSet.oneOperandTarget[stmt.opcode] || 'a';
  if (target === 'b') {
    return [null, rawFirst];
  }
  return [rawFirst, null];
}

function makeInstruction(stmt, index, symbols, errors, instructionSet, coreSize) {
  const { opcode, operands, line } = stmt;
  if (!validateOperands(opcode, operands.length, line, errors, instructionSet)) {
    return null;
  }

  const unsupportedMode = operands.find((operand) => operand && !instructionSet.addressModeSet.has(operand.mode));
  if (unsupportedMode) {
    errors.push(`Line ${line}: Address mode "${unsupportedMode.mode}" is not supported by ${instructionSet.id}.`);
    return null;
  }

  const [rawA, rawB] = pickOperands(stmt, instructionSet);

  const a = rawA
    ? {
        mode: rawA.mode,
        value: mod(resolveValue(rawA.value, symbols, index, line, errors), coreSize)
      }
    : { mode: opcode === 'DAT' ? '#' : '$', value: 0 };

  const b = rawB
    ? {
        mode: rawB.mode,
        value: mod(resolveValue(rawB.value, symbols, index, line, errors), coreSize)
      }
    : { ...makeDat().b };

  const modifierResolution = resolveInstructionModifier(
    {
      opcode,
      modifier: stmt.modifier ?? null,
      a,
      b
    },
    instructionSet.id
  );
  if (!modifierResolution.ok) {
    errors.push(`Line ${line}: ${modifierResolution.error}`);
    return null;
  }

  if (!validateOperandModeMatrix(opcode, a, b, line, errors, instructionSet)) {
    return null;
  }

  return {
    opcode,
    modifier: stmt.modifier ?? null,
    appliedModifier: modifierResolution.modifier,
    modifierDefaulted: modifierResolution.defaulted,
    a,
    b,
    line
  };
}

export function assembleProgram(name, parsed, coreSize = 128, options = {}) {
  const instructionSet = getInstructionSet(options.instructionSet);
  const instructionProfile = getInstructionProfile(options.instructionProfile, instructionSet.id);
  const errors = [...parsed.errors];
  const symbols = {
    equates: {},
    labels: {},
    predefined: { CORESIZE: coreSize, WARRIORS: 2, ...options.predefined }
  };
  const instructionStmts = [];
  let originExpr = null;
  let originLine = 0;
  let pinDirective = null;
  let ended = false;

  parsed.statements.forEach((stmt) => {
    if (ended) return;

    if (stmt.label && stmt.type !== 'constant') {
      symbols.labels[stmt.label] = instructionStmts.length;
    }

    if (stmt.type === 'label') {
      return;
    }

    if (stmt.type === 'constant') {
      if (!stmt.label) {
        errors.push(`Line ${stmt.line}: EQU requires a label name.`);
        return;
      }
      if (stmt.operands.length !== 1) {
        errors.push(`Line ${stmt.line}: EQU expects exactly 1 operand, got ${stmt.operands.length}.`);
        return;
      }
      symbols.equates[stmt.label] = stmt.operands[0]?.value;
      return;
    }

    if (stmt.type === 'directive') {
      if (stmt.opcode === 'ORG' || stmt.opcode === 'END') {
        if (stmt.operands.length > 1) {
          errors.push(`Line ${stmt.line}: ${stmt.opcode} expects at most 1 operand, got ${stmt.operands.length}.`);
        } else if (stmt.operands.length === 1) {
          originExpr = stmt.operands[0]?.value;
          originLine = stmt.line;
        }
      }
      if (stmt.opcode === 'END') {
        ended = true;
      }
      return;
    }

    if (stmt.type === 'pseudo') {
      if (stmt.opcode === 'PIN') {
        if (stmt.operands.length !== 1) {
          errors.push(`Line ${stmt.line}: PIN expects exactly 1 operand, got ${stmt.operands.length}.`);
          return;
        }
        if (pinDirective) {
          errors.push(`Line ${stmt.line}: Multiple PIN directives are not supported.`);
          return;
        }
        pinDirective = { line: stmt.line, expr: stmt.operands[0]?.value };
      }
      return;
    }

    if (instructionProfile.disallowedOpcodeSet.has(stmt.opcode)) {
      errors.push(
        `Line ${stmt.line}: Opcode "${stmt.opcode}" is not allowed by profile "${instructionProfile.id}" for ${instructionSet.id}.`
      );
      return;
    }

    instructionStmts.push(stmt);
  });

  let origin = 0;
  if (originExpr != null) {
    origin = resolveValue(originExpr, symbols, 0, originLine, errors);
  }

  const maxLength = options.maxLength ?? Math.floor(coreSize / 2);
  const tooLong = instructionStmts.length > maxLength;
  if (tooLong) {
    errors.push(`Program has ${instructionStmts.length} instructions; the limit is ${maxLength}.`);
  }

  const instructions = [];
  // Resolving operands is the slow part, so don't start on a program that is already rejected.
  (tooLong ? [] : instructionStmts).forEach((stmt, index) => {
    const instruction = makeInstruction(stmt, index, symbols, errors, instructionSet, coreSize);
    if (instruction) {
      instructions.push(instruction);
    }
  });

  if (instructions.length === 0 && !tooLong) {
    errors.push('Program contains no instructions.');
  }
  if (pinDirective) {
    pinDirective = {
      line: pinDirective.line,
      value: resolveValue(pinDirective.expr, symbols, 0, pinDirective.line, errors)
    };
    errors.push(`Line ${pinDirective.line}: PIN/p-space execution is not supported by this simulator yet.`);
  }

  return {
    name,
    origin: mod(origin, coreSize),
    instructions,
    instructionProfile: instructionProfile.id,
    pin: pinDirective,
    errors
  };
}
