const INSTRUCTION_SET_DEFS = Object.freeze({
  'cwg-84': {
    id: 'cwg-84',
    label: 'Core War Guidelines 1984',
    opcodes: ['DAT', 'MOV', 'ADD', 'SUB', 'JMP', 'JMZ', 'DJZ', 'CMP'],
    supportsModifiers: false,
    addressModes: ['#', '$', '@'],
    operandRules: {
      DAT: [0, 2],
      MOV: [2, 2],
      ADD: [2, 2],
      SUB: [2, 2],
      JMP: [1, 1],
      JMZ: [2, 2],
      DJZ: [2, 2],
      CMP: [2, 2]
    },
    oneOperandTarget: {
      DAT: 'b',
      JMP: 'b'
    }
  },
  'icws-94': {
    id: 'icws-94',
    label: "ICWS '94 Draft",
    opcodes: ['DAT', 'MOV', 'ADD', 'SUB', 'MUL', 'DIV', 'MOD', 'JMP', 'JMZ', 'JMN', 'DJN', 'CMP', 'SEQ', 'SNE', 'SLT', 'SPL', 'NOP'],
    supportsModifiers: true,
    addressModes: ['#', '$', '*', '@', '{', '}', '<', '>'],
    operandRules: {
      DAT: [0, 2],
      MOV: [2, 2],
      ADD: [2, 2],
      SUB: [2, 2],
      MUL: [2, 2],
      DIV: [2, 2],
      MOD: [2, 2],
      JMP: [1, 1],
      JMZ: [2, 2],
      JMN: [2, 2],
      DJN: [2, 2],
      CMP: [2, 2],
      SEQ: [2, 2],
      SNE: [2, 2],
      SLT: [2, 2],
      SPL: [1, 2],
      NOP: [0, 2]
    },
    oneOperandTarget: {
      DAT: 'b',
      JMP: 'a',
      SPL: 'a',
      NOP: 'a'
    }
  }
});

export const DEFAULT_INSTRUCTION_SET = 'icws-94';
export const INSTRUCTION_SET_IDS = Object.freeze(Object.keys(INSTRUCTION_SET_DEFS));

function toUpper(value) {
  return String(value || '').trim().toUpperCase();
}

function freezeInstructionSet(def) {
  return Object.freeze({
    ...def,
    opcodes: Object.freeze([...def.opcodes]),
    opcodeSet: new Set(def.opcodes),
    addressModes: Object.freeze([...def.addressModes]),
    addressModeSet: new Set(def.addressModes),
    operandRules: Object.freeze({ ...def.operandRules }),
    oneOperandTarget: Object.freeze({ ...def.oneOperandTarget })
  });
}

const INSTRUCTION_SETS = Object.freeze(
  Object.fromEntries(INSTRUCTION_SET_IDS.map((id) => [id, freezeInstructionSet(INSTRUCTION_SET_DEFS[id])]))
);

export function normalizeInstructionSet(value, fallback = DEFAULT_INSTRUCTION_SET) {
  const raw = String(value || '').trim().toLowerCase();
  return INSTRUCTION_SETS[raw] ? raw : fallback;
}

export function getInstructionSet(value = DEFAULT_INSTRUCTION_SET) {
  const normalized = normalizeInstructionSet(value);
  return INSTRUCTION_SETS[normalized];
}

export function listInstructionSets() {
  return INSTRUCTION_SET_IDS.map((id) => {
    const set = INSTRUCTION_SETS[id];
    return {
      id: set.id,
      label: set.label,
      opcodes: [...set.opcodes]
    };
  });
}

export function normalizeInstructionSetOpcode(rawOpcode, instructionSet = DEFAULT_INSTRUCTION_SET) {
  const opcode = toUpper(rawOpcode);
  if (!opcode) return '';

  const set = getInstructionSet(instructionSet);
  if (set.id === 'cwg-84' && opcode === 'DJN') return 'DJZ';
  if (set.id === 'icws-94' && opcode === 'DJZ') return 'DJN';
  return opcode;
}
