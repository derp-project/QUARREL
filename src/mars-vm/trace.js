import { assembleProgram } from '../redcode-parser/assembler.js';
import { parseRedcode } from '../redcode-parser/parser.js';
import { executeMatch } from './vm.js';
import { normalizeInstructionProfile, normalizeInstructionSet } from '../simulator/instructionSets.js';
import { DEFAULT_SETTINGS, normalizeStartPolicy } from '../simulator/types.js';

function withProgram(name, source, coreSize, options) {
  const parsed = parseRedcode(source, options);
  return assembleProgram(name, parsed, coreSize, options);
}

export function runMatch(warriorA, warriorB, settings, seed = 0) {
  const coreSize = settings?.coreSize ?? DEFAULT_SETTINGS.coreSize;
  const instructionSet = normalizeInstructionSet(settings?.instructionSet);
  const instructionProfile = normalizeInstructionProfile(settings?.instructionProfile, instructionSet);
  const startPolicy = normalizeStartPolicy(settings?.startPolicy);
  const options = {
    instructionSet,
    instructionProfile,
    predefined: {
      CORESIZE: coreSize,
      WARRIORS: 2,
      MAXCYCLES: settings?.maxCycles ?? DEFAULT_SETTINGS.maxCycles,
      MAXPROCESSES: settings?.processLimit ?? DEFAULT_SETTINGS.processLimit,
      MAXLENGTH: Math.floor(coreSize / 2),
      MINDISTANCE: Math.floor(coreSize / 2)
    }
  };
  const compiledA = withProgram(warriorA.name, warriorA.source, coreSize, options);
  const compiledB = withProgram(warriorB.name, warriorB.source, coreSize, options);
  const errors = [
    ...compiledA.errors.map((message) => `[${warriorA.name}] ${message}`),
    ...compiledB.errors.map((message) => `[${warriorB.name}] ${message}`)
  ];

  if (errors.length > 0) {
    return {
      ok: false,
      seed,
      errors,
      trace: null
    };
  }

  return {
    ok: true,
    seed,
    errors: [],
    trace: executeMatch(compiledA, compiledB, {
      ...settings,
      seed,
      instructionSet,
      instructionProfile,
      startPolicy
    })
  };
}
