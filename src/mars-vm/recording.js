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

export function makeEvent(cycle, warriorId, pc, instruction, outcome) {
  return {
    cycle,
    warriorId,
    pc,
    opcode: instruction.opcode,
    writes: outcome.writes,
    nextPc: outcome.died ? null : outcome.nextPc,
    spawned: outcome.spawned,
    died: outcome.died
  };
}
