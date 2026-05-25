import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseRedcode } from '../src/redcode-parser/parser.js';
import { assembleProgram } from '../src/redcode-parser/assembler.js';

test('icws-94 FOR/ROF blocks are expanded for fixture warriors', () => {
  const source = fs.readFileSync('docs/reference/warriors/timescape.red', 'utf8');
  const parsed = parseRedcode(source, { instructionSet: 'icws-94' });
  const program = assembleProgram('timescape', parsed, 8000, { instructionSet: 'icws-94' });

  assert.equal(parsed.errors.length, 0);
  assert.equal(program.errors.length, 0);
  assert.equal(program.instructions.length, 100);
});

test('fixture warriors parse/assemble for supported ICWS-94 feature sets', () => {
  const fixtures = ['phoenix.red', 'silkwarrior13.red'];
  fixtures.forEach((name) => {
    const source = fs.readFileSync(`docs/reference/warriors/${name}`, 'utf8');
    const parsed = parseRedcode(source, { instructionSet: 'icws-94' });
    const program = assembleProgram(name, parsed, 8000, { instructionSet: 'icws-94' });
    assert.equal(parsed.errors.length, 0, `${name} parse errors: ${parsed.errors.join('; ')}`);
    assert.equal(program.errors.length, 0, `${name} asm errors: ${program.errors.join('; ')}`);
    assert.ok(program.instructions.length > 0);
  });
});

test('cwg-84 rejects FOR/ROF with clear macro diagnostic', () => {
  const parsed = parseRedcode('loop FOR 3\nDAT 0,0\nROF', { instructionSet: 'cwg-84' });
  assert.equal(parsed.errors.length, 1);
  assert.ok(parsed.errors[0].includes('FOR/ROF macro expansion is not supported'));
});

test('icws-94 FOR supports EQU-backed expressions and expands deterministically', () => {
  const parsed = parseRedcode('step EQU 2\nidx FOR step+1\nDAT idx, 0\nROF', { instructionSet: 'icws-94' });
  const program = assembleProgram('for-equ', parsed, 128, { instructionSet: 'icws-94' });

  assert.equal(parsed.errors.length, 0, parsed.errors.join('; '));
  assert.equal(program.errors.length, 0, program.errors.join('; '));
  assert.equal(program.instructions.length, 3);
  assert.deepEqual(
    program.instructions.map((inst) => inst.a.value),
    [1, 2, 3]
  );
});

test('icws-94 FOR guardrails reject unknown expressions and oversized counts', () => {
  const unknown = parseRedcode('loop FOR missing+1\nDAT 0,0\nROF', { instructionSet: 'icws-94' });
  assert.equal(unknown.errors.length, 1);
  assert.ok(unknown.errors[0].includes('known EQU symbols'));

  const tooLarge = parseRedcode('loop FOR 5000\nDAT 0,0\nROF', { instructionSet: 'icws-94' });
  assert.equal(tooLarge.errors.length, 1);
  assert.ok(tooLarge.errors[0].includes('exceeds max'));
});

test('parser reports unmatched ROF and FOR with specific diagnostics', () => {
  const extraRof = parseRedcode('ROF', { instructionSet: 'icws-94' });
  assert.equal(extraRof.errors.length, 1);
  assert.ok(extraRof.errors[0].includes('ROF without matching FOR'));

  const missingRof = parseRedcode('idx FOR 2\nDAT 0,0', { instructionSet: 'icws-94' });
  assert.equal(missingRof.errors.length, 1);
  assert.ok(missingRof.errors[0].includes('FOR without matching ROF'));
});

test('END stops parsing of trailing source lines', () => {
  const parsed = parseRedcode('DAT 0, 0\nEND\nthis would otherwise fail', { instructionSet: 'icws-94' });
  const program = assembleProgram('end-stop', parsed, 128, { instructionSet: 'icws-94' });

  assert.equal(parsed.errors.length, 0);
  assert.equal(program.errors.length, 0);
  assert.equal(program.instructions.length, 1);
});

test('mixed-case label-only lines and opcode modifiers are accepted', () => {
  const parsed = parseRedcode('Start\n  mov.Ab #1, 2\nEND Start', { instructionSet: 'icws-94' });
  const program = assembleProgram('mixed-case', parsed, 128, { instructionSet: 'icws-94' });

  assert.equal(parsed.errors.length, 0);
  assert.equal(program.errors.length, 0);
  assert.equal(program.origin, 0);
  assert.equal(program.instructions[0].modifier, 'AB');
  assert.equal(program.instructions[0].appliedModifier, 'AB');
});

test('assembler applies ORG/END start-address directives with expressions', () => {
  const parsed = parseRedcode('base EQU 3\nORG base+2\nDAT 0,0\nEND', { instructionSet: 'icws-94' });
  const program = assembleProgram('origin', parsed, 128, { instructionSet: 'icws-94' });

  assert.equal(program.errors.length, 0);
  assert.equal(program.origin, 5);
});

test('cwg-84 mode legality matrix rejects invalid immediate address targets', () => {
  const parsed = parseRedcode('MOV #5, #0', { instructionSet: 'cwg-84' });
  const program = assembleProgram('invalid-cwg', parsed, 128, { instructionSet: 'cwg-84' });

  assert.ok(program.errors.length >= 1);
  assert.ok(program.errors.some((message) => message.includes('does not allow B-operand mode "#"')));
});

test('PIN parses in icws-94 and fails assembly with explicit p-space diagnostic', () => {
  const parsed = parseRedcode('PIN 7\nDAT 0,0', { instructionSet: 'icws-94' });
  const program = assembleProgram('pin', parsed, 128, { instructionSet: 'icws-94' });

  assert.equal(parsed.errors.length, 0);
  assert.equal(program.pin?.value, 7);
  assert.ok(program.errors.some((message) => message.includes('PIN/p-space execution is not supported')));
});

test('PIN remains rejected for cwg-84', () => {
  const parsed = parseRedcode('PIN 7', { instructionSet: 'cwg-84' });
  assert.equal(parsed.errors.length, 1);
  assert.ok(parsed.errors[0].includes('Pseudo-op "PIN" is not supported'));
});
