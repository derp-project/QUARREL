import { DEFAULT_SETTINGS, makeDat, mod } from '../simulator/types.js';

function cloneInstruction(inst) {
  return {
    opcode: inst.opcode,
    a: { ...inst.a },
    b: { ...inst.b },
    line: inst.line
  };
}

function readValue(core, pc, operand, coreSize) {
  if (operand.mode === '#') {
    return operand.value;
  }
  const idx = mod(pc + operand.value, coreSize);
  return core[idx].instruction.b.value;
}

function resolveAddress(pc, operand, coreSize) {
  return mod(pc + operand.value, coreSize);
}

function makeFrame(cycle, core, warriors, activeWarriorId, pc, writes = []) {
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

function pickWarrior(warriors, turn) {
  for (let offset = 0; offset < warriors.length; offset += 1) {
    const candidate = warriors[(turn + offset) % warriors.length];
    if (candidate.queue.length > 0) {
      return candidate;
    }
  }
  return null;
}

function aliveWarriors(warriors) {
  return warriors.filter((warrior) => warrior.queue.length > 0);
}

export function executeMatch(programA, programB, settings = {}) {
  const mergedSettings = {
    ...DEFAULT_SETTINGS,
    ...settings
  };
  const coreSize = mergedSettings.coreSize;
  const maxCycles = mergedSettings.maxCycles;
  const processLimit = mergedSettings.processLimit;

  const core = Array.from({ length: coreSize }, () => ({
    instruction: makeDat(),
    owner: null
  }));

  const startA = mod(programA.origin || 0, coreSize);
  const startB = mod(startA + Math.floor(coreSize / 2), coreSize);

  programA.instructions.forEach((inst, idx) => {
    const address = mod(startA + idx, coreSize);
    core[address] = { instruction: cloneInstruction(inst), owner: 0 };
  });

  programB.instructions.forEach((inst, idx) => {
    const address = mod(startB + idx, coreSize);
    core[address] = { instruction: cloneInstruction(inst), owner: 1 };
  });

  const warriors = [
    { id: 0, name: programA.name, queue: [startA] },
    { id: 1, name: programB.name, queue: [startB] }
  ];

  const frames = [makeFrame(0, core, warriors, null, null, [])];
  const events = [];
  let cycle = 0;
  let turn = 0;
  let result = { winnerId: null, reason: 'cycle_limit', cycles: 0 };

  while (cycle < maxCycles) {
    const live = aliveWarriors(warriors);
    if (live.length <= 1) {
      result = {
        winnerId: live.length === 1 ? live[0].id : null,
        reason: live.length === 1 ? 'elimination' : 'mutual_destruction',
        cycles: cycle
      };
      break;
    }

    const warrior = pickWarrior(warriors, turn);
    if (!warrior) {
      result = { winnerId: null, reason: 'mutual_destruction', cycles: cycle };
      break;
    }

    const pc = warrior.queue.shift();
    const cell = core[pc];
    const instruction = cloneInstruction(cell.instruction);
    const writes = [];
    let nextPc = mod(pc + 1, coreSize);
    let died = false;
    let spawned = null;

    switch (instruction.opcode) {
      case 'DAT': {
        died = true;
        break;
      }
      case 'MOV': {
        const dst = resolveAddress(pc, instruction.b, coreSize);
        if (instruction.a.mode === '#') {
          const target = cloneInstruction(core[dst].instruction);
          target.b.value = instruction.a.value;
          core[dst] = { instruction: target, owner: warrior.id };
        } else {
          const src = resolveAddress(pc, instruction.a, coreSize);
          core[dst] = { instruction: cloneInstruction(core[src].instruction), owner: warrior.id };
        }
        writes.push(dst);
        break;
      }
      case 'ADD': {
        const srcVal = readValue(core, pc, instruction.a, coreSize);
        const dst = resolveAddress(pc, instruction.b, coreSize);
        const target = cloneInstruction(core[dst].instruction);
        target.b.value += srcVal;
        core[dst] = { instruction: target, owner: warrior.id };
        writes.push(dst);
        break;
      }
      case 'JMP': {
        nextPc = resolveAddress(pc, instruction.a, coreSize);
        break;
      }
      case 'JMZ': {
        const testVal = readValue(core, pc, instruction.b, coreSize);
        if (testVal === 0) {
          nextPc = resolveAddress(pc, instruction.a, coreSize);
        }
        break;
      }
      case 'DJN': {
        const targetAddr = resolveAddress(pc, instruction.b, coreSize);
        const target = cloneInstruction(core[targetAddr].instruction);
        target.b.value -= 1;
        core[targetAddr] = { instruction: target, owner: warrior.id };
        writes.push(targetAddr);
        if (target.b.value !== 0) {
          nextPc = resolveAddress(pc, instruction.a, coreSize);
        }
        break;
      }
      case 'SPL': {
        const splitPc = resolveAddress(pc, instruction.a, coreSize);
        if (warrior.queue.length < processLimit) {
          warrior.queue.push(splitPc);
          spawned = splitPc;
        }
        break;
      }
      case 'NOP':
      default:
        break;
    }

    if (!died) {
      warrior.queue.push(nextPc);
    }

    events.push({
      cycle,
      warriorId: warrior.id,
      pc,
      opcode: instruction.opcode,
      writes,
      nextPc: died ? null : nextPc,
      spawned,
      died
    });

    cycle += 1;
    turn = (turn + 1) % warriors.length;
    frames.push(makeFrame(cycle, core, warriors, warrior.id, pc, writes));
  }

  if (cycle >= maxCycles) {
    const live = aliveWarriors(warriors);
    result = {
      winnerId: live.length === 1 ? live[0].id : null,
      reason: 'cycle_limit',
      cycles: cycle
    };
  }

  return {
    settings: mergedSettings,
    frames,
    events,
    result
  };
}
