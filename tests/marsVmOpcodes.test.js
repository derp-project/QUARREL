import test from 'node:test';
import assert from 'node:assert/strict';
import { executeInstruction } from '../src/mars-vm/opcodeHandlers.js';
import { executeMatch } from '../src/mars-vm/vm.js';

function operand(mode, value) {
  return { mode, value };
}

function instruction(opcode, a = operand('#', 0), b = operand('#', 0)) {
  return { opcode, a, b, line: 1 };
}

function cell(inst, owner = null) {
  return { instruction: inst, owner };
}

function dat(value = 0) {
  return instruction('DAT', operand('#', 0), operand('#', value));
}

function program(name, instructions, origin = 0) {
  return { name, origin, instructions };
}

test('MOV immediate writes source value into destination B-field', () => {
  const core = [cell(instruction('MOV', operand('#', 7), operand('$', 1)), 0), cell(dat(3), null)];
  const warrior = { id: 0, queue: [] };

  const outcome = executeInstruction({
    core,
    pc: 0,
    instruction: core[0].instruction,
    warrior,
    coreSize: core.length,
    processLimit: 8
  });

  assert.deepEqual(outcome, { nextPc: 1, writes: [1], died: false, spawned: null, spawnTarget: null });
  assert.equal(core[1].instruction.opcode, 'DAT');
  assert.equal(core[1].instruction.b.value, 7);
  assert.equal(core[1].owner, 0);
});

test('DJN decrements destination and jumps when result is non-zero', () => {
  const core = [cell(instruction('DJN', operand('$', 3), operand('$', 1)), 0), cell(dat(2), null), cell(dat()), cell(dat())];
  const warrior = { id: 1, queue: [] };

  const outcome = executeInstruction({
    core,
    pc: 0,
    instruction: core[0].instruction,
    warrior,
    coreSize: core.length,
    processLimit: 8
  });

  assert.deepEqual(outcome, { nextPc: 3, writes: [1], died: false, spawned: null, spawnTarget: null });
  assert.equal(core[1].instruction.b.value, 1);
  assert.equal(core[1].owner, 1);
});

test('DJN falls through when decrement reaches zero', () => {
  const core = [cell(instruction('DJN', operand('$', 3), operand('$', 1)), 0), cell(dat(1), null), cell(dat()), cell(dat())];
  const warrior = { id: 1, queue: [] };

  const outcome = executeInstruction({
    core,
    pc: 0,
    instruction: core[0].instruction,
    warrior,
    coreSize: core.length,
    processLimit: 8
  });

  assert.deepEqual(outcome, { nextPc: 1, writes: [1], died: false, spawned: null, spawnTarget: null });
  assert.equal(core[1].instruction.b.value, 0);
  assert.equal(core[1].owner, 1);
});

test('SPL reports a spawn target without mutating the process queue', () => {
  const core = [cell(instruction('SPL', operand('$', 2)), 0), cell(dat()), cell(dat())];
  const warrior = { id: 0, queue: [1] };

  const outcome = executeInstruction({
    core,
    pc: 0,
    instruction: core[0].instruction,
    warrior,
    coreSize: core.length,
    processLimit: 3
  });

  assert.deepEqual(outcome, { nextPc: 1, writes: [], died: false, spawned: null, spawnTarget: 2 });
  assert.deepEqual(warrior.queue, [1]);
});

test('SPL spawn scheduling is applied by executeMatch when process slots are available', () => {
  const trace = executeMatch(
    program('Splitter', [instruction('SPL', operand('$', 0))]),
    program('Victim', [dat()]),
    { coreSize: 8, maxCycles: 2, processLimit: 2 }
  );

  assert.equal(trace.events[0].opcode, 'SPL');
  assert.equal(trace.events[0].spawned, 0);
  assert.deepEqual(trace.frames[1].processes[0].queue, [1, 0]);
});

test('SPL spawn scheduling respects processLimit in executeMatch', () => {
  const trace = executeMatch(
    program('Splitter', [instruction('SPL', operand('$', 0))]),
    program('Victim', [dat()]),
    { coreSize: 8, maxCycles: 2, processLimit: 1 }
  );

  assert.equal(trace.events[0].opcode, 'SPL');
  assert.equal(trace.events[0].spawned, null);
  assert.deepEqual(trace.frames[1].processes[0].queue, [1]);
});

test('SPL handler does not enforce process limits directly', () => {
  const core = [cell(instruction('SPL', operand('$', 2)), 0), cell(dat()), cell(dat())];
  const warrior = { id: 0, queue: [1, 2] };

  const outcome = executeInstruction({
    core,
    pc: 0,
    instruction: core[0].instruction,
    warrior,
    coreSize: core.length,
    processLimit: 2
  });

  assert.deepEqual(outcome, { nextPc: 1, writes: [], died: false, spawned: null, spawnTarget: 2 });
  assert.deepEqual(warrior.queue, [1, 2]);
});

test('unknown opcode falls back to NOP behavior', () => {
  const core = [cell(instruction('???'), 0), cell(dat())];
  const warrior = { id: 0, queue: [] };

  const outcome = executeInstruction({
    core,
    pc: 0,
    instruction: core[0].instruction,
    warrior,
    coreSize: core.length,
    processLimit: 8
  });

  assert.deepEqual(outcome, { nextPc: 1, writes: [], died: false, spawned: null, spawnTarget: null });
  assert.deepEqual(warrior.queue, []);
  assert.equal(core[0].instruction.opcode, '???');
});

test('SUB immediate subtracts from destination B-field', () => {
  const core = [cell(instruction('SUB', operand('#', 2), operand('$', 1)), 0), cell(dat(7), null), ...Array.from({ length: 6 }, () => cell(dat()))];
  const warrior = { id: 0, queue: [] };

  const outcome = executeInstruction({
    core,
    pc: 0,
    instruction: core[0].instruction,
    warrior,
    coreSize: core.length,
    processLimit: 8
  });

  assert.deepEqual(outcome, { nextPc: 1, writes: [1], died: false, spawned: null, spawnTarget: null });
  assert.equal(core[1].instruction.b.value, 5);
});

test('DIV by zero kills current process and does not mutate destination', () => {
  const core = [cell(instruction('DIV', operand('#', 0), operand('$', 1)), 0), cell(dat(9), null)];
  const warrior = { id: 0, queue: [] };

  const outcome = executeInstruction({
    core,
    pc: 0,
    instruction: core[0].instruction,
    warrior,
    coreSize: core.length,
    processLimit: 8
  });

  assert.deepEqual(outcome, { nextPc: 1, writes: [], died: true, spawned: null, spawnTarget: null });
  assert.equal(core[1].instruction.b.value, 9);
});

test('CMP in ICWS-94 mode skips next instruction when values are equal', () => {
  const core = [cell(instruction('CMP', operand('#', 4), operand('#', 4)), 0), cell(dat()), cell(dat())];
  const warrior = { id: 0, queue: [] };

  const outcome = executeInstruction({
    core,
    pc: 0,
    instruction: core[0].instruction,
    warrior,
    coreSize: core.length,
    processLimit: 8,
    instructionSet: 'icws-94'
  });

  assert.equal(outcome.nextPc, 2);
});

test('SNE skips next instruction when values are not equal', () => {
  const core = [cell(instruction('SNE', operand('#', 1), operand('#', 2)), 0), cell(dat()), cell(dat())];
  const warrior = { id: 0, queue: [] };

  const outcome = executeInstruction({
    core,
    pc: 0,
    instruction: core[0].instruction,
    warrior,
    coreSize: core.length,
    processLimit: 8
  });

  assert.equal(outcome.nextPc, 2);
});

test('CWG-84 JMZ checks A operand and jumps to B operand', () => {
  const core = [cell(instruction('JMZ', operand('#', 0), operand('$', 2)), 0), cell(dat()), cell(dat())];
  const warrior = { id: 0, queue: [] };

  const outcome = executeInstruction({
    core,
    pc: 0,
    instruction: core[0].instruction,
    warrior,
    coreSize: core.length,
    processLimit: 8,
    instructionSet: 'cwg-84'
  });

  assert.equal(outcome.nextPc, 2);
});

test('CWG-84 DJZ decrements A-target and jumps to B when result reaches zero', () => {
  const core = [cell(instruction('DJZ', operand('$', 1), operand('$', 3)), 0), cell(dat(1), null), cell(dat()), cell(dat())];
  const warrior = { id: 1, queue: [] };

  const outcome = executeInstruction({
    core,
    pc: 0,
    instruction: core[0].instruction,
    warrior,
    coreSize: core.length,
    processLimit: 8,
    instructionSet: 'cwg-84'
  });

  assert.deepEqual(outcome, { nextPc: 3, writes: [1], died: false, spawned: null, spawnTarget: null });
  assert.equal(core[1].instruction.b.value, 0);
});

test('CWG-84 CMP skips next instruction when values differ', () => {
  const core = [cell(instruction('CMP', operand('#', 1), operand('#', 2)), 0), cell(dat()), cell(dat())];
  const warrior = { id: 0, queue: [] };

  const outcome = executeInstruction({
    core,
    pc: 0,
    instruction: core[0].instruction,
    warrior,
    coreSize: core.length,
    processLimit: 8,
    instructionSet: 'cwg-84'
  });

  assert.equal(outcome.nextPc, 2);
});
