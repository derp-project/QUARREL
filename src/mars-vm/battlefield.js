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

/** Deterministic 32-bit mix (splitmix32), so nearby seeds give unrelated layouts. */
function mixSeed(seed, stream) {
  const normalized = Number.parseInt(String(seed ?? 0), 10);
  let value = ((Number.isFinite(normalized) ? normalized : 0) + Math.imul(stream, 0x9e3779b9)) | 0;
  value = Math.imul(value ^ (value >>> 16), 0x21f0aaad);
  value = Math.imul(value ^ (value >>> 15), 0x735a2d97);
  return (value ^ (value >>> 15)) >>> 0;
}

/**
 * Picks non-overlapping load addresses, at least `minDistance` apart when randomized. Core is circular, so only the separation can change a
 * match's outcome; the first address just varies where the action appears.
 */
function chooseLoadAddresses(programA, programB, coreSize, { startPolicy, seed, minDistance = 1 }) {
  if (startPolicy !== 'seeded-randomized') {
    return { loadA: 0, loadB: Math.floor(coreSize / 2) };
  }
  const closest = Math.max(programA.instructions.length, programB.instructions.length, minDistance);
  const choices = Math.max(1, coreSize - 2 * closest + 1);
  const loadA = mixSeed(seed, 1) % coreSize;
  const separation = closest + (mixSeed(seed, 2) % choices);
  return { loadA, loadB: mod(loadA + separation, coreSize) };
}

export function initializeBattlefieldWithPolicy(programA, programB, coreSize, options = {}) {
  const core = makeEmptyCore(coreSize);
  const startPolicy = String(options.startPolicy || 'deterministic-fixed');
  // Load addresses are independent of ORG/END; the origin only selects the first instruction to run.
  const { loadA, loadB } = chooseLoadAddresses(programA, programB, coreSize, { ...options, startPolicy });
  const startA = mod(loadA + (programA.origin || 0), coreSize);
  const startB = mod(loadB + (programB.origin || 0), coreSize);

  placeProgram(core, programA, loadA, 0, coreSize);
  placeProgram(core, programB, loadB, 1, coreSize);

  return {
    core,
    warriors: [
      { id: 0, name: programA.name, queue: [startA] },
      { id: 1, name: programB.name, queue: [startB] }
    ]
  };
}
