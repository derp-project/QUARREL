import { assembleProgram } from '../redcode-parser/assembler.js';
import { parseRedcode } from '../redcode-parser/parser.js';
import { executeMatch } from './vm.js';

function withProgram(name, source, coreSize) {
  const parsed = parseRedcode(source);
  return assembleProgram(name, parsed, coreSize);
}

export function runMatch(warriorA, warriorB, settings, seed = 0) {
  const coreSize = settings?.coreSize ?? 128;
  const compiledA = withProgram(warriorA.name, warriorA.source, coreSize);
  const compiledB = withProgram(warriorB.name, warriorB.source, coreSize);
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
    trace: executeMatch(compiledA, compiledB, settings)
  };
}
