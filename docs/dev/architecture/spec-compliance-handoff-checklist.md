# Spec Compliance Handoff Checklist

Use this checklist for any future parser/assembler/VM ruleset work.

## 1) Scope The Change
- Confirm target ruleset(s): `cwg-84`, `icws-94`, or both.
- Identify matrix row(s) impacted in `spec-compliance-matrix.md`.
- If behavior differs by ruleset, document expected divergence before coding.

## 2) Touch The Right Code Paths
- Instruction-set definition: `src/simulator/instructionSets.js`
- Parser/preprocess: `src/redcode-parser/parser.js`
- Assembler/symbol resolution: `src/redcode-parser/assembler.js`
- Runtime semantics: `src/mars-vm/addressing.js`, `src/mars-vm/opcodeHandlers.js`, `src/mars-vm/vm.js`
- Adapter contract flow (if needed): `src/modes/adapters/*`, `src/live/service.js`

## 3) Required Test Updates
- Add or update tagged coverage in `tests/specComplianceBuckets.test.js`.
- Add behavior-specific tests in existing suites:
  - `tests/redcodeAssemblerCompliance.test.js`
  - `tests/marsVmAddressing.test.js`
  - `tests/marsVmOpcodes.test.js`
  - `tests/marsVmModifiers.test.js`
  - `tests/instructionSets.test.js`
- If runtime behavior changes materially, update `tests/goldenTraces.test.js` fixtures.
- If contract payloads can change, re-run parity in `tests/parity.test.js`.

## 4) Required Doc Updates
- Update `spec-compliance-matrix.md` row statuses/evidence.
- Update `spec-compliance-deferred-items.md` if scope changed.
- Update onboarding/doc indexes when adding new compliance entry points.

## 5) Verification Gate
1. Run `npm test`.
2. Confirm no accidental writes to committed live data paths.
3. Confirm changed matrix rows have matching CI-visible tests.
