export function cloneInstruction(inst) {
  return {
    opcode: inst.opcode,
    modifier: inst.modifier ?? null,
    a: { ...inst.a },
    b: { ...inst.b },
    line: inst.line
  };
}
