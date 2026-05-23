import { DIRECTIVES, OPCODES, normalizeOpcode } from '../simulator/types.js';

function stripComment(line) {
  const idx = line.indexOf(';');
  return idx >= 0 ? line.slice(0, idx) : line;
}

function looksLikeLabel(token, nextToken) {
  if (!token) return false;
  if (token.endsWith(':')) return true;
  const up = normalizeOpcode(token);
  const nextUp = normalizeOpcode(nextToken);
  if (OPCODES.has(up) || DIRECTIVES.has(up)) return false;
  return OPCODES.has(nextUp) || DIRECTIVES.has(nextUp);
}

function splitOperand(raw) {
  const text = raw.trim();
  if (!text) return null;
  const mode = text[0] === '#' || text[0] === '$' ? text[0] : '$';
  const value = mode === '$' && text[0] !== '$' ? text : text.slice(1);
  return { mode, value: value.trim() };
}

function parseStatement(line, lineNo) {
  const clean = stripComment(line).trim();
  if (!clean) return null;

  const parts = clean.split(/\s+/);
  let cursor = 0;
  let label = null;

  if (looksLikeLabel(parts[0], parts[1])) {
    label = parts[0].replace(/:$/, '');
    cursor += 1;
  }

  const opcode = normalizeOpcode(parts[cursor]);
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

export function parseRedcode(source) {
  const lines = String(source || '').split(/\r?\n/);
  const statements = [];
  const errors = [];

  lines.forEach((line, lineNo) => {
    const stmt = parseStatement(line, lineNo);
    if (!stmt) return;

    const isKnown =
      stmt.type === 'constant' ||
      stmt.type === 'directive' ||
      OPCODES.has(stmt.opcode) ||
      DIRECTIVES.has(stmt.opcode);

    if (!isKnown) {
      errors.push(`Line ${stmt.line}: Unknown opcode/directive "${stmt.opcode}".`);
      return;
    }

    statements.push(stmt);
  });

  return { statements, errors };
}
