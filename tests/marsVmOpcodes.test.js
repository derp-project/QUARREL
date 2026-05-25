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
  assert.deepEqual(trace.frames[1].processes[0].queue, [0, 1]);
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
