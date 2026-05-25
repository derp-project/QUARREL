import { mod } from '../simulator/types.js';
import { cloneInstruction } from './instructions.js';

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

function writePointerField(context, address, field, delta) {
  const { core, coreSize, warriorId, writes } = context;
  const current = cloneInstruction(core[address].instruction);
  current[field].value = mod(current[field].value + delta, coreSize);
  core[address] = {
    instruction: current,
    owner: warriorId
  };
  writes.push(address);
}

function resolveEffectiveAddress(context, operand, deferredPost = null) {
  const { core, pc, coreSize } = context;
  const mode = operand.mode;
  const baseAddress = mod(pc + operand.value, coreSize);
  const preField = PREDECREMENT_FIELD[mode];
  if (preField) {
    writePointerField(context, baseAddress, preField, -1);
  }

  const indirectField = INDIRECT_FIELD[mode];
  const effectiveAddress = indirectField
    ? mod(baseAddress + core[baseAddress].instruction[indirectField].value, coreSize)
    : baseAddress;

  const postField = POSTINCREMENT_FIELD[mode];
  if (postField && deferredPost) {
    deferredPost.push({ address: baseAddress, field: postField });
  }

  return effectiveAddress;
}

export function applyDeferredAddressSideEffects(context, deferredPost = []) {
  deferredPost.forEach(({ address, field }) => {
    writePointerField(context, address, field, 1);
  });
}

export function resolveOperandRead(context, operand, deferredPost = null) {
  const currentAddress = mod(context.pc, context.coreSize);
  if (operand.mode === '#') {
    return {
      immediate: true,
      address: currentAddress,
      value: operand.value,
      instruction: cloneInstruction(context.core[currentAddress].instruction)
    };
  }

  const address = resolveEffectiveAddress(context, operand, deferredPost);
  return {
    immediate: false,
    address,
    value: context.core[address].instruction.b.value,
    instruction: cloneInstruction(context.core[address].instruction)
  };
}

export function resolveOperandWriteAddress(context, operand, deferredPost = null) {
  const currentAddress = mod(context.pc, context.coreSize);
  if (operand.mode === '#') {
    return {
      immediate: true,
      address: currentAddress
    };
  }
  return {
    immediate: false,
    address: resolveEffectiveAddress(context, operand, deferredPost)
  };
}

export function readValue(core, pc, operand, coreSize) {
  const resolution = resolveOperandRead({ core, pc, coreSize, warriorId: null, writes: [] }, operand);
  return resolution.value;
}

export function resolveAddress(pc, operand, coreSize) {
  return mod(pc + operand.value, coreSize);
}
