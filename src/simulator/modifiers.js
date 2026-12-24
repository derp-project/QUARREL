import { normalizeInstructionSet } from './instructionSets.js';
import { normalizeOpcode } from './types.js';

export const MODIFIERS = Object.freeze(['A', 'B', 'AB', 'BA', 'F', 'X', 'I']);
const MODIFIER_SET = new Set(MODIFIERS);

const MOV_COMPARE_OPCODES = new Set(['MOV', 'CMP', 'SEQ', 'SNE']);
const ARITHMETIC_OPCODES = new Set(['ADD', 'SUB', 'MUL', 'DIV', 'MOD']);
const CONTROL_OPCODES = new Set(['JMP', 'JMZ', 'JMN', 'DJN', 'SPL']);

export function isKnownModifier(value) {
  return MODIFIER_SET.has(normalizeOpcode(value));
}

export function defaultModifier(opcode, aMode, bMode, instructionSet = 'icws-94') {
  const setId = normalizeInstructionSet(instructionSet);
  if (setId !== 'icws-94') {
    return null;
  }

  if (opcode === 'DAT' || opcode === 'NOP') return 'F';
  if (MOV_COMPARE_OPCODES.has(opcode)) {
    if (aMode === '#') return 'AB';
    if (bMode === '#') return 'B';
    return 'I';
  }
  if (ARITHMETIC_OPCODES.has(opcode)) {
    if (aMode === '#') return 'AB';
    if (bMode === '#') return 'B';
    return 'F';
  }
  if (opcode === 'SLT') {
    if (aMode === '#') return 'AB';
    return 'B';
  }
  if (CONTROL_OPCODES.has(opcode)) {
    return 'B';
  }
  return 'B';
}

export function resolveInstructionModifier(instruction, instructionSet = 'icws-94') {
  const setId = normalizeInstructionSet(instructionSet);
  const explicitModifier = instruction.modifier ?? null;

  if (setId === 'cwg-84') {
    if (explicitModifier) {
      return {
        ok: false,
        error: `Opcode modifiers are not supported by ${setId}.`
      };
    }
    return {
      ok: true,
      modifier: null,
      defaulted: false
    };
  }

  if (explicitModifier) {
    if (!isKnownModifier(explicitModifier)) {
      return {
        ok: false,
        error: `Unknown opcode modifier "${explicitModifier}".`
      };
    }
    return {
      ok: true,
      modifier: explicitModifier,
      defaulted: false
    };
  }

  return {
    ok: true,
    modifier: defaultModifier(instruction.opcode, instruction.a.mode, instruction.b.mode, setId),
    defaulted: true
  };
}
