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

test('94nop profile rejects NOP opcode at assembly time', () => {
  const parsed = parseRedcode('NOP 0, 0', { instructionSet: 'icws-94' });
  const program = assembleProgram('no-nop', parsed, 128, {
    instructionSet: 'icws-94',
    instructionProfile: '94nop'
  });

  assert.ok(program.errors.some((entry) => entry.includes('not allowed by profile "94nop"')));
});

test('runMatch enforces profile constraints and allows default profile behavior', () => {
  const blocked = runMatch(
    { name: 'A', source: 'NOP 0, 0' },
    { name: 'B', source: 'DAT #0, #0' },
    { coreSize: 32, maxCycles: 20, processLimit: 8, instructionSet: 'icws-94', instructionProfile: '94nop' },
    0
  );
  assert.equal(blocked.ok, false);
  assert.ok(blocked.errors[0].includes('94nop'));

  const allowed = runMatch(
    { name: 'A', source: 'NOP 0, 0' },
    { name: 'B', source: 'DAT #0, #0' },
    { coreSize: 32, maxCycles: 20, processLimit: 8, instructionSet: 'icws-94', instructionProfile: 'default' },
    0
  );
  assert.equal(allowed.ok, true);
});
