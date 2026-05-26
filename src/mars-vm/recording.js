export function makeFrame(cycle, core, warriors, activeWarriorId, pc, writes = []) {
  return {
    cycle,
    activeWarriorId,
    pc,
    writes: [...writes],
    owners: core.map((cell) => cell.owner),
    opcodes: core.map((cell) => cell.instruction.opcode),
    processes: warriors.map((warrior) => ({
      warriorId: warrior.id,
      queue: [...warrior.queue]
    }))
  };
}

function normalizeModifier(instruction) {
  if (!instruction) return null;
  return instruction.appliedModifier || instruction.modifier || null;
}

function formatOperand(operand) {
  if (!operand) return '$0';
  return `${operand.mode ?? '$'}${operand.value ?? 0}`;
}

function makeInstructionSnapshot(instruction) {
  const modifier = normalizeModifier(instruction);
  const opcode = String(instruction?.opcode || 'DAT').toUpperCase();
  const a = {
    mode: instruction?.a?.mode ?? '$',
    value: instruction?.a?.value ?? 0
  };
  const b = {
    mode: instruction?.b?.mode ?? '$',
    value: instruction?.b?.value ?? 0
  };
  const rendered = `${opcode}${modifier ? `.${modifier}` : ''} ${formatOperand(a)}, ${formatOperand(b)}`;
  return { opcode, modifier, a, b, rendered };
}

export function makeEvent(cycle, warriorId, processId, pc, instruction, outcome) {
  return {
    cycle,
    warriorId,
    processId,
    pc,
    opcode: instruction.opcode,
    instruction: makeInstructionSnapshot(instruction),
    writes: outcome.writes,
    nextPc: outcome.died ? null : outcome.nextPc,
    spawned: outcome.spawned,
    died: outcome.died
  };
}
