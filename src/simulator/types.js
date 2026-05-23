/**
 * @typedef {'DAT'|'MOV'|'ADD'|'JMP'|'JMZ'|'DJN'|'SPL'|'NOP'} Opcode
 * @typedef {'#'|'$'} AddressMode
 *
 * @typedef {Object} Operand
 * @property {AddressMode} mode
 * @property {number} value
 *
 * @typedef {Object} Instruction
 * @property {Opcode} opcode
 * @property {Operand} a
 * @property {Operand} b
 * @property {number} line
 *
 * @typedef {Object} WarriorProgram
 * @property {string} name
 * @property {Instruction[]} instructions
 * @property {number} origin
 *
 * @typedef {Object} MatchSettings
 * @property {number} coreSize
 * @property {number} maxCycles
 * @property {number} processLimit
 *
 * @typedef {Object} CellState
 * @property {Instruction} instruction
 * @property {number|null} owner
 *
 * @typedef {Object} ProcessState
 * @property {number} warriorId
 * @property {number[]} queue
 */

export const OPCODES = new Set(['DAT', 'MOV', 'ADD', 'JMP', 'JMZ', 'DJN', 'SPL', 'NOP']);
export const DIRECTIVES = new Set(['ORG', 'END', 'EQU']);

export const DEFAULT_SETTINGS = Object.freeze({
  coreSize: 128,
  maxCycles: 600,
  processLimit: 32
});

/** @returns {Instruction} */
export function makeDat() {
  return {
    opcode: 'DAT',
    a: { mode: '#', value: 0 },
    b: { mode: '#', value: 0 },
    line: 0
  };
}

export function normalizeOpcode(value) {
  return String(value || '').trim().toUpperCase();
}

export function clampInt(value, fallback, min, max) {
  const parsed = Number.parseInt(String(value), 10);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, parsed));
}

export function mod(n, m) {
  return ((n % m) + m) % m;
}
