/**
 * @typedef {'DAT'|'MOV'|'ADD'|'SUB'|'JMP'|'JMZ'|'DJZ'|'DJN'|'CMP'|'SEQ'|'SNE'|'JMN'|'SLT'|'MUL'|'DIV'|'MOD'|'SPL'|'NOP'} Opcode
 * @typedef {'#'|'$'|'*'|'@'|'{'|'}'|'<'|'>'} AddressMode
 *
 * @typedef {Object} Operand
 * @property {AddressMode} mode
 * @property {number} value
 *
 * @typedef {Object} Instruction
 * @property {Opcode} opcode
 * @property {'A'|'B'|'AB'|'BA'|'F'|'X'|'I'|null} [modifier]
 * @property {'A'|'B'|'AB'|'BA'|'F'|'X'|'I'|null} [appliedModifier]
 * @property {boolean} [modifierDefaulted]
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
 * @property {number} [maxLength] Most instructions per warrior; defaults to half the core
 * @property {number} [minDistance] Least cells between randomized load addresses; defaults to not overlapping
 * @property {'cwg-84'|'icws-94'} [instructionSet]
 * @property {'default'|'94nop'} [instructionProfile]
 * @property {'deterministic-fixed'|'seeded-randomized'} [startPolicy]
 *
 * @typedef {Object} CellState
 * @property {Instruction} instruction
 * @property {number|null} owner
 *
 * @typedef {Object} ProcessState
 * @property {number} warriorId
 * @property {number[]} queue
 */

/** Bump whenever a change can alter the outcome or trace of an existing match. */
export const SIMULATOR_VERSION = 'quarrel-sim-v4';

export const DIRECTIVES = new Set(['ORG', 'END', 'EQU']);

export const DEFAULT_SETTINGS = Object.freeze({
  coreSize: 128,
  maxCycles: 600,
  processLimit: 32,
  instructionSet: 'icws-94',
  instructionProfile: 'default',
  startPolicy: 'deterministic-fixed'
});

/** @returns {Instruction} */
export function makeDat() {
  return {
    opcode: 'DAT',
    modifier: null,
    appliedModifier: 'F',
    modifierDefaulted: true,
    a: { mode: '$', value: 0 },
    b: { mode: '$', value: 0 },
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
  const remainder = n % m;
  return remainder < 0 ? remainder + m : remainder + 0; // Adding 0 turns -0 into 0.
}

export function normalizeStartPolicy(value, fallback = 'deterministic-fixed') {
  const raw = String(value || '').trim().toLowerCase();
  return raw === 'seeded-randomized' ? 'seeded-randomized' : fallback;
}
