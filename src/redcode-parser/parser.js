import { DIRECTIVES, normalizeOpcode } from '../simulator/types.js';
import { getInstructionSet, normalizeInstructionSetOpcode } from '../simulator/instructionSets.js';

const ADDRESS_MODES = new Set(['#', '$', '*', '@', '{', '}', '<', '>']);
const MODIFIERS = new Set(['A', 'B', 'AB', 'BA', 'F', 'X', 'I']);
const PSEUDO_OPS = new Set(['FOR', 'ROF', 'PIN']);
const MAX_FOR_REPEAT = 1024;
const MAX_FOR_NESTING = 16;

function stripComment(line) {
  const idx = line.indexOf(';');
  return idx >= 0 ? line.slice(0, idx) : line;
}

function parseOpcodeToken(token, instructionSet) {
  const raw = String(token || '').trim();
  if (!raw) return { opcode: '', modifier: null };

  const [opcodePart, ...modifierParts] = raw.split('.');
  const opcode = normalizeInstructionSetOpcode(opcodePart, instructionSet.id);
  const modifier = modifierParts.length > 0 ? normalizeOpcode(modifierParts.join('.')) : null;

  if (modifier && !MODIFIERS.has(modifier)) {
    return { opcode, modifier: null, error: `Unknown opcode modifier "${modifier}"` };
  }

  return { opcode, modifier };
}

function isKnownOpcodeToken(token, instructionSet) {
  const parsed = parseOpcodeToken(token, instructionSet);
  return instructionSet.opcodeSet.has(parsed.opcode);
}

function looksLikeLabel(token, nextToken, instructionSet) {
  if (!token) return false;
  if (token.endsWith(':')) return true;
  const up = normalizeOpcode(token);
  const nextUp = normalizeOpcode(nextToken);
  if (isKnownOpcodeToken(up, instructionSet) || DIRECTIVES.has(up)) return false;
  return isKnownOpcodeToken(nextUp, instructionSet) || DIRECTIVES.has(nextUp);
}

function splitOperand(raw) {
  const text = raw.trim();
  if (!text) return null;
  const mode = ADDRESS_MODES.has(text[0]) ? text[0] : '$';
  const value = mode === '$' && text[0] !== '$' ? text : text.slice(1);
  return { mode, value: value.trim() };
}

function tokenizeExpression(raw) {
  const tokens = [];
  const text = String(raw || '');
  let idx = 0;

  while (idx < text.length) {
    const ch = text[idx];
    if (/\s/.test(ch)) {
      idx += 1;
      continue;
    }
    if (/[0-9]/.test(ch)) {
      let next = idx + 1;
      while (next < text.length && /[0-9]/.test(text[next])) next += 1;
      tokens.push({ type: 'number', value: text.slice(idx, next) });
      idx = next;
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let next = idx + 1;
      while (next < text.length && /[A-Za-z0-9_]/.test(text[next])) next += 1;
      tokens.push({ type: 'symbol', value: text.slice(idx, next) });
      idx = next;
      continue;
    }
    if ('+-*/%()'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      idx += 1;
      continue;
    }
    return null;
  }

  return tokens;
}

function evaluateExpression(tokens, resolver) {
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

  function primary() {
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
      const value = addSub();
      if (take(')') == null) return null;
      return value;
    }
    return null;
  }

  function unary() {
    const token = peek();
    if (token?.value === '+') {
      take('+');
      return unary();
    }
    if (token?.value === '-') {
      take('-');
      const value = unary();
      return value == null ? null : -value;
    }
    return primary();
  }

  function mulDivMod() {
    let left = unary();
    if (left == null) return null;
    while (true) {
      const token = peek();
      if (!token || !['*', '/', '%'].includes(token.value)) break;
      take();
      const right = unary();
      if (right == null) return null;
      if ((token.value === '/' || token.value === '%') && right === 0) return null;
      if (token.value === '*') left *= right;
      if (token.value === '/') left = Math.trunc(left / right);
      if (token.value === '%') left %= right;
    }
    return left;
  }

  function addSub() {
    let left = mulDivMod();
    if (left == null) return null;
    while (true) {
      const token = peek();
      if (!token || !['+', '-'].includes(token.value)) break;
      take();
      const right = mulDivMod();
      if (right == null) return null;
      if (token.value === '+') left += right;
      if (token.value === '-') left -= right;
    }
    return left;
  }

  const value = addSub();
  if (value == null || idx !== tokens.length) return null;
  return value;
}

function evaluateForRepeatCount(raw, constants) {
  const tokens = tokenizeExpression(raw);
  if (!tokens || tokens.length === 0) return { ok: false, value: 0, reason: 'invalid_expression' };
  const value = evaluateExpression(tokens, (symbol) => {
    if (Object.hasOwn(constants, symbol)) {
      return constants[symbol];
    }
    return null;
  });
  if (!Number.isInteger(value)) return { ok: false, value: 0, reason: 'invalid_expression' };
  if (value < 0) return { ok: false, value, reason: 'negative' };
  if (value > MAX_FOR_REPEAT) return { ok: false, value, reason: 'too_large' };
  return { ok: true, value };
}

function replaceCounterToken(line, counterName, counterValue) {
  if (!counterName) return line;
  const escaped = counterName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`\\b${escaped}\\b`, 'g');
  return line.replace(pattern, counterValue);
}

function preprocessSource(source, instructionSet) {
  const lines = String(source || '').split(/\r?\n/);
  const errors = [];
  const output = [];
  const forStack = [];
  const constants = {};
  let lastLabel = null;

  function pushLine(text, lineNo) {
    if (forStack.length > 0) {
      forStack[forStack.length - 1].body.push({ text, lineNo });
      return;
    }
    output.push({ text, lineNo });
  }

  function emitForExpansion(frame) {
    const padWidth = Math.max(2, String(frame.count).length);
    for (let idx = 1; idx <= frame.count; idx += 1) {
      const counterValue = String(idx).padStart(padWidth, '0');
      frame.body.forEach((entry) => {
        pushLine(replaceCounterToken(entry.text, frame.counterName, counterValue), entry.lineNo);
      });
    }
  }

  lines.forEach((line, idx) => {
    const lineNo = idx + 1;
    const clean = stripComment(line).trim();
    if (!clean) {
      pushLine(line, lineNo);
      return;
    }

    const parts = clean.split(/\s+/);
    let cursor = 0;
    let label = null;
    if (parts.length >= 2 && normalizeOpcode(parts[1]) === 'FOR') {
      label = parts[0].replace(/:$/, '');
      cursor = 1;
      lastLabel = label;
    } else if (looksLikeLabel(parts[0], parts[1], instructionSet)) {
      label = parts[0].replace(/:$/, '');
      cursor += 1;
      lastLabel = label;
    }
    if (cursor >= parts.length) {
      pushLine(line, lineNo);
      return;
    }

    const opcode = normalizeOpcode(parts[cursor]);
    const rest = parts.slice(cursor + 1).join(' ').trim();

    if (forStack.length === 0 && opcode === 'EQU' && label) {
      const evaluated = evaluateForRepeatCount(rest, constants);
      if (evaluated.ok) {
        constants[label] = evaluated.value;
      }
    }

    if (opcode === 'FOR') {
      if (instructionSet.id !== 'icws-94') {
        errors.push(`Line ${lineNo}: FOR/ROF macro expansion is not supported by ${instructionSet.id}.`);
        forStack.push({
          lineNo,
          count: 0,
          counterName: null,
          body: [],
          disabled: true
        });
        return;
      }
      if (forStack.length >= MAX_FOR_NESTING) {
        errors.push(
          `Line ${lineNo}: FOR nesting limit exceeded (${MAX_FOR_NESTING}); reduce macro nesting depth.`
        );
        forStack.push({
          lineNo,
          count: 0,
          counterName: label || lastLabel || null,
          body: [],
          disabled: true
        });
        return;
      }
      const countEval = evaluateForRepeatCount(rest, constants);
      if (!countEval.ok) {
        if (countEval.reason === 'too_large') {
          errors.push(`Line ${lineNo}: FOR repeat count "${rest}" exceeds max ${MAX_FOR_REPEAT}.`);
        } else {
          errors.push(
            `Line ${lineNo}: FOR repeat count "${rest}" is invalid; use a non-negative integer expression with known EQU symbols.`
          );
        }
        forStack.push({
          lineNo,
          count: 0,
          counterName: label || lastLabel || null,
          body: [],
          disabled: true
        });
        return;
      }
      const count = countEval.value;
      forStack.push({
        lineNo,
        count,
        counterName: label || lastLabel || null,
        body: [],
        disabled: false
      });
      return;
    }

    if (opcode === 'ROF') {
      const frame = forStack.pop();
      if (!frame) {
        errors.push(`Line ${lineNo}: ROF without matching FOR.`);
        return;
      }
      if (!frame.disabled) {
        emitForExpansion(frame);
      }
      return;
    }

    pushLine(line, lineNo);
  });

  if (forStack.length > 0) {
    forStack.forEach((frame) => {
      errors.push(`Line ${frame.lineNo}: FOR without matching ROF.`);
    });
  }

  return { lines: output, errors };
}

function parseStatement(line, lineNo, instructionSet) {
  const clean = stripComment(line).trim();
  if (!clean) return null;

  const parts = clean.split(/\s+/);
  let cursor = 0;
  let label = null;

  if (looksLikeLabel(parts[0], parts[1], instructionSet)) {
    label = parts[0].replace(/:$/, '');
    cursor += 1;
  }

  if (
    cursor === 0 &&
    parts.length === 1 &&
    !parts[0].includes('.') &&
    !isKnownOpcodeToken(parts[0], instructionSet) &&
    !DIRECTIVES.has(normalizeOpcode(parts[0]))
  ) {
    label = parts[0];
    cursor = 1;
  }

  if (cursor >= parts.length) {
    return {
      type: 'label',
      label,
      opcode: null,
      modifier: null,
      operands: [],
      line: lineNo + 1,
      raw: clean
    };
  }

  const parsedOpcode = parseOpcodeToken(parts[cursor], instructionSet);
  if (parsedOpcode.error) {
    return {
      type: 'invalid',
      label,
      opcode: parsedOpcode.opcode,
      modifier: null,
      operands: [],
      line: lineNo + 1,
      raw: clean,
      error: parsedOpcode.error
    };
  }
  const opcode = parsedOpcode.opcode;
  if (!opcode) {
    return null;
  }
  if (parsedOpcode.modifier && !instructionSet.supportsModifiers) {
    return {
      type: 'invalid',
      label,
      opcode,
      modifier: parsedOpcode.modifier,
      operands: [],
      line: lineNo + 1,
      raw: clean,
      error: `Opcode modifiers are not supported by ${instructionSet.id}`
    };
  }

  const operandText = clean
    .split(/\s+/)
    .slice(cursor + 1)
    .join(' ')
    .trim();
  const operands = operandText ? operandText.split(',').map((part) => splitOperand(part)) : [];
  const unsupportedMode = operands.find((operand) => operand && !instructionSet.addressModeSet.has(operand.mode));
  if (unsupportedMode) {
    return {
      type: 'invalid',
      label,
      opcode,
      modifier: parsedOpcode.modifier,
      operands,
      line: lineNo + 1,
      raw: clean,
      error: `Address mode "${unsupportedMode.mode}" is not supported by ${instructionSet.id}`
    };
  }

  return {
    type:
      opcode === 'EQU'
        ? 'constant'
        : opcode === 'ORG' || opcode === 'END'
          ? 'directive'
          : opcode === 'PIN'
            ? 'pseudo'
            : 'instruction',
    label,
    opcode,
    modifier: parsedOpcode.modifier,
    operands,
    line: lineNo + 1,
    raw: clean
  };
}

export function parseRedcode(source, options = {}) {
  const instructionSet = getInstructionSet(options.instructionSet);
  const preprocessed = preprocessSource(source, instructionSet);
  const statements = [];
  const errors = [...preprocessed.errors];

  for (const { text, lineNo } of preprocessed.lines) {
    const stmt = parseStatement(text, lineNo - 1, instructionSet);
    if (!stmt) continue;

    if (stmt.type === 'invalid') {
      errors.push(`Line ${stmt.line}: ${stmt.error}.`);
      continue;
    }

    const isKnown =
      stmt.type === 'label' ||
      stmt.type === 'constant' ||
      stmt.type === 'directive' ||
      stmt.type === 'pseudo' ||
      instructionSet.opcodeSet.has(stmt.opcode) ||
      DIRECTIVES.has(stmt.opcode);

    if (!isKnown) {
      if (PSEUDO_OPS.has(stmt.opcode)) {
        errors.push(`Line ${stmt.line}: Pseudo-op "${stmt.opcode}" is not supported in this assembler pass.`);
        continue;
      }
      errors.push(`Line ${stmt.line}: Unknown opcode/directive "${stmt.opcode}".`);
      continue;
    }

    if (stmt.type === 'pseudo') {
      if (stmt.opcode === 'PIN' && instructionSet.id === 'icws-94') {
        statements.push(stmt);
      } else {
        errors.push(`Line ${stmt.line}: Pseudo-op "${stmt.opcode}" is not supported in this assembler pass.`);
      }
      continue;
    }

    statements.push(stmt);
    if (stmt.type === 'directive' && stmt.opcode === 'END') {
      break;
    }
  }

  return { statements, errors };
}
