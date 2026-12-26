import { normalizeOpcode } from '../simulator/types.js';
import { getInstructionSet, normalizeInstructionSetOpcode } from '../simulator/instructionSets.js';
import { expandEquates } from './expression.js';
import { preprocessSource } from './preprocess.js';

const ADDRESS_MODES = new Set(['#', '$', '*', '@', '{', '}', '<', '>']);
const MODIFIERS = new Set(['A', 'B', 'AB', 'BA', 'F', 'X', 'I']);
const STATEMENT_TYPES = { ORG: 'directive', END: 'directive', PIN: 'pseudo' };
// Definitions can make a short source very long, so this bounds the text of all operands together.
const MAX_OPERAND_CHARS = 1_000_000;

function splitOperand(raw) {
  const text = raw.trim();
  if (!text) return null;
  return ADDRESS_MODES.has(text[0]) ? { mode: text[0], value: text.slice(1).trim() } : { mode: '$', value: text };
}

/** Parses one line from the preprocessor: a label, or an opcode or directive with its operands. */
function parseStatement({ text, lineNo: line }, instructionSet, equates) {
  const [, word, operandText] = /^(\S+)\s*(.*)$/s.exec(text);
  const [name, modifierText] = word.split('.');
  const opcode = normalizeInstructionSetOpcode(name, instructionSet.id);
  const type = STATEMENT_TYPES[opcode] ?? (instructionSet.opcodeSet.has(opcode) ? 'instruction' : 'label');
  if (type === 'label') return { type, label: word, line };

  const modifier = modifierText == null ? null : normalizeOpcode(modifierText);
  if (modifier != null && !instructionSet.supportsModifiers) {
    return { error: `Opcode modifiers are not supported by ${instructionSet.id}` };
  }
  if (modifier != null && !MODIFIERS.has(modifier)) return { error: `Unknown opcode modifier "${modifier}"` };
  if (opcode === 'PIN' && instructionSet.id !== 'icws-94') {
    return { error: 'Pseudo-op "PIN" is not supported in this assembler pass' };
  }

  const expanded = expandEquates(operandText, equates);
  if (expanded == null) return { error: `Invalid/unknown expression "${operandText}"` };
  const operands = expanded.trim() ? expanded.split(',').map(splitOperand) : [];
  const unsupported = operands.find((operand) => operand && !instructionSet.addressModeSet.has(operand.mode));
  if (unsupported) return { error: `Address mode "${unsupported.mode}" is not supported by ${instructionSet.id}` };

  return { type, opcode, modifier, operands, line, size: expanded.length };
}

export function parseRedcode(source, options = {}) {
  const instructionSet = getInstructionSet(options.instructionSet);
  const { lines, equates, errors } = preprocessSource(source, instructionSet, options.predefined);
  const statements = [];
  let operandChars = 0;

  for (const line of lines) {
    const { error, size = 0, ...statement } = parseStatement(line, instructionSet, equates);
    operandChars += size;
    if (error || operandChars > MAX_OPERAND_CHARS) {
      errors.push(`Line ${line.lineNo}: ${error ?? 'EQU definitions expand to too much text'}.`);
      if (!error) break;
      continue;
    }
    statements.push(statement);
  }

  return { statements, errors };
}
