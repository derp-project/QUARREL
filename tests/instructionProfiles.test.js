import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRedcode } from '../src/redcode-parser/parser.js';
import { assembleProgram } from '../src/redcode-parser/assembler.js';
import {
  getInstructionProfile,
  normalizeInstructionProfile,
  normalizeInstructionSet
} from '../src/simulator/instructionSets.js';
import { runMatch } from '../src/mars-vm/trace.js';

test('instruction profiles normalize per instruction set', () => {
  assert.equal(normalizeInstructionSet('icws-94'), 'icws-94');
  assert.equal(normalizeInstructionProfile('94nop', 'icws-94'), '94nop');
  assert.equal(normalizeInstructionProfile('missing', 'icws-94'), 'default');
  assert.equal(normalizeInstructionProfile('94nop', 'cwg-84'), 'default');
  assert.equal(getInstructionProfile('94nop', 'cwg-84').id, 'default');
});

test('94nop means no p-space, so it still allows NOP', () => {
  const parsed = parseRedcode('NOP 0, 0', { instructionSet: 'icws-94' });
  const program = assembleProgram('nop', parsed, 128, {
    instructionSet: 'icws-94',
    instructionProfile: '94nop'
  });

  assert.deepEqual(program.errors, []);
});

test('p-space instructions are rejected', () => {
  for (const source of ['LDP 0, 0', 'STP 0, 0']) {
    const settings = { coreSize: 32, maxCycles: 20, processLimit: 8, instructionProfile: '94nop' };
    assert.equal(runMatch({ name: 'A', source }, { name: 'B', source: 'DAT 0, 0' }, settings).ok, false);
  }
});
