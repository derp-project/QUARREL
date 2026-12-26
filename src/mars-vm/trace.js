import { assembleProgram } from '../redcode-parser/assembler.js';
import { parseRedcode } from '../redcode-parser/parser.js';
import { createMatch, executeMatch } from './vm.js';
import { normalizeInstructionProfile, normalizeInstructionSet } from '../simulator/instructionSets.js';
import { DEFAULT_SETTINGS, normalizeStartPolicy } from '../simulator/types.js';

function withProgram(name, source, coreSize, options) {
  const parsed = parseRedcode(source, options);
  return assembleProgram(name, parsed, coreSize, options);
}

function resolveOptions(settings) {
  const coreSize = settings?.coreSize ?? DEFAULT_SETTINGS.coreSize;
  const instructionSet = normalizeInstructionSet(settings?.instructionSet);
  const instructionProfile = normalizeInstructionProfile(settings?.instructionProfile, instructionSet);
  const maxCycles = settings?.maxCycles ?? DEFAULT_SETTINGS.maxCycles;
  const maxLength = settings?.maxLength ?? Math.floor(coreSize / 2);
  return {
    instructionSet,
    instructionProfile,
    maxLength,
    // The constants a standard pMARS build defines, except PSPACESIZE.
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
}

/** Assembles one warrior as it would be for a match with these settings. */
export function compileWarrior({ name, source }, settings) {
  const options = resolveOptions(settings);
  return withProgram(name, source, options.predefined.CORESIZE, options);
}

function compileMatch(warriorA, warriorB, settings, seed = 0) {
  const { instructionSet, instructionProfile } = resolveOptions(settings);
  const startPolicy = normalizeStartPolicy(settings?.startPolicy);
  const programs = [warriorA, warriorB].map((warrior) => compileWarrior(warrior, settings));
  return {
    errors: programs.flatMap(({ name, errors }) => errors.map((message) => `[${name}] ${message}`)),
    programs,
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
