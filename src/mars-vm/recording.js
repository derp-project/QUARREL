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
      queue: warrior.queue.toArray()
    }))
  };
}

function normalizeModifier(instruction) {
  if (!instruction) return null;
  return instruction.appliedModifier || instruction.modifier || null;
}

// Core fields are stored as 0..coreSize-1; show the upper half as negative offsets, as authors write them.
function toSigned(value, coreSize) {
  return value > coreSize / 2 ? value - coreSize : value;
}

function formatOperand(operand, coreSize) {
  return `${operand.mode}${toSigned(operand.value, coreSize)}`;
}

function makeInstructionSnapshot(instruction, coreSize) {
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
  const rendered = `${opcode}${modifier ? `.${modifier}` : ''} ${formatOperand(a, coreSize)}, ${formatOperand(b, coreSize)}`;
  return { opcode, modifier, a, b, rendered };
}

export function makeEvent({ cycle, warriorId, processId, pc, instruction, outcome }, coreSize) {
  return {
    cycle,
    warriorId,
    processId,
    pc,
    opcode: instruction.opcode,
    instruction: makeInstructionSnapshot(instruction, coreSize),
    writes: outcome.writes,
    nextPc: outcome.died ? null : outcome.nextPc,
    spawned: outcome.spawned,
    died: outcome.died
  };
}
