import { DIRECTIVES, normalizeOpcode } from '../simulator/types.js';
import { getInstructionSet, normalizeInstructionSetOpcode } from '../simulator/instructionSets.js';

function stripComment(line) {
  const idx = line.indexOf(';');
  return idx >= 0 ? line.slice(0, idx) : line;
}

function isKnownOpcodeToken(token, instructionSet) {
  const normalized = normalizeInstructionSetOpcode(token, instructionSet.id);
  return instructionSet.opcodeSet.has(normalized);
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
  const mode = text[0] === '#' || text[0] === '$' ? text[0] : '$';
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

  const opcode = normalizeInstructionSetOpcode(parts[cursor], instructionSet.id);
  if (!opcode) {
    return null;
  }

  const operandText = clean
    .split(/\s+/)
    .slice(cursor + 1)
    .join(' ')
    .trim();
  const operands = operandText ? operandText.split(',').map((part) => splitOperand(part)) : [];

  return {
    type: opcode === 'EQU' ? 'constant' : opcode === 'ORG' || opcode === 'END' ? 'directive' : 'instruction',
    label,
    opcode,
    operands,
    line: lineNo + 1,
    raw: clean
  };
}

export function parseRedcode(source, options = {}) {
  const instructionSet = getInstructionSet(options.instructionSet);
  const lines = String(source || '').split(/\r?\n/);
  const statements = [];
  const errors = [];

  lines.forEach((line, lineNo) => {
    const stmt = parseStatement(line, lineNo, instructionSet);
    if (!stmt) return;

    const isKnown =
      stmt.type === 'constant' ||
      stmt.type === 'directive' ||
      instructionSet.opcodeSet.has(stmt.opcode) ||
      DIRECTIVES.has(stmt.opcode);

    if (!isKnown) {
      errors.push(`Line ${stmt.line}: Unknown opcode/directive "${stmt.opcode}".`);
      return;
    }

    statements.push(stmt);
  });

  return { statements, errors };
}
