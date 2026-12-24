import { DIRECTIVES, normalizeOpcode } from '../simulator/types.js';
import { getInstructionSet, normalizeInstructionSetOpcode } from '../simulator/instructionSets.js';
import { preprocessSource, stripComment } from './preprocess.js';

const ADDRESS_MODES = new Set(['#', '$', '*', '@', '{', '}', '<', '>']);
const MODIFIERS = new Set(['A', 'B', 'AB', 'BA', 'F', 'X', 'I']);
const PSEUDO_OPS = new Set(['FOR', 'ROF', 'PIN']);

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
  if (opcode === 'EQU' && /^[#$*@{}<>]/.test(operandText)) {
    return {
      type: 'invalid',
      label,
      opcode,
      modifier: null,
      operands: [],
      line: lineNo + 1,
      raw: clean,
      error: 'EQU values cannot include an addressing mode'
    };
  }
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
  const preprocessed = preprocessSource(source, instructionSet, options.predefined);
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
