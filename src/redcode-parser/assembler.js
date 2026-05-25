import { makeDat, mod } from '../simulator/types.js';
import { getInstructionProfile, getInstructionSet } from '../simulator/instructionSets.js';
import { resolveInstructionModifier } from '../simulator/modifiers.js';

function tokenizeExpression(raw) {
  const tokens = [];
  const text = String(raw || '');
  let i = 0;

  while (i < text.length) {
    const char = text[i];
    if (/\s/.test(char)) {
      i += 1;
      continue;
    }
    if (/[0-9]/.test(char)) {
      let j = i + 1;
      while (j < text.length && /[0-9]/.test(text[j])) j += 1;
      tokens.push({ type: 'number', value: text.slice(i, j) });
      i = j;
      continue;
    }
    if (/[A-Za-z_]/.test(char)) {
      let j = i + 1;
      while (j < text.length && /[A-Za-z0-9_]/.test(text[j])) j += 1;
      tokens.push({ type: 'symbol', value: text.slice(i, j) });
      i = j;
      continue;
    }
    if ('+-*/%()'.includes(char)) {
      tokens.push({ type: 'op', value: char });
      i += 1;
      continue;
    }
    return null;
  }

  return tokens;
}

function parseExpression(tokens, resolver) {
  let idx = 0;

  function peek() {
    return tokens[idx] || null;
  }

  function take(expected) {
    const token = peek();
    if (!token || (expected && token.value !== expected)) return null;
    idx += 1;
    return token;
  }

  function parsePrimary() {
    const token = peek();
    if (!token) return null;

    if (token.type === 'number') {
      take();
      return Number.parseInt(token.value, 10);
    }
    if (token.type === 'symbol') {
      take();
      return resolver(token.value);
    }
    if (take('(')) {
      const expr = parseAddSub();
      if (take(')') == null) return null;
      return expr;
    }
    return null;
  }

  function parseUnary() {
    const token = peek();
    if (token?.value === '+') {
      take('+');
      const value = parseUnary();
      return value == null ? null : value;
    }
    if (token?.value === '-') {
      take('-');
      const value = parseUnary();
      return value == null ? null : -value;
    }
    return parsePrimary();
  }

  function parseMulDivMod() {
    let left = parseUnary();
    if (left == null) return null;

    while (true) {
      const token = peek();
      if (!token || !['*', '/', '%'].includes(token.value)) break;
      take();
      const right = parseUnary();
      if (right == null) return null;
      if ((token.value === '/' || token.value === '%') && right === 0) {
        return null;
      }
      if (token.value === '*') left *= right;
      if (token.value === '/') left = Math.trunc(left / right);
      if (token.value === '%') left %= right;
    }

    return left;
  }

  function parseAddSub() {
    let left = parseMulDivMod();
    if (left == null) return null;

    while (true) {
      const token = peek();
      if (!token || !['+', '-'].includes(token.value)) break;
      take();
      const right = parseMulDivMod();
      if (right == null) return null;
      if (token.value === '+') left += right;
      if (token.value === '-') left -= right;
    }

    return left;
  }

  const value = parseAddSub();
  if (value == null) return null;
  if (idx !== tokens.length) return null;
  return value;
}

function resolveValue(raw, constants, labels, line, errors) {
  if (raw == null || raw === '') return 0;
  const tokens = tokenizeExpression(raw);
  if (!tokens) {
    errors.push(`Line ${line}: Invalid expression "${raw}".`);
    return 0;
  }

  const value = parseExpression(tokens, (symbol) => {
    if (Object.hasOwn(constants, symbol)) return constants[symbol];
    if (Object.hasOwn(labels, symbol)) return labels[symbol];
    return null;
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

function makeInstruction(stmt, constants, labels, errors, instructionSet) {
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
        value: resolveValue(rawA.value, constants, labels, line, errors)
      }
    : { ...makeDat().a };

  const b = rawB
    ? {
        mode: rawB.mode,
        value: resolveValue(rawB.value, constants, labels, line, errors)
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
  const constants = {};
  const labels = {};
  const constantDefs = [];
  const instructionStmts = [];
  let originExpr = null;
  let originLine = 0;
  let pinDirective = null;
  let ended = false;

  parsed.statements.forEach((stmt) => {
    if (ended) return;

    if (stmt.label) {
      labels[stmt.label] = instructionStmts.length;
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
      constantDefs.push({
        name: stmt.label,
        expr: stmt.operands[0]?.value,
        line: stmt.line
      });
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
        const pinValue = resolveValue(stmt.operands[0]?.value, constants, labels, stmt.line, errors);
        pinDirective = { line: stmt.line, value: pinValue };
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

  constantDefs.forEach((entry) => {
    constants[entry.name] = resolveValue(entry.expr, constants, labels, entry.line, errors);
  });

  let origin = 0;
  if (originExpr != null) {
    origin = resolveValue(originExpr, constants, labels, originLine, errors);
  }

  const instructions = [];
  instructionStmts.forEach((stmt) => {
    const instruction = makeInstruction(stmt, constants, labels, errors, instructionSet);
    if (instruction) {
      instructions.push(instruction);
    }
  });

  if (instructions.length === 0) {
    errors.push('Program contains no instructions.');
  }
  if (pinDirective) {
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
