import test from 'node:test';
import assert from 'node:assert/strict';
import { executeInstruction } from '../src/mars-vm/opcodeHandlers.js';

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

function run(core, inst, instructionSet = 'icws-94') {
  return executeInstruction({
    core,
    pc: 0,
    instruction: inst,
    warrior: { id: 0, queue: [] },
    coreSize: core.length,
    processLimit: 8,
    instructionSet
  });
}

test('MOV.A writes A-field only and MOV.BA writes A-field from source B', () => {
  const coreA = [cell(instruction('MOV', operand('$', 1), operand('$', 2), 'A')), cell(dat(5, 6)), cell(dat(1, 2))];
  run(coreA, coreA[0].instruction);
  assert.equal(coreA[2].instruction.a.value, 5);
  assert.equal(coreA[2].instruction.b.value, 2);

  const coreBA = [cell(instruction('MOV', operand('$', 1), operand('$', 2), 'BA')), cell(dat(5, 6)), cell(dat(1, 2))];
  run(coreBA, coreBA[0].instruction);
  assert.equal(coreBA[2].instruction.a.value, 6);
  assert.equal(coreBA[2].instruction.b.value, 2);
});

test('MOV.I copies full instruction including opcode and addressing modes', () => {
  const source = instruction('ADD', operand('@', 3), operand('<', 4), 'X');
  const core = [cell(instruction('MOV', operand('$', 1), operand('$', 2), 'I')), cell(source), cell(dat(9, 9))];
  run(core, core[0].instruction);
  assert.equal(core[2].instruction.opcode, 'ADD');
  assert.equal(core[2].instruction.appliedModifier, 'X');
  assert.equal(core[2].instruction.a.mode, '@');
  assert.equal(core[2].instruction.b.mode, '<');
});

test('CMP.I compares entire instruction and SEQ behaves like CMP', () => {
  const a = instruction('DAT', operand('$', 1), operand('$', 2), 'F');
  const b = instruction('DAT', operand('$', 1), operand('@', 2), 'F');
  const core = [cell(instruction('CMP', operand('$', 1), operand('$', 2), 'I')), cell(a), cell(b), cell(dat())];
  const outcome = run(core, core[0].instruction);
  assert.equal(outcome.nextPc, 1);

  const coreSeq = [cell(instruction('SEQ', operand('$', 1), operand('$', 2), 'A')), cell(dat(7, 1)), cell(dat(7, 9)), cell(dat())];
  const seqOutcome = run(coreSeq, coreSeq[0].instruction);
  assert.equal(seqOutcome.nextPc, 2);
});

test('SNE.X skips only when cross-field comparisons are unequal', () => {
  const core = [cell(instruction('SNE', operand('$', 1), operand('$', 2), 'X')), cell(dat(3, 4)), cell(dat(4, 3)), cell(dat())];
  const outcome = run(core, core[0].instruction);
  assert.equal(outcome.nextPc, 1);

  core[2] = cell(dat(9, 3));
  const outcome2 = run(core, core[0].instruction);
  assert.equal(outcome2.nextPc, 2);
});

test('SLT.F requires both field comparisons to be less-than', () => {
  const core = [cell(instruction('SLT', operand('$', 1), operand('$', 2), 'F')), cell(dat(1, 2)), cell(dat(3, 4)), cell(dat())];
  const outcome = run(core, core[0].instruction);
  assert.equal(outcome.nextPc, 2);

  core[2] = cell(dat(1, 1));
  const outcome2 = run(core, core[0].instruction);
  assert.equal(outcome2.nextPc, 1);
});

// Pads the core so expected values stay below coreSize.
function emptyCells(count) {
  return Array.from({ length: count }, () => cell(dat()));
}

test('ADD.AB and ADD.X apply modifier-specific source/target field mapping', () => {
  const coreAB = [cell(instruction('ADD', operand('$', 1), operand('$', 2), 'AB')), cell(dat(5, 9)), cell(dat(1, 2)), ...emptyCells(13)];
  run(coreAB, coreAB[0].instruction);
  assert.equal(coreAB[2].instruction.a.value, 1);
  assert.equal(coreAB[2].instruction.b.value, 7);

  const coreX = [cell(instruction('ADD', operand('$', 1), operand('$', 2), 'X')), cell(dat(5, 9)), cell(dat(1, 2)), ...emptyCells(13)];
  run(coreX, coreX[0].instruction);
  assert.equal(coreX[2].instruction.a.value, 10);
  assert.equal(coreX[2].instruction.b.value, 7);
});

test('DIV.F updates non-zero lane then kills process when either divisor is zero', () => {
  const core = [cell(instruction('DIV', operand('$', 1), operand('$', 2), 'F')), cell(dat(2, 0)), cell(dat(9, 12)), ...emptyCells(13)];
  const outcome = run(core, core[0].instruction);
  assert.equal(core[2].instruction.a.value, 4);
  assert.equal(core[2].instruction.b.value, 12);
  assert.equal(outcome.died, true);
});

test('JMZ and JMN respect modifier-specific zero tests', () => {
  const jmzCore = [cell(instruction('JMZ', operand('$', 3), operand('$', 1), 'A')), cell(dat(0, 5)), cell(dat()), cell(dat())];
  const jmzOutcome = run(jmzCore, jmzCore[0].instruction);
  assert.equal(jmzOutcome.nextPc, 3);

  const jmnCore = [cell(instruction('JMN', operand('$', 3), operand('$', 1), 'F')), cell(dat(0, 5)), cell(dat()), cell(dat())];
  const jmnOutcome = run(jmnCore, jmnCore[0].instruction);
  assert.equal(jmnOutcome.nextPc, 3);
});

test('DJN.A decrements A-field and DJN.F decrements both fields', () => {
  const coreA = [cell(instruction('DJN', operand('$', 3), operand('$', 1), 'A')), cell(dat(1, 9)), cell(dat()), cell(dat())];
  const outcomeA = run(coreA, coreA[0].instruction);
  assert.equal(coreA[1].instruction.a.value, 0);
  assert.equal(coreA[1].instruction.b.value, 9);
  assert.equal(outcomeA.nextPc, 1);

  const coreF = [cell(instruction('DJN', operand('$', 3), operand('$', 1), 'F')), cell(dat(1, 0)), cell(dat()), cell(dat())];
  const outcomeF = run(coreF, coreF[0].instruction);
  assert.equal(coreF[1].instruction.a.value, 0);
  assert.equal(coreF[1].instruction.b.value, 3);
  assert.equal(outcomeF.nextPc, 3);
});
