import { assembleProgram } from '../redcode-parser/assembler.js';
import { parseRedcode } from '../redcode-parser/parser.js';
import { createMatch, executeMatch } from './vm.js';
import { normalizeInstructionProfile, normalizeInstructionSet } from '../simulator/instructionSets.js';
import { DEFAULT_SETTINGS, normalizeStartPolicy } from '../simulator/types.js';

function withProgram(name, source, coreSize, options) {
  const parsed = parseRedcode(source, options);
  return assembleProgram(name, parsed, coreSize, options);
}

function compileMatch(warriorA, warriorB, settings, seed = 0) {
  const coreSize = settings?.coreSize ?? DEFAULT_SETTINGS.coreSize;
  const instructionSet = normalizeInstructionSet(settings?.instructionSet);
  const instructionProfile = normalizeInstructionProfile(settings?.instructionProfile, instructionSet);
  const startPolicy = normalizeStartPolicy(settings?.startPolicy);
  const maxCycles = settings?.maxCycles ?? DEFAULT_SETTINGS.maxCycles;
  const maxLength = settings?.maxLength ?? Math.floor(coreSize / 2);
  // The constants a standard pMARS build defines, except PSPACESIZE.
  const options = {
    instructionSet,
    instructionProfile,
    maxLength,
    predefined: {
      CORESIZE: coreSize,
      WARRIORS: 2,
      // Redcode counts a cycle once both warriors have moved; maxCycles counts single turns.
      MAXCYCLES: Math.floor(maxCycles / 2),
      MAXPROCESSES: settings?.processLimit ?? DEFAULT_SETTINGS.processLimit,
      MAXLENGTH: maxLength,
      MINDISTANCE: settings?.minDistance ?? Math.floor(coreSize / 2),
      ROUNDS: 1,
      VERSION: 95
    }
  };
  const compiledA = withProgram(warriorA.name, warriorA.source, coreSize, options);
  const compiledB = withProgram(warriorB.name, warriorB.source, coreSize, options);
  const errors = [
    ...compiledA.errors.map((message) => `[${warriorA.name}] ${message}`),
    ...compiledB.errors.map((message) => `[${warriorB.name}] ${message}`)
  ];

  return {
    errors,
    programs: [compiledA, compiledB],
    settings: { ...settings, seed, instructionSet, instructionProfile, startPolicy }
  };
}

function start(play, warriorA, warriorB, settings, seed) {
  const { errors, programs, settings: resolved } = compileMatch(warriorA, warriorB, settings, seed);
  if (errors.length > 0) return { ok: false, seed, errors, value: null };
  return { ok: true, seed, errors, value: play(...programs, resolved) };
}

/** Plays a match and returns its full trace. For long matches on large cores, use `startMatch`. */
export function runMatch(warriorA, warriorB, settings, seed = 0) {
  const { value: trace, ...outcome } = start(executeMatch, warriorA, warriorB, settings, seed);
  return { ...outcome, trace };
}

/** Compiles both warriors and returns a match to step through, without recording anything. */
export function startMatch(warriorA, warriorB, settings, seed = 0) {
  const { value: match, ...outcome } = start(createMatch, warriorA, warriorB, settings, seed);
  return { ...outcome, match };
}
