// Random battles whose final state was recorded from pMARS 0.9.5, the reference Core War simulator
// (-DEXT94, warrior B loaded at coreSize / 2). A failure here means our Redcode semantics are wrong:
// fix the simulator, don't regenerate the fixture.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { assembleProgram } from '../src/redcode-parser/assembler.js';
import { parseRedcode } from '../src/redcode-parser/parser.js';
import { initializeBattlefieldWithPolicy } from '../src/mars-vm/battlefield.js';
import { executeInstruction } from '../src/mars-vm/opcodeHandlers.js';
import { applyProcessOutcome } from '../src/mars-vm/scheduler.js';
import { runMatch } from '../src/mars-vm/trace.js';

const { coreSize, processLimit, cases } = JSON.parse(fs.readFileSync('tests/fixtures/pmars-conformance.json', 'utf8'));
const options = { instructionSet: 'icws-94' };

function assemble(source) {
  const program = assembleProgram('warrior', parseRedcode(source, options), coreSize, options);
  assert.deepEqual(program.errors, []);
  return program;
}

/** Runs a battle outside executeMatch so the final core can be inspected in full. */
function finalCoreSha256(a, b, turns) {
  const { core, warriors } = initializeBattlefieldWithPolicy(assemble(a), assemble(b), coreSize);
  for (let turn = 0; turn < turns && warriors.every((warrior) => warrior.queue.length > 0); turn += 1) {
    const warrior = warriors[turn % 2];
    const pc = warrior.queue.shift();
    const context = { core, pc, instruction: core[pc].instruction, warrior, coreSize, processLimit, ...options };
    applyProcessOutcome(warrior, executeInstruction(context), processLimit);
  }
  const text = core
    .map(({ instruction: { opcode, appliedModifier, a, b } }) => {
      const name = opcode === 'SEQ' ? 'CMP' : opcode;
      return `${name}.${appliedModifier} ${a.mode}${a.value} ${b.mode}${b.value}`;
    })
    .join('\n');
  return crypto.createHash('sha256').update(text).digest('hex');
}

test('random battles end in the same state as pMARS', () => {
  cases.forEach(({ a, b, cycles, queues, coreSha256 }, index) => {
    const maxCycles = cycles * 2; // pMARS counts a cycle per pair of turns; QUARREL counts turns.
    const match = runMatch(
      { name: 'A', source: a },
      { name: 'B', source: b },
      { coreSize, processLimit, maxCycles, ...options }
    );
    const finalQueues = match.trace.frames.at(-1).processes.map((process) => process.queue.join(' '));
    assert.deepEqual(finalQueues, queues, `case ${index}: process queues differ`);
    assert.equal(finalCoreSha256(a, b, maxCycles), coreSha256, `case ${index}: core differs`);
  });
});
