import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRedcode } from '../src/redcode-parser/parser.js';
import { assembleProgram } from '../src/redcode-parser/assembler.js';
import { executeInstruction } from '../src/mars-vm/opcodeHandlers.js';
import { runMatch } from '../src/mars-vm/trace.js';

function operand(mode, value) {
  return { mode, value };
}

function instruction(opcode, a = operand('#', 0), b = operand('#', 0), modifier = null) {
  return { opcode, modifier, appliedModifier: modifier, modifierDefaulted: false, a, b, line: 1 };
}

function cell(inst, owner = null) {
  return { instruction: inst, owner };
}

function dat(a = 0, b = 0) {
  return instruction('DAT', operand('$', a), operand('$', b), 'F');
}

function execOne(core, inst, instructionSet) {
  return executeInstruction({
    core,
    pc: 0,
    instruction: inst,
    warrior: { id: 0, queue: [] },
    coreSize: core.length,
    processLimit: 16,
    instructionSet
  });
}

test('[cwg-84][parser] rejects icws-94 opcode, mode, and modifier syntax', () => {
  assert.equal(parseRedcode('SPL 1', { instructionSet: 'cwg-84' }).errors.length, 1);
  assert.equal(parseRedcode('MOV *1, 2', { instructionSet: 'cwg-84' }).errors.length, 1);
  assert.equal(parseRedcode('MOV.A 1, 2', { instructionSet: 'cwg-84' }).errors.length, 1);
});

test('[icws-94][parser] accepts extended opcode, mode, and modifier syntax', () => {
  const parsed = parseRedcode('SPL 1\nMOV.X >1, <2', { instructionSet: 'icws-94' });
  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.statements.length, 2);
});

test('[cwg-84][assembler] enforces one-operand mapping and operand-mode legality', () => {
  const jmp = assembleProgram('jmp-cwg', parseRedcode('JMP 5', { instructionSet: 'cwg-84' }), 128, {
    instructionSet: 'cwg-84'
  });
  assert.equal(jmp.errors.length, 0);
  assert.equal(jmp.instructions[0].a.value, 0);
  assert.equal(jmp.instructions[0].b.value, 5);

  const illegal = assembleProgram('illegal-cwg', parseRedcode('MOV #5, #0', { instructionSet: 'cwg-84' }), 128, {
    instructionSet: 'cwg-84'
  });
  assert.ok(illegal.errors.some((entry) => entry.includes('does not allow B-operand mode "#"')));
});

test('[icws-94][assembler] resolves one-operand JMP to A and defaults modifiers', () => {
  const program = assembleProgram('jmp-icws', parseRedcode('JMP 5\nMOV #1, 2', { instructionSet: 'icws-94' }), 128, {
    instructionSet: 'icws-94'
  });
  assert.equal(program.errors.length, 0);
  assert.equal(program.instructions[0].a.value, 5);
  assert.equal(program.instructions[0].b.value, 0);
  assert.equal(program.instructions[1].appliedModifier, 'AB');
  assert.equal(program.instructions[1].modifierDefaulted, true);
});

test('[cwg-84][directives] END terminates parse and drops trailing invalid text', () => {
  const parsed = parseRedcode('DAT 0,0\nEND\nMOV *1,2', { instructionSet: 'cwg-84' });
  const program = assembleProgram('end-cwg', parsed, 128, { instructionSet: 'cwg-84' });
  assert.equal(parsed.errors.length, 0);
  assert.equal(program.errors.length, 0);
  assert.equal(program.instructions.length, 1);
});

test('[icws-94][directives] EQU and ORG expressions drive program origin', () => {
  const parsed = parseRedcode('base EQU 3\nORG base+2\nDAT 0,0\nEND', { instructionSet: 'icws-94' });
  const program = assembleProgram('org-icws', parsed, 128, { instructionSet: 'icws-94' });
  assert.equal(program.errors.length, 0);
  assert.equal(program.origin, 5);
});

test('[cwg-84][addressing] rejects predecrement addressing mode', () => {
  const parsed = parseRedcode('MOV <1, 2', { instructionSet: 'cwg-84' });
  assert.equal(parsed.errors.length, 1);
  assert.ok(parsed.errors[0].includes('Address mode "<"'));
});

test('[icws-94][addressing] accepts predecrement and postincrement modes', () => {
  const parsed = parseRedcode('MOV <1, >2', { instructionSet: 'icws-94' });
  const program = assembleProgram('addr-icws', parsed, 128, { instructionSet: 'icws-94' });
  assert.equal(parsed.errors.length, 0);
  assert.equal(program.errors.length, 0);
});

test('[cwg-84][opcode-semantics] MOV copies the whole cell', () => {
  const core = [cell(instruction('MOV', operand('$', 1), operand('$', 2), null)), cell(dat(5, 6)), cell(dat(1, 2))];
  execOne(core, core[0].instruction, 'cwg-84');
  assert.equal(core[2].instruction.a.value, 5);
  assert.equal(core[2].instruction.b.value, 6);
});

test('[icws-94][opcode-semantics] MOV.I copies full source instruction', () => {
  const source = instruction('ADD', operand('@', 3), operand('<', 4), 'X');
  const core = [cell(instruction('MOV', operand('$', 1), operand('$', 2), 'I')), cell(source), cell(dat(9, 9))];
  execOne(core, core[0].instruction, 'icws-94');
  assert.equal(core[2].instruction.opcode, 'ADD');
  assert.equal(core[2].instruction.appliedModifier, 'X');
  assert.equal(core[2].instruction.a.mode, '@');
  assert.equal(core[2].instruction.b.mode, '<');
});

test('[cwg-84][modifiers] rejects explicit opcode modifiers', () => {
  const parsed = parseRedcode('ADD.A 1, 2', { instructionSet: 'cwg-84' });
  assert.equal(parsed.errors.length, 1);
  assert.ok(parsed.errors[0].includes('Opcode modifiers are not supported'));
});

test('[icws-94][modifiers] supports explicit and defaulted modifiers', () => {
  const parsed = parseRedcode('ADD.A 1,2\nADD #1,2', { instructionSet: 'icws-94' });
  const program = assembleProgram('mod-icws', parsed, 128, { instructionSet: 'icws-94' });
  assert.equal(program.errors.length, 0);
  assert.equal(program.instructions[0].appliedModifier, 'A');
  assert.equal(program.instructions[0].modifierDefaulted, false);
  assert.equal(program.instructions[1].appliedModifier, 'AB');
  assert.equal(program.instructions[1].modifierDefaulted, true);
});

test('[icws-94][macros] FOR accepts EQU expressions and enforces guardrails', () => {
  const okParsed = parseRedcode('step EQU 2\nidx FOR step+1\nDAT idx,0\nROF', { instructionSet: 'icws-94' });
  const okProgram = assembleProgram('macro-ok', okParsed, 128, { instructionSet: 'icws-94' });
  assert.equal(okParsed.errors.length, 0);
  assert.equal(okProgram.errors.length, 0);
  assert.equal(okProgram.instructions.length, 3);

  const tooDeepSource = Array.from({ length: 17 }, (_, depth) => `L${depth} FOR 1`)
    .concat(['DAT 0,0'], Array.from({ length: 17 }, () => 'ROF'))
    .join('\n');
  const tooDeepParsed = parseRedcode(tooDeepSource, { instructionSet: 'icws-94' });
  assert.ok(tooDeepParsed.errors.some((entry) => entry.includes('nesting limit exceeded')));
});

test('[icws-94][pseudo-op] PIN is parsed and assembly rejects unsupported p-space execution', () => {
  const parsed = parseRedcode('PIN 3\nDAT 0,0', { instructionSet: 'icws-94' });
  const program = assembleProgram('pin-icws', parsed, 128, { instructionSet: 'icws-94' });
  assert.equal(parsed.errors.length, 0);
  assert.equal(program.pin?.value, 3);
  assert.ok(program.errors.some((entry) => entry.includes('PIN/p-space execution is not supported')));
});

test('[cwg-84][opcode-semantics] an Imp survives and MOV # drops a DAT bomb', () => {
  const imp = { name: 'Imp', source: 'MOV 0, 1' };
  const settings = { coreSize: 32, maxCycles: 100, instructionSet: 'cwg-84' };
  assert.equal(runMatch(imp, imp, settings).trace.result.reason, 'cycle_limit');

  const core = [cell(instruction('MOV', operand('#', 1), operand('$', 1), null)), cell(instruction('JMP', operand('$', 0), operand('$', 0), null))];
  execOne(core, core[0].instruction, 'cwg-84');
  assert.equal(core[1].instruction.opcode, 'DAT');
  assert.equal(core[1].instruction.b.value, 1);
});
