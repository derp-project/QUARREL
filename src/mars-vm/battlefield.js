import { makeDat, mod } from '../simulator/types.js';
import { cloneInstruction } from './instructions.js';

function makeEmptyCore(coreSize) {
  return Array.from({ length: coreSize }, () => ({
    instruction: makeDat(),
    owner: null
  }));
}

function placeProgram(core, program, start, owner, coreSize) {
  program.instructions.forEach((inst, idx) => {
    const address = mod(start + idx, coreSize);
    core[address] = { instruction: cloneInstruction(inst), owner };
  });
}

export function initializeBattlefield(programA, programB, coreSize) {
  const core = makeEmptyCore(coreSize);
  const startA = mod(programA.origin || 0, coreSize);
  const startB = mod(startA + Math.floor(coreSize / 2), coreSize);

  placeProgram(core, programA, startA, 0, coreSize);
  placeProgram(core, programB, startB, 1, coreSize);

  return {
    core,
    warriors: [
      { id: 0, name: programA.name, queue: [startA] },
      { id: 1, name: programB.name, queue: [startB] }
    ]
  };
}
