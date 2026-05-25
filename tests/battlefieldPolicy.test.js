import test from 'node:test';
import assert from 'node:assert/strict';
import { initializeBattlefieldWithPolicy } from '../src/mars-vm/battlefield.js';

function program(name, origin = 0) {
  return {
    name,
    origin,
    instructions: [
      {
        opcode: 'DAT',
        modifier: null,
        appliedModifier: 'F',
        modifierDefaulted: true,
        a: { mode: '#', value: 0 },
        b: { mode: '#', value: 0 },
        line: 1
      }
    ]
  };
}

test('deterministic-fixed start policy ignores seed and remains stable', () => {
  const a = initializeBattlefieldWithPolicy(program('A'), program('B'), 128, {
    startPolicy: 'deterministic-fixed',
    seed: 1
  });
  const b = initializeBattlefieldWithPolicy(program('A'), program('B'), 128, {
    startPolicy: 'deterministic-fixed',
    seed: 9999
  });

  assert.equal(a.warriors[0].queue[0], b.warriors[0].queue[0]);
  assert.equal(a.warriors[1].queue[0], b.warriors[1].queue[0]);
});

test('seeded-randomized start policy is deterministic per seed and varies by seed', () => {
  const first = initializeBattlefieldWithPolicy(program('A'), program('B'), 128, {
    startPolicy: 'seeded-randomized',
    seed: 7
  });
  const second = initializeBattlefieldWithPolicy(program('A'), program('B'), 128, {
    startPolicy: 'seeded-randomized',
    seed: 7
  });
  const different = initializeBattlefieldWithPolicy(program('A'), program('B'), 128, {
    startPolicy: 'seeded-randomized',
    seed: 9
  });

  assert.equal(first.warriors[0].queue[0], second.warriors[0].queue[0]);
  assert.equal(first.warriors[1].queue[0], second.warriors[1].queue[0]);
  assert.notEqual(first.warriors[0].queue[0], different.warriors[0].queue[0]);
});
