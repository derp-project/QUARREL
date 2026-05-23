import test from 'node:test';
import assert from 'node:assert/strict';
import { assembleProgram } from '../src/redcode-parser/assembler.js';
import { parseRedcode } from '../src/redcode-parser/parser.js';
import { runMatch } from '../src/mars-vm/trace.js';

test('parser + assembler compile a simple warrior without errors', () => {
  const source = `
    start MOV 0, 1
    JMP start
  `;
  const parsed = parseRedcode(source);
  const program = assembleProgram('TestWarrior', parsed, 128);

  assert.equal(parsed.errors.length, 0);
  assert.equal(program.errors.length, 0);
  assert.equal(program.instructions.length, 2);
  assert.equal(program.instructions[0].opcode, 'MOV');
  assert.equal(program.instructions[1].opcode, 'JMP');
});

test('runMatch is deterministic for identical inputs and seed', () => {
  const warriorA = { name: 'Alpha', source: 'MOV 0, 1' };
  const warriorB = {
    name: 'Bravo',
    source: `
      ADD #4, 3
      MOV 2, 2
      JMP -2
      DAT #0, #0
    `
  };
  const settings = { coreSize: 96, maxCycles: 160, processLimit: 24 };

  const first = runMatch(warriorA, warriorB, settings, 13);
  const second = runMatch(warriorA, warriorB, settings, 13);

  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  assert.deepEqual(first.trace.result, second.trace.result);
  assert.deepEqual(first.trace.events, second.trace.events);
});
