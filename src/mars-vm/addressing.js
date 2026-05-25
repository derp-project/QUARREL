import { mod } from '../simulator/types.js';

export function readValue(core, pc, operand, coreSize) {
  if (operand.mode === '#') {
    return operand.value;
  }
  const idx = mod(pc + operand.value, coreSize);
  return core[idx].instruction.b.value;
}

export function resolveAddress(pc, operand, coreSize) {
  return mod(pc + operand.value, coreSize);
}
