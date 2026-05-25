import test from 'node:test';
import assert from 'node:assert/strict';
import { executeInstruction } from '../src/mars-vm/opcodeHandlers.js';
import { executeMatch } from '../src/mars-vm/vm.js';

function operand(mode, value) {
  return { mode, value };
}

function instruction(opcode, a = operand('#', 0), b = operand('#', 0)) {
  return { opcode, modifier: null, a, b, line: 1 };
}

function cell(inst, owner = null) {
  return { instruction: inst, owner };
}

function dat(a = 0, b = 0) {
  return instruction('DAT', operand('#', a), operand('#', b));
}

function runInstruction(core, inst) {
  return executeInstruction({
    core,
    pc: 0,
    instruction: inst,
    warrior: { id: 0, queue: [] },
    coreSize: core.length,
    processLimit: 8,
    instructionSet: 'icws-94'
  });
}

test('A-operand mode # reads immediate value', () => {
  const core = [cell(instruction('CMP', operand('#', 9), operand('#', 9))), cell(dat())];
  const outcome = runInstruction(core, core[0].instruction);
  assert.equal(outcome.nextPc, 2 % core.length);
});

test('B-operand mode # reads immediate value', () => {
  const core = [cell(instruction('CMP', operand('#', 7), operand('#', 7))), cell(dat())];
  const outcome = runInstruction(core, core[0].instruction);
  assert.equal(outcome.nextPc, 2 % core.length);
});

test('A-operand mode $ resolves direct address', () => {
  const core = [cell(instruction('CMP', operand('$', 1), operand('#', 9))), cell(dat(0, 9)), cell(dat())];
  const outcome = runInstruction(core, core[0].instruction);
  assert.equal(outcome.nextPc, 2);
});

test('B-operand mode $ resolves direct address', () => {
  const core = [cell(instruction('CMP', operand('#', 9), operand('$', 1))), cell(dat(0, 9)), cell(dat())];
  const outcome = runInstruction(core, core[0].instruction);
  assert.equal(outcome.nextPc, 2);
});

test('A-operand mode @ uses B-field indirection', () => {
  const core = [
    cell(instruction('CMP', operand('@', 1), operand('#', 9))),
    cell(dat(6, 2)),
    cell(dat()),
    cell(dat(0, 9)),
    cell(dat())
  ];
  const outcome = runInstruction(core, core[0].instruction);
  assert.equal(outcome.nextPc, 2);
});

test('B-operand mode @ uses B-field indirection', () => {
  const core = [
    cell(instruction('CMP', operand('#', 9), operand('@', 1))),
    cell(dat(6, 2)),
    cell(dat()),
    cell(dat(0, 9)),
    cell(dat())
  ];
  const outcome = runInstruction(core, core[0].instruction);
  assert.equal(outcome.nextPc, 2);
});

test('A-operand mode * uses A-field indirection', () => {
  const core = [
    cell(instruction('CMP', operand('*', 1), operand('#', 9))),
    cell(dat(2, 5)),
    cell(dat()),
    cell(dat(0, 9)),
    cell(dat())
  ];
  const outcome = runInstruction(core, core[0].instruction);
  assert.equal(outcome.nextPc, 2);
});

test('B-operand mode * uses A-field indirection', () => {
  const core = [
    cell(instruction('CMP', operand('#', 9), operand('*', 1))),
    cell(dat(2, 5)),
    cell(dat()),
    cell(dat(0, 9)),
    cell(dat())
  ];
  const outcome = runInstruction(core, core[0].instruction);
  assert.equal(outcome.nextPc, 2);
});

test('A-operand mode < predecrements B-field before indirection', () => {
  const core = [
    cell(instruction('CMP', operand('<', 1), operand('#', 9))),
    cell(dat(0, 3)),
    cell(dat()),
    cell(dat(0, 9)),
    cell(dat())
  ];
  const outcome = runInstruction(core, core[0].instruction);
  assert.equal(outcome.nextPc, 2);
  assert.equal(core[1].instruction.b.value, 2);
  assert.deepEqual(outcome.writes, [1]);
});

test('B-operand mode < predecrements B-field before indirection', () => {
  const core = [
    cell(instruction('CMP', operand('#', 9), operand('<', 1))),
    cell(dat(0, 3)),
    cell(dat()),
    cell(dat(0, 9)),
    cell(dat())
  ];
  const outcome = runInstruction(core, core[0].instruction);
  assert.equal(outcome.nextPc, 2);
  assert.equal(core[1].instruction.b.value, 2);
  assert.deepEqual(outcome.writes, [1]);
});

test('A-operand mode { predecrements A-field before indirection', () => {
  const core = [
    cell(instruction('CMP', operand('{', 1), operand('#', 9))),
    cell(dat(3, 0)),
    cell(dat()),
    cell(dat(0, 9)),
    cell(dat())
  ];
  const outcome = runInstruction(core, core[0].instruction);
  assert.equal(outcome.nextPc, 2);
  assert.equal(core[1].instruction.a.value, 2);
  assert.deepEqual(outcome.writes, [1]);
});

test('B-operand mode { predecrements A-field before indirection', () => {
  const core = [
    cell(instruction('CMP', operand('#', 9), operand('{', 1))),
    cell(dat(3, 0)),
    cell(dat()),
    cell(dat(0, 9)),
    cell(dat())
  ];
  const outcome = runInstruction(core, core[0].instruction);
  assert.equal(outcome.nextPc, 2);
  assert.equal(core[1].instruction.a.value, 2);
  assert.deepEqual(outcome.writes, [1]);
});

test('A-operand mode > postincrements B-field after resolution', () => {
  const core = [
    cell(instruction('CMP', operand('>', 1), operand('#', 9))),
    cell(dat(0, 2)),
    cell(dat()),
    cell(dat(0, 9)),
    cell(dat())
  ];
  const outcome = runInstruction(core, core[0].instruction);
  assert.equal(outcome.nextPc, 2);
  assert.equal(core[1].instruction.b.value, 3);
  assert.deepEqual(outcome.writes, [1]);
});

test('B-operand mode > postincrements B-field after resolution', () => {
  const core = [
    cell(instruction('CMP', operand('#', 9), operand('>', 1))),
    cell(dat(0, 2)),
    cell(dat()),
    cell(dat(0, 9)),
    cell(dat())
  ];
  const outcome = runInstruction(core, core[0].instruction);
  assert.equal(outcome.nextPc, 2);
  assert.equal(core[1].instruction.b.value, 3);
  assert.deepEqual(outcome.writes, [1]);
});

test('A-operand mode } postincrements A-field after resolution', () => {
  const core = [
    cell(instruction('CMP', operand('}', 1), operand('#', 9))),
    cell(dat(2, 0)),
    cell(dat()),
    cell(dat(0, 9)),
    cell(dat())
  ];
  const outcome = runInstruction(core, core[0].instruction);
  assert.equal(outcome.nextPc, 2);
  assert.equal(core[1].instruction.a.value, 3);
  assert.deepEqual(outcome.writes, [1]);
});

test('B-operand mode } postincrements A-field after resolution', () => {
  const core = [
    cell(instruction('CMP', operand('#', 9), operand('}', 1))),
    cell(dat(2, 0)),
    cell(dat()),
    cell(dat(0, 9)),
    cell(dat())
  ];
  const outcome = runInstruction(core, core[0].instruction);
  assert.equal(outcome.nextPc, 2);
  assert.equal(core[1].instruction.a.value, 3);
  assert.deepEqual(outcome.writes, [1]);
});

test('write-target path uses @ and * indirection for MOV destinations', () => {
  const atCore = [
    cell(instruction('MOV', operand('#', 7), operand('@', 1))),
    cell(dat(4, 2)),
    cell(dat()),
    cell(dat(0, 0)),
    cell(dat())
  ];
  runInstruction(atCore, atCore[0].instruction);
  assert.equal(atCore[3].instruction.b.value, 7);

  const starCore = [
    cell(instruction('MOV', operand('#', 8), operand('*', 1))),
    cell(dat(2, 5)),
    cell(dat()),
    cell(dat(0, 0)),
    cell(dat())
  ];
  runInstruction(starCore, starCore[0].instruction);
  assert.equal(starCore[3].instruction.b.value, 8);
});

test('write-target path applies pre/post side effects for MOV destinations', () => {
  const core = [
    cell(instruction('MOV', operand('#', 9), operand('<', 1))),
    cell(dat(0, 3)),
    cell(dat()),
    cell(dat(0, 0)),
    cell(dat())
  ];
  const outcome = runInstruction(core, core[0].instruction);
  assert.equal(core[1].instruction.b.value, 2);
  assert.equal(core[3].instruction.b.value, 9);
  assert.deepEqual(outcome.writes, [1, 3]);
});

test('multi-side-effect instructions capture both operand side effects and target writes', () => {
  const programA = {
    name: 'A',
    origin: 0,
    instructions: [
      instruction('MOV', operand('<', 1), operand('>', 3)),
      dat(0, 4),
      dat(0, 0),
      dat(0, 3),
      instruction('DAT', operand('#', 1), operand('#', 77))
    ]
  };
  const programB = {
    name: 'B',
    origin: 0,
    instructions: [dat(0, 0)]
  };
  const trace = executeMatch(programA, programB, { coreSize: 16, maxCycles: 1, processLimit: 8, instructionSet: 'icws-94' });

  assert.deepEqual(trace.events[0].writes, [1, 3, 6]);
  assert.deepEqual(trace.frames[1].writes, [1, 3, 6]);
});
