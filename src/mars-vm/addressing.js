import { mod } from '../simulator/types.js';
import { withValues } from './instructions.js';

const INDIRECT_FIELD = Object.freeze({
  '@': 'b',
  '<': 'b',
  '>': 'b',
  '*': 'a',
  '{': 'a',
  '}': 'a'
});

const PREDECREMENT_FIELD = Object.freeze({
  '<': 'b',
  '{': 'a'
});

const POSTINCREMENT_FIELD = Object.freeze({
  '>': 'b',
  '}': 'a'
});

function writePointerField({ core, coreSize, warrior }, address, field, delta, writes) {
  const { instruction } = core[address];
  const { a, b } = instruction;
  core[address] = {
    instruction:
      field === 'a'
        ? withValues(instruction, mod(a.value + delta, coreSize), b.value)
        : withValues(instruction, a.value, mod(b.value + delta, coreSize)),
    owner: warrior.id
  };
  writes.push(address);
}

function resolveEffectiveAddress(context, mode, baseAddress, writes) {
  const preField = PREDECREMENT_FIELD[mode];
  if (preField) writePointerField(context, baseAddress, preField, -1, writes);

  const indirectField = INDIRECT_FIELD[mode];
  if (!indirectField) return baseAddress;
  return mod(baseAddress + context.core[baseAddress].instruction[indirectField].value, context.coreSize);
}

function applyPostincrement(context, mode, baseAddress, writes) {
  const postField = POSTINCREMENT_FIELD[mode];
  if (postField) writePointerField(context, baseAddress, postField, 1, writes);
}

/**
 * Resolves an operand and reads its target, before any postincrement. Adds the addresses of changed
 * pointers to `writes`.
 */
export function resolveOperandRead(context, operand, writes) {
  const { core, pc, coreSize } = context;
  const { mode, value } = operand;
  if (mode === '#') {
    const address = mod(pc, coreSize);
    return { immediate: true, address, value, instruction: core[address].instruction };
  }

  const baseAddress = mod(pc + value, coreSize);
  const address = resolveEffectiveAddress(context, mode, baseAddress, writes);
  const { instruction } = core[address];
  applyPostincrement(context, mode, baseAddress, writes);
  return { immediate: false, address, value: instruction.b.value, instruction };
}

/** Like `resolveOperandRead`, for operands whose target is not read: returns only its address. */
export function resolveOperandAddress(context, operand, writes) {
  const { pc, coreSize } = context;
  const { mode, value } = operand;
  if (mode === '#') return mod(pc, coreSize);

  const baseAddress = mod(pc + value, coreSize);
  const address = resolveEffectiveAddress(context, mode, baseAddress, writes);
  applyPostincrement(context, mode, baseAddress, writes);
  return address;
}
