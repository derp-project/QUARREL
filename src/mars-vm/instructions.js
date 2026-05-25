export function cloneInstruction(inst) {
  return {
    opcode: inst.opcode,
    modifier: inst.modifier ?? null,
    appliedModifier: inst.appliedModifier ?? null,
    modifierDefaulted: Boolean(inst.modifierDefaulted),
    a: { ...inst.a },
    b: { ...inst.b },
    line: inst.line
  };
}
