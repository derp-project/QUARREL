import { assembleProgram } from '../redcode-parser/assembler.js';
import { parseRedcode } from '../redcode-parser/parser.js';
import { executeMatch } from './vm.js';
import { normalizeInstructionSet } from '../simulator/instructionSets.js';

function withProgram(name, source, coreSize, instructionSet) {
  const options = { instructionSet };
  const parsed = parseRedcode(source, options);
  return assembleProgram(name, parsed, coreSize, options);
}

export function runMatch(warriorA, warriorB, settings, seed = 0) {
  const coreSize = settings?.coreSize ?? 128;
  const instructionSet = normalizeInstructionSet(settings?.instructionSet);
  const compiledA = withProgram(warriorA.name, warriorA.source, coreSize, instructionSet);
  const compiledB = withProgram(warriorB.name, warriorB.source, coreSize, instructionSet);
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
    trace: executeMatch(compiledA, compiledB, { ...settings, instructionSet })
  };
}
