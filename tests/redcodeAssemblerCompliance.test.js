import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseRedcode } from '../src/redcode-parser/parser.js';
import { assembleProgram } from '../src/redcode-parser/assembler.js';
import { startMatch } from '../src/mars-vm/trace.js';
import { RANKED_RULESET } from '../src/simulator/rulesets.js';

test('complete warriors assemble, including labels, EQU chains, FOR blocks and END', () => {
  const lengths = { photocopier: 12, lookout: 12, decoy: 100 };
  Object.entries(lengths).forEach(([name, length]) => {
    const program = assembleIcws(fs.readFileSync(`tests/fixtures/warriors/${name}.red`, 'utf8'));
    assert.deepEqual(program.errors, [], name);
    assert.equal(program.instructions.length, length, name);
  });
});

test('line endings from any system give the same program and line numbers', () => {
  const source = ';name Endings\nMOV 0, 1\nDAT #0, missing\n';
  const assembled = ['\n', '\r\n', '\r'].map((ending) => assembleIcws(source.replaceAll('\n', ending)));
  assert.equal(assembled[0].instructions.length, 2);
  assert.match(assembled[0].errors[0], /^Line 3:/);
  assert.deepEqual(assembled[1], assembled[0]);
  assert.deepEqual(assembled[2], assembled[0]);
});

test('cwg-84 rejects FOR/ROF with clear macro diagnostic', () => {
  const parsed = parseRedcode('loop FOR 3\nDAT 0,0\nROF', { instructionSet: 'cwg-84' });
  assert.equal(parsed.errors.length, 1);
  assert.ok(parsed.errors[0].includes('FOR/ROF macro expansion is not supported'));
});

test('icws-94 FOR supports EQU-backed expressions and expands deterministically', () => {
  const parsed = parseRedcode('step EQU 2\nidx FOR step+1\nDAT idx, 0\nROF', { instructionSet: 'icws-94' });
  const program = assembleProgram('for-equ', parsed, 128, { instructionSet: 'icws-94' });

  assert.equal(parsed.errors.length, 0, parsed.errors.join('; '));
  assert.equal(program.errors.length, 0, program.errors.join('; '));
  assert.equal(program.instructions.length, 3);
  assert.deepEqual(
    program.instructions.map((inst) => inst.a.value),
    [1, 2, 3]
  );
});

test('icws-94 FOR guardrails reject unknown expressions and oversized counts', () => {
  const unknown = parseRedcode('loop FOR missing+1\nDAT 0,0\nROF', { instructionSet: 'icws-94' });
  assert.equal(unknown.errors.length, 1);
  assert.ok(unknown.errors[0].includes('known EQU symbols'));

  const tooLarge = parseRedcode('loop FOR 5000\nDAT 0,0\nROF', { instructionSet: 'icws-94' });
  assert.equal(tooLarge.errors.length, 1);
  assert.ok(tooLarge.errors[0].includes('exceeds max'));
});

test('parser reports unmatched ROF and FOR with specific diagnostics', () => {
  const extraRof = parseRedcode('ROF', { instructionSet: 'icws-94' });
  assert.equal(extraRof.errors.length, 1);
  assert.ok(extraRof.errors[0].includes('ROF without matching FOR'));

  const missingRof = parseRedcode('idx FOR 2\nDAT 0,0', { instructionSet: 'icws-94' });
  assert.equal(missingRof.errors.length, 1);
  assert.ok(missingRof.errors[0].includes('FOR without matching ROF'));
});

test('END stops parsing of trailing source lines', () => {
  const parsed = parseRedcode('DAT 0, 0\nEND\nthis would otherwise fail', { instructionSet: 'icws-94' });
  const program = assembleProgram('end-stop', parsed, 128, { instructionSet: 'icws-94' });

  assert.equal(parsed.errors.length, 0);
  assert.equal(program.errors.length, 0);
  assert.equal(program.instructions.length, 1);
});

test('mixed-case label-only lines and opcode modifiers are accepted', () => {
  const parsed = parseRedcode('Start\n  mov.Ab #1, 2\nEND Start', { instructionSet: 'icws-94' });
  const program = assembleProgram('mixed-case', parsed, 128, { instructionSet: 'icws-94' });

  assert.equal(parsed.errors.length, 0);
  assert.equal(program.errors.length, 0);
  assert.equal(program.origin, 0);
  assert.equal(program.instructions[0].modifier, 'AB');
  assert.equal(program.instructions[0].appliedModifier, 'AB');
});

test('assembler applies ORG/END start-address directives with expressions', () => {
  const parsed = parseRedcode('base EQU 3\nORG base+2\nDAT 0,0\nEND', { instructionSet: 'icws-94' });
  const program = assembleProgram('origin', parsed, 128, { instructionSet: 'icws-94' });

  assert.equal(program.errors.length, 0);
  assert.equal(program.origin, 5);
});

test('cwg-84 mode legality matrix rejects invalid immediate address targets', () => {
  const parsed = parseRedcode('MOV #5, #0', { instructionSet: 'cwg-84' });
  const program = assembleProgram('invalid-cwg', parsed, 128, { instructionSet: 'cwg-84' });

  assert.ok(program.errors.length >= 1);
  assert.ok(program.errors.some((message) => message.includes('does not allow B-operand mode "#"')));
});

test('PIN parses in icws-94 and fails assembly with explicit p-space diagnostic', () => {
  const parsed = parseRedcode('PIN 7\nDAT 0,0', { instructionSet: 'icws-94' });
  const program = assembleProgram('pin', parsed, 128, { instructionSet: 'icws-94' });

  assert.equal(parsed.errors.length, 0);
  assert.equal(program.pin?.value, 7);
  assert.ok(program.errors.some((message) => message.includes('PIN/p-space execution is not supported')));
});

test('PIN remains rejected for cwg-84', () => {
  const parsed = parseRedcode('PIN 7', { instructionSet: 'cwg-84' });
  assert.equal(parsed.errors.length, 1);
  assert.ok(parsed.errors[0].includes('Pseudo-op "PIN" is not supported'));
});

function assembleIcws(source, coreSize = 8000) {
  const parsed = parseRedcode(source, { instructionSet: 'icws-94', predefined: { CORESIZE: coreSize } });
  return assembleProgram('test', parsed, coreSize, { instructionSet: 'icws-94' });
}

test('labels resolve to offsets from the instruction that uses them', () => {
  const program = assembleIcws('start MOV bomb, 5\nJMP start\nbomb DAT 0, 0\nEND start');
  assert.deepEqual(program.errors, []);
  assert.equal(program.instructions[0].a.value, 2);
  assert.equal(program.instructions[1].a.value, 7999);
});

test('EQU substitutes text and may refer to labels and later definitions', () => {
  const program = assembleIcws('x EQU 1+y\ny EQU 2\nhere EQU target\nDAT x*2, here\ntarget DAT 0, here');
  assert.deepEqual(program.errors, []);
  assert.equal(program.instructions[0].a.value, 5);
  assert.equal(program.instructions[0].b.value, 1);
  assert.equal(program.instructions[1].b.value, 0);
});

test('circular EQU definitions are reported', () => {
  assert.ok(assembleIcws('a EQU b\nb EQU a\nDAT a, 0').errors.some((entry) => entry.includes('Invalid/unknown')));
});

test('predefined symbols are available and wrap to the core size', () => {
  const program = assembleIcws('DAT CORESIZE/2, -1\nDAT CURLINE, 8001');
  assert.deepEqual(
    program.instructions.map((inst) => [inst.a.value, inst.b.value]),
    [[4000, 7999], [1, 1]]
  );
});

test('an unlabelled FOR does not capture an earlier label as its counter', () => {
  const program = assembleIcws('bomb DAT 0, 7\nFOR 2\nMOV bomb, 1\nROF');
  assert.deepEqual(program.errors, []);
  assert.deepEqual(program.instructions.slice(1).map((inst) => inst.a.value), [7999, 7998]);
});

test('nested FOR counts may use the outer counter, and &counter builds labels', () => {
  const program = assembleIcws('i FOR 3\nj FOR i\nDAT i, j\nROF\nROF\nk FOR 2\nx&k DAT x01, 0\nROF');
  assert.deepEqual(program.errors, []);
  assert.equal(program.instructions.length, 8);
  assert.equal(program.instructions[7].a.value, 7999);
});

test('nested FOR expansion is bounded', () => {
  const source = 'a FOR 1000\nb FOR 1000\nc FOR 1000\nDAT 0, 0\nROF\nROF\nROF';
  assert.ok(assembleIcws(source).errors.some((entry) => entry.includes('expands to more than')));
});

test('programs longer than half the core are rejected', () => {
  assert.ok(assembleIcws('FOR 20\nDAT 0, 0\nROF', 32).errors.some((entry) => entry.includes('the limit is 16')));
});

test('warriors see the same constants as in pMARS, with cycles counted per pair of turns', () => {
  const source = 'DAT MAXCYCLES/100, MAXPROCESSES\nDAT MAXLENGTH, MINDISTANCE\nDAT ROUNDS, WARRIORS';
  const { errors, match } = startMatch({ name: 'a', source }, { name: 'b', source }, RANKED_RULESET.settings);
  assert.deepEqual(errors, []);
  const start = match.warriors[0].queue.toArray()[0];
  const fields = [0, 1, 2].map((offset) => match.core[(start + offset) % 8000].instruction);
  assert.deepEqual(fields.map(({ a, b }) => [a.value, b.value]), [[800, 0], [100, 100], [1, 2]]);
});

/** Each instruction as `OPCODE mode+value mode+value`, with values shown from -coreSize/2. */
function listing(source) {
  const { errors, instructions } = assembleIcws(source);
  assert.deepEqual(errors, [], source);
  const field = ({ mode, value }) => mode + (value > 4000 ? value - 8000 : value);
  return instructions.map(({ opcode, a, b }) => `${opcode} ${field(a)} ${field(b)}`);
}

// The expected listings were checked against pMARS 0.9.5.
test('opcodes and labels need no space after them', () => {
  assert.deepEqual(listing('start:mov.i 0,1\njmp-1\nspl@start'), ['MOV $0 $1', 'JMP $-1 $0', 'SPL @-2 $0']);
});

test('a line may have several labels, and the last one before FOR is its counter', () => {
  assert.deepEqual(listing('one two: DAT one, two\nDAT one, two'), ['DAT $0 $0', 'DAT $-1 $-1']);
  assert.deepEqual(listing('here i FOR 2\nDAT i, here\nROF'), ['DAT $1 $0', 'DAT $2 $-1']);
  assert.deepEqual(listing('here i FOR 0\nROF\nDAT 0, here'), ['DAT $0 $0']);
});

test('EQU may hold an addressing mode, both operands, or whole lines', () => {
  assert.deepEqual(listing('gate EQU <5\npair EQU 1, @2\nMOV gate, gate\nMOV pair'), ['MOV <5 <5', 'MOV $1 @2']);
  assert.deepEqual(listing('bomb EQU DAT #1, #1\n EQU DAT $2, $2\nhere bomb\nJMP here'), [
    'DAT #1 #1',
    'DAT $2 $2',
    'JMP $-2 $0'
  ]);
  assert.deepEqual(listing('copy EQU MOV 1\ncopy, 2'), ['MOV $1 $2']);
  assert.deepEqual(listing('a b EQU 5\nDAT a, b'), ['DAT $5 $5']);
});

test('FOR counts may use CURLINE, earlier labels and comparisons', () => {
  assert.equal(listing('MOV 0, 1\nFOR 10-CURLINE\nDAT 0, 0\nROF').length, 10);
  assert.equal(listing('a DAT 0, 0\nb DAT 0, 0\nFOR b-a\nDAT 1, 1\nROF').length, 3);
  assert.deepEqual(listing('FOR CORESIZE==8192\nx EQU 1\nROF\nFOR CORESIZE==8000\nx EQU 2\nROF\nDAT 0, x'), ['DAT $0 $2']);
  assert.deepEqual(listing('i FOR 3\nDAT 0, i\nFOR i < 3\nDAT 1, i\nROF\nROF').length, 5);
});

test('comparisons and logic give 1 or 0, with the precedence pMARS uses', () => {
  assert.deepEqual(listing('DAT 1<2, 3>=4\nDAT !0, 2&&0\nDAT 0||3, 1+1==2\nDAT 1==1+1, (2!=2)'), [
    'DAT $1 $0',
    'DAT $1 $0',
    'DAT $1 $1',
    'DAT $0 $0'
  ]);
});

test('mistakes that look like labels are reported', () => {
  for (const source of ['MVO 0, 1', 'start MVO', '-5', 'x&i DAT 0, 0', 'm EQU m\nm', 'a DAT 0, 0\na EQU 1', 'EQU 5\nDAT 0, 0']) {
    assert.notDeepEqual(assembleIcws(`${source}\nMOV 0, 1`).errors, [], source);
  }
});

test('small sources that expand or substitute without end are rejected quickly', () => {
  const nested = `FOR 1000\n${'FOR 1\n'.repeat(14)}FOR 0\n${'x\n'.repeat(9700)}${'ROF\n'.repeat(16)}MOV 0, 1`;
  const doubling = Array.from({ length: 40 }, (_, i) => `e${i} EQU e${i + 1} e${i + 1}`).join('\n');
  const started = performance.now();
  assert.ok(assembleIcws(nested).errors.some((entry) => entry.includes('too complex')));
  assert.ok(assembleIcws(`${doubling}\ne40 EQU\nFOR e0\nROF\nMOV 0, 1`).errors.length > 0);
  const lines = Array.from({ length: 40 }, (_, i) => `e${i} EQU e${i + 1}\n EQU e${i + 1}`).join('\n');
  assert.ok(assembleIcws(`${lines}\ne0`).errors.length > 0);
  const operands = `big EQU ${'1+'.repeat(4000)}1\nFOR 1000\nDAT big, big\nROF`;
  assert.ok(assembleIcws(operands).errors.length > 0);
  assert.ok(performance.now() - started < 5000);
});
