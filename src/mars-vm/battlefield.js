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
  return initializeBattlefieldWithPolicy(programA, programB, coreSize, {
    startPolicy: 'deterministic-fixed',
    seed: 0
  });
}

function seededOffset(seed, coreSize) {
  const normalized = Number.parseInt(String(seed ?? 0), 10);
  const safe = Number.isFinite(normalized) ? normalized >>> 0 : 0;
  const mixed = (safe * 1664525 + 1013904223) >>> 0;
  return mixed % coreSize;
}

export function initializeBattlefieldWithPolicy(programA, programB, coreSize, options = {}) {
  const core = makeEmptyCore(coreSize);
  const startPolicy = String(options.startPolicy || 'deterministic-fixed');
  const offset = startPolicy === 'seeded-randomized' ? seededOffset(options.seed, coreSize) : 0;
  const startA = mod((programA.origin || 0) + offset, coreSize);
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
