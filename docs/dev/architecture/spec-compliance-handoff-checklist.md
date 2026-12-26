# Spec Compliance Handoff Checklist

Use this checklist for any future parser/assembler/VM ruleset work.

## 1) Scope The Change
- Confirm target ruleset(s): `cwg-84`, `icws-94`, or both.
- Identify matrix row(s) impacted in `spec-compliance-matrix.md`.
- If behavior differs by ruleset, document expected divergence before coding.

## 2) Touch The Right Code Paths
- Instruction-set definition: `src/simulator/instructionSets.js`
- Parser/preprocess: `src/redcode-parser/parser.js`, `src/redcode-parser/preprocess.js`
- Assembler/symbol resolution: `src/redcode-parser/assembler.js`, `src/redcode-parser/expression.js`
- Runtime semantics: `src/mars-vm/addressing.js`, `src/mars-vm/opcodeHandlers.js`, `src/mars-vm/scheduler.js`, `src/mars-vm/vm.js`
- New instruction set, profile or start policy: also `src/contracts/v1/validators.js` and `getSettings()` in `src/main.js`
- Ranked play: `src/simulator/rulesets.js`, `src/ranked/hill.js`, `src/live/service.js`
- If an existing match could end differently, bump `SIMULATOR_VERSION` in `src/simulator/types.js`

## 3) Required Test Updates
- Add or update tagged coverage in `tests/specComplianceBuckets.test.js`.
- Add behavior-specific tests in existing suites:
  - `tests/redcodeAssemblerCompliance.test.js`
  - `tests/marsVmAddressing.test.js`
  - `tests/marsVmOpcodes.test.js`
  - `tests/marsVmModifiers.test.js`
  - `tests/instructionSets.test.js`
- `tests/pmarsConformance.test.js` must pass unchanged. If it fails, fix the simulator, not the fixture.
- If a trace was meant to change, rewrite the golden fixtures with `UPDATE_GOLDEN=1 npm test -- tests/goldenTraces.test.js`.
- If contract payloads can change, check `tests/contracts.test.js` and `tests/parity.test.js`.

## 4) Required Doc Updates
- Update `spec-compliance-matrix.md` row statuses/evidence.
- Update `spec-compliance-deferred-items.md` if scope changed.
- Update onboarding/doc indexes when adding new compliance entry points.

## 5) Verification Gate
1. Run `npm test`.
2. Run `git status --short` and confirm `live-data/` is unchanged.
3. Confirm changed matrix rows have matching CI-visible tests.
