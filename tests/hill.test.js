import test from 'node:test';
import assert from 'node:assert/strict';
import { SIMULATOR_VERSION } from '../src/simulator/types.js';
import fs from 'node:fs';
import { countDefences, openRound, playPairing, rankWarriors, settleChallenge } from '../src/ranked/hill.js';
import { checkWarrior, SOURCE_HEADING, sourceFromIssue, warriorKills, warriorName } from '../src/ranked/submission.js';

const warrior = (issue, ownerId = issue) => ({ issue, ownerId, warriorId: `w${issue}` });
const record = (issue, results) => [
  issue,
  { warrior: warrior(issue), pairings: Object.entries(results).map(([opponent, letters]) => ({ opponent: warrior(Number(opponent)), results: letters })) }
];

test('scores average 3 points a win and 1 a draw over opponents, whoever was the challenger', () => {
  const challenges = new Map([record(1, {}), record(2, { 1: 'WWLD' }), record(3, { 1: 'LLLL', 2: 'DDDD' })]);
  const ranked = rankWarriors([warrior(1), warrior(2), warrior(3)], challenges);
  assert.deepEqual(ranked.map(({ issue, score }) => [issue, score]), [[1, 200], [2, 137.5], [3, 50]]);
  assert.deepEqual([ranked[0].wins, ranked[0].losses, ranked[0].draws], [5, 2, 1]);
  assert.throws(() => rankWarriors([warrior(1), warrior(4)], challenges), /No record/);
});

test('the lowest score falls off and the rest are rescored without it', () => {
  const challenges = new Map([record(1, {}), record(2, { 1: 'DD' }), record(3, { 1: 'LW', 2: 'WW' })]);
  const { entries, dropped } = settleChallenge([warrior(1), warrior(2)], warrior(3), challenges, 2);
  assert.deepEqual(entries.map(({ issue, score }) => [issue, score]), [[1, 150], [3, 150]]);
  assert.deepEqual(dropped.map(({ issue }) => issue), [2]);
});

test('ranks follow the final order when dropping a warrior reorders the rest', () => {
  const [first, second, last] = [1, 2, 3].map((issue) => ({ issue }));
  const beats = (wins) => 'W'.repeat(wins) + 'L'.repeat(100 - wins);
  // The first leads only because it beats the last so easily. Between the two that stay, the second is better.
  const challenges = new Map([
    [2, { pairings: [{ opponent: first, results: beats(51) }] }],
    [3, { pairings: [{ opponent: first, results: beats(0) }, { opponent: second, results: beats(40) }] }]
  ]);
  const { entries, dropped } = settleChallenge([first, second], last, challenges, 2);
  assert.deepEqual(dropped.map(({ issue }) => issue), [3]);
  assert.deepEqual(entries.map(({ issue, rank }) => [issue, rank]), [[2, 1], [1, 2]]);
});

test('defences count only challengers that placed', () => {
  const placed = (issue, opponents, rank) => [issue, { verdict: { rank }, pairings: opponents.map((entry) => ({ opponent: { issue: entry } })) }];
  const challenges = new Map([placed(1, [], 1), placed(2, [1], 2), placed(3, [1, 2], null), placed(4, [1, 2], 1)]);
  assert.deepEqual([1, 2, 4].map((issue) => countDefences(issue, challenges)), [2, 1, 0]);
});

test('tampered results are caught when a round is re-run', () => {
  const imp = { name: 'Imp', source: 'MOV 0, 1' };
  const dwarf = { name: 'Dwarf', source: 'ADD #4, 3\nMOV 2, @2\nJMP -2\nDAT #0, #0' };
  const pairing = { opponent: { issue: 1 }, ...playPairing(imp, dwarf, 77, 3) };
  const challenge = { warrior: { issue: 2 }, seed: 77, rulesetVersion: 'koth-94nop', simulatorVersion: SIMULATOR_VERSION, pairings: [pairing] };
  for (const round of [1, 2, 3]) assert.deepEqual(openRound(challenge, 1, round, imp, dwarf).errors, []);
  const forged = { ...challenge, pairings: [{ ...pairing, turns: [1, 2, 3] }] };
  assert.match(openRound(forged, 1, 1, imp, dwarf).errors[0], /Verification failed/);
  assert.match(openRound(challenge, 1, 0, imp, dwarf).errors[0], /has 3 rounds/);
});

test('the source is read from the issue however the form wraps it', () => {
  const source = ';name X\nMOV 0, 1';
  assert.equal(sourceFromIssue('just a bug report'), null);
  assert.equal(sourceFromIssue(null), null);
  assert.equal(sourceFromIssue(`### Warrior source\r\n\r\n\`\`\`text\r\n;name X\r\nMOV 0, 1\r\n\`\`\``), source);
  assert.equal(sourceFromIssue(`### Warrior source\n\n\`\`\`\`text\n${source}\n\`\`\`\`\n\n### More\n\nhello`), source);
  assert.equal(sourceFromIssue(`### Warrior source\n\n${source}`), source);
});

test('names come from the source, and comments do not make a program new', () => {
  assert.equal(warriorName('; redcode\n;NAME  Big\u202e Bad  \nMOV 0, 1'), 'Big Bad');
  const check = (source) => checkWarrior(source, { maxSourceBytes: 1000 });
  assert.equal(check(';name @alice/../x\nMOV 0, 1').warriorId, 'alice-x');
  assert.equal(check(';name A\nMOV 0, 1').program, check(';name B\nlabel MOV label, label+1 ; same').program);
  assert.notEqual(check(';name A\nMOV 0, 1').program, check(';name A\nMOV 0, 2').program);
});

test('only ;kill lines above the code retire warriors', () => {
  assert.deepEqual(warriorKills(';name X\nMOV 0, 1\n;kill Late'), { all: false, names: [] });
  assert.deepEqual(warriorKills(';redcode\r\n;KILL  Old One \r\n\r\n;kill two\r\n;kill two\r\nMOV 0, 1'), { all: false, names: ['Old One', 'two'] });
  assert.deepEqual(warriorKills('; kill all but one process\n;killer app\n;kill-switch\nMOV 0, 1'), { all: false, names: [] });
  assert.deepEqual(warriorKills(';kill\nMOV 0, 1'), { all: true, names: [] });
});

test('only the warrior form produces the heading the referee looks for', () => {
  const folder = new URL('../.github/ISSUE_TEMPLATE/', import.meta.url);
  const label = `label: ${SOURCE_HEADING.replace('### ', '')}`;
  const forms = fs.readdirSync(folder).filter((file) => fs.readFileSync(new URL(file, folder), 'utf8').includes(label));
  assert.deepEqual(forms, ['warrior.yml']);
});
