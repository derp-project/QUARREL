export function cloneInstruction(inst) {
  return {
    opcode: inst.opcode,
    a: { ...inst.a },
    b: { ...inst.b },
    line: inst.line
  };
}
