import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { runMatch } from '../src/mars-vm/trace.js';

const STONE_SOURCE = ['ADD #4, 3', 'MOV 2, 2', 'JMP -2', 'DAT #0, #0'].join('\n');
const IMP_SOURCE = 'MOV 0, 1';
const GATEKEEPER_SOURCE = ['JMZ 2, 2', 'DAT #0, #0', 'JMP -2'].join('\n');

const FIXTURE_SCENARIOS = Object.freeze({
  'stone-vs-imp.icws94': {
    archetype: 'stone',
    warriorA: { name: 'Stone', source: STONE_SOURCE },
    warriorB: { name: 'Imp', source: IMP_SOURCE },
    settings: { coreSize: 96, maxCycles: 80, processLimit: 32, instructionSet: 'icws-94' },
    seed: 0
  },
  'lookout-vs-gatekeeper.icws94': {
    archetype: 'scanner',
    warriorA: { name: 'Lookout', source: fs.readFileSync('tests/fixtures/warriors/lookout.red', 'utf8') },
    warriorB: { name: 'Gatekeeper', source: GATEKEEPER_SOURCE },
    settings: { coreSize: 8000, maxCycles: 80, processLimit: 64, instructionSet: 'icws-94' },
    seed: 0
  },
  'photocopier-vs-stone.icws94': {
    archetype: 'paper',
    warriorA: { name: 'Photocopier', source: fs.readFileSync('tests/fixtures/warriors/photocopier.red', 'utf8') },
    warriorB: { name: 'Stone', source: STONE_SOURCE },
    settings: { coreSize: 8000, maxCycles: 220, processLimit: 256, instructionSet: 'icws-94' },
    seed: 0
  },
  'stone-vs-imp.94nop': {
    archetype: 'stone',
    warriorA: { name: 'Stone', source: STONE_SOURCE },
    warriorB: { name: 'Imp', source: IMP_SOURCE },
    settings: {
      coreSize: 96,
      maxCycles: 80,
      processLimit: 32,
      instructionSet: 'icws-94',
      instructionProfile: '94nop',
      startPolicy: 'deterministic-fixed'
    },
    seed: 0
  }
});

function traceSha256(trace) {
  return crypto.createHash('sha256').update(JSON.stringify(trace)).digest('hex');
}

function summarizeTrace(trace) {
  return {
    result: trace.result,
    frameCount: trace.frames.length,
    eventCount: trace.events.length,
    firstEvents: trace.events.slice(0, 8),
    lastEvent: trace.events[trace.events.length - 1] || null,
    traceSha256: traceSha256(trace)
  };
}

function fixturePath(name) {
  return path.join('tests', 'fixtures', 'golden-traces', `${name}.json`);
}

function readFixture(name) {
  return JSON.parse(fs.readFileSync(fixturePath(name), 'utf8'));
}

for (const [scenarioId, scenario] of Object.entries(FIXTURE_SCENARIOS)) {
  test(`[golden-trace][${scenario.settings.instructionSet}][${scenario.archetype}] ${scenarioId}`, () => {
    const execution = runMatch(scenario.warriorA, scenario.warriorB, scenario.settings, scenario.seed);
    assert.equal(execution.ok, true, execution.errors.join('; '));

    const actual = {
      scenarioId,
      archetype: scenario.archetype,
      instructionSet: scenario.settings.instructionSet,
      seed: scenario.seed,
      settings: scenario.settings,
      summary: summarizeTrace(execution.trace)
    };
    if (process.env.UPDATE_GOLDEN === '1') {
      fs.writeFileSync(fixturePath(scenarioId), `${JSON.stringify(actual, null, 2)}\n`);
    }
    assert.deepEqual(actual, readFixture(scenarioId));
  });
}
