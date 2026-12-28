export function cloneInstruction(inst) {
  return {
    opcode: inst.opcode,
    modifier: inst.modifier ?? null,
    appliedModifier: inst.appliedModifier ?? null,
    modifierDefaulted: Boolean(inst.modifierDefaulted),
    a: { mode: inst.a.mode, value: inst.a.value },
    b: { mode: inst.b.mode, value: inst.b.value },
    line: inst.line
  };
}

/**
 * Copies an instruction with new field values. Cells and instructions in core are shared between
 * addresses, turns and events, so never change one in place: put a new one in its cell.
 */
export function withValues(inst, aValue, bValue) {
  return {
    opcode: inst.opcode,
    modifier: inst.modifier,
    appliedModifier: inst.appliedModifier,
    modifierDefaulted: inst.modifierDefaulted,
    a: aValue === inst.a.value ? inst.a : { mode: inst.a.mode, value: aValue },
    b: bValue === inst.b.value ? inst.b : { mode: inst.b.mode, value: bValue },
    line: inst.line
  };
}
