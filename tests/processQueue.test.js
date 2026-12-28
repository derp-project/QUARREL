import test from 'node:test';
import assert from 'node:assert/strict';
import { ProcessQueue } from '../src/mars-vm/processQueue.js';
import { startMatch } from '../src/mars-vm/trace.js';

test('a process queue keeps its order as it wraps, grows and empties', () => {
  const queue = new ProcessQueue([0, 1, 2]);
  const expected = [0, 1, 2];
  for (let value = 3; value < 200; value += 1) {
    queue.push(value);
    expected.push(value);
    if (value % 3 === 0) assert.equal(queue.shift(), expected.shift());
    assert.equal(queue.length, expected.length);
    assert.deepEqual(queue.toArray(), expected);
  }
  while (expected.length > 0) assert.equal(queue.shift(), expected.shift());
  assert.equal(queue.length, 0);
  queue.push(7);
  assert.deepEqual(queue.toArray(), [7]);
});

test('changing a copied instruction leaves the original and earlier turns alone', () => {
  const source = 'MOV 3, 4\nADD #5, 3\nJMP 0\nDAT 1, 2';
  const { match } = startMatch({ name: 'copy', source }, { name: 'idle', source: 'JMP 0' }, { coreSize: 64, maxCycles: 10 });
  const fields = (address) => [match.core[address].instruction.a.value, match.core[address].instruction.b.value];
  match.step();
  assert.deepEqual([fields(3), fields(4)], [[1, 2], [1, 2]]);
  match.step();
  const add = match.step();
  assert.deepEqual([fields(3), fields(4)], [[1, 2], [1, 7]]);
  assert.equal(add.instruction.b.value, 3);
  assert.deepEqual(fields(5), [0, 0]);
});
