# SPRINT 3 - SPEC_COMPLIANCE

## Sprint 2 Sanity Check Notes
- Modifier semantics and addressing side effects can expose latent parser/assembler ambiguities.
- We should freeze opcode runtime behavior before broadening macro support to reduce debugging variables.
- Assembler now materializes `appliedModifier` defaults for ICWS'94 and rejects opcode modifiers for `cwg-84`.
- Runtime now throws on malformed modifier state instead of silently continuing in normal compiled paths.

Goal: complete assembler/pseudo-op behavior needed for mainstream spec-era warrior sources.

## Tasks
- [ ] Validate and enforce ruleset-specific operand/mode legality matrix at assembly time.
- [ ] Complete expression handling parity for arithmetic used in warrior sources.
- [ ] Implement additional pseudo-op/macro support needed by common ICWS'94 warriors (e.g. `FOR`/`ROF`), or explicitly gate with clear errors.
- [ ] Implement/validate `ORG`, `END`, `EQU` behavior against both rulesets (including label references and precedence).
- [ ] Add parser acceptance tests for opcode modifiers and label-only lines across mixed-case input.
- [ ] Add robust diagnostics for unsupported directives/macros to avoid misleading "unknown opcode" errors.
- [ ] Add fixture tests from `docs/reference/warriors/` covering successful and expected-failure cases.

## Exit Criteria
- Known historical warriors in `docs/reference/warriors/` parse/assemble deterministically when their feature set is supported.
- Unsupported constructs fail with specific actionable diagnostics.
