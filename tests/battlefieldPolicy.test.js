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

test('ORG selects the first instruction without moving the program', () => {
  const withOrigin = program('A', 0);
  withOrigin.instructions.push({ ...withOrigin.instructions[0], opcode: 'JMP' });
  withOrigin.origin = 1;
  const { core, warriors } = initializeBattlefieldWithPolicy(withOrigin, withOrigin, 128);
  assert.deepEqual(warriors.map((warrior) => warrior.queue), [[1], [65]]);
  assert.equal(core[1].instruction.opcode, 'JMP');
  assert.equal(core[65].instruction.opcode, 'JMP');
});

test('seeded-randomized varies the separation and never overlaps programs', () => {
  const coreSize = 32;
  const long = program('Long');
  long.instructions = Array.from({ length: 12 }, () => long.instructions[0]);
  const separations = new Set();
  for (let seed = 0; seed < 300; seed += 1) {
    const { core, warriors } = initializeBattlefieldWithPolicy(long, program('Short'), coreSize, {
      startPolicy: 'seeded-randomized',
      seed
    });
    separations.add((warriors[1].queue[0] - warriors[0].queue[0] + coreSize) % coreSize);
    assert.equal(core.filter((cell) => cell.owner === 0).length, 12);
    assert.equal(core.filter((cell) => cell.owner === 1).length, 1);
  }
  assert.ok(separations.size > 5);
});

test('randomized starts respect the minimum distance in both directions', () => {
  const gaps = [];
  for (let seed = 0; seed < 2000; seed += 1) {
    const { warriors } = initializeBattlefieldWithPolicy(program('A'), program('B'), 300, {
      startPolicy: 'seeded-randomized',
      seed,
      minDistance: 100
    });
    gaps.push((warriors[1].queue[0] - warriors[0].queue[0] + 300) % 300);
  }
  assert.equal(Math.min(...gaps), 100);
  assert.equal(Math.max(...gaps), 200);
});
