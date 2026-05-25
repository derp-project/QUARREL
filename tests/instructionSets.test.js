import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseRedcode } from '../src/redcode-parser/parser.js';
import { assembleProgram } from '../src/redcode-parser/assembler.js';
import { runMatch } from '../src/mars-vm/trace.js';

test('cwg-84 parser accepts DJZ and rejects ICWS-94-only opcodes', () => {
  const ok = parseRedcode('DJZ 1, 2', { instructionSet: 'cwg-84' });
  assert.equal(ok.errors.length, 0);

  const bad = parseRedcode('SPL 1', { instructionSet: 'cwg-84' });
  assert.equal(bad.errors.length, 1);
  assert.ok(bad.errors[0].includes('Unknown opcode'));

  const unsupportedMode = parseRedcode('MOV *1, 2', { instructionSet: 'cwg-84' });
  assert.equal(unsupportedMode.errors.length, 1);
  assert.ok(unsupportedMode.errors[0].includes('Address mode "*"'));

  const unsupportedModifier = parseRedcode('MOV.A 1, 2', { instructionSet: 'cwg-84' });
  assert.equal(unsupportedModifier.errors.length, 1);
  assert.ok(unsupportedModifier.errors[0].includes('Opcode modifiers are not supported'));
});

test('icws-94 parser accepts DJN/SPL and normalizes DJZ alias to DJN', () => {
  const parsed = parseRedcode('DJZ 1, 2\nSPL 1', { instructionSet: 'icws-94' });
  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.statements[0].opcode, 'DJN');
  assert.equal(parsed.statements[1].opcode, 'SPL');
});

test('assembler assigns single operand to B for cwg-84 JMP and to A for icws-94 JMP', () => {
  const cwgParsed = parseRedcode('JMP 5', { instructionSet: 'cwg-84' });
  const cwgProgram = assembleProgram('CWG', cwgParsed, 128, { instructionSet: 'cwg-84' });
  assert.equal(cwgProgram.errors.length, 0);
  assert.equal(cwgProgram.instructions[0].a.value, 0);
  assert.equal(cwgProgram.instructions[0].b.value, 5);

  const icwsParsed = parseRedcode('JMP 5', { instructionSet: 'icws-94' });
  const icwsProgram = assembleProgram('ICWS', icwsParsed, 128, { instructionSet: 'icws-94' });
  assert.equal(icwsProgram.errors.length, 0);
  assert.equal(icwsProgram.instructions[0].a.value, 5);
  assert.equal(icwsProgram.instructions[0].b.value, 0);
});

test('assembler applies ICWS-94 default modifiers from opcode and addressing modes', () => {
  const parsed = parseRedcode(
    ['MOV #1, 2', 'MOV 1, 2', 'ADD #1, 2', 'ADD 1, #2', 'ADD 1, 2', 'SLT 1, 2', 'JMN 1, 2', 'NOP 1, 2'].join('\n'),
    { instructionSet: 'icws-94' }
  );
  const program = assembleProgram('defaults', parsed, 128, { instructionSet: 'icws-94' });

  assert.equal(program.errors.length, 0);
  assert.deepEqual(
    program.instructions.map((inst) => [inst.opcode, inst.appliedModifier, inst.modifierDefaulted]),
    [
      ['MOV', 'AB', true],
      ['MOV', 'I', true],
      ['ADD', 'AB', true],
      ['ADD', 'B', true],
      ['ADD', 'F', true],
      ['SLT', 'B', true],
      ['JMN', 'B', true],
      ['NOP', 'B', true]
    ]
  );
});

test('runMatch enforces instruction-set opcode constraints', () => {
  const cwg = runMatch(
    { name: 'A', source: 'SPL 1' },
    { name: 'B', source: 'DAT #0, #0' },
    { coreSize: 32, maxCycles: 20, processLimit: 8, instructionSet: 'cwg-84' },
    0
  );
  assert.equal(cwg.ok, false);
  assert.ok(cwg.errors[0].includes('Unknown opcode'));

  const icws = runMatch(
    { name: 'A', source: 'SPL 1' },
    { name: 'B', source: 'DAT #0, #0' },
    { coreSize: 32, maxCycles: 20, processLimit: 8, instructionSet: 'icws-94' },
    0
  );
  assert.equal(icws.ok, true);
});

test('icws-94 parser+assembler accepts phoenix.red syntax features', () => {
  const source = fs.readFileSync('docs/reference/warriors/phoenix.red', 'utf8');
  const parsed = parseRedcode(source, { instructionSet: 'icws-94' });
  const program = assembleProgram('phoenix', parsed, 8000, { instructionSet: 'icws-94' });

  assert.equal(parsed.errors.length, 0);
  assert.equal(program.errors.length, 0);
  assert.equal(program.instructions.length > 0, true);
});
