# EPIC - SPEC_COMPLIANCE

Goal: bring QUARREL's Redcode parser/assembler/VM behavior into explicit, test-backed compliance for two selectable standards:
- `cwg-84` (Core War Guidelines 1984 baseline)
- `icws-94` (ICWS '94 draft extended standard)

## Why This Epic Exists
- We now support instruction-set selection and parse more real-world warrior syntax (including examples like `phoenix.red`).
- Runtime behavior is still only partially compliant for advanced addressing and modifier semantics.
- We need conformance by construction: ruleset-specific execution behavior, known differences documented, and regression coverage from historical examples.

## Sprints and Their Goals

SPEC_COMPLIANCE 1: Addressing + Effective Address Engine
- Implement full operand evaluation for supported addressing modes with side effects.
- Make operand evaluation reusable and ruleset-aware.
- Lock behavior with focused VM tests.

SPEC_COMPLIANCE 2: Modifier-Driven Opcode Semantics
- Execute opcode modifiers (`.A`, `.B`, `.AB`, `.BA`, `.F`, `.X`, `.I`) correctly for ICWS'94.
- Preserve CWG '84 semantics where they intentionally differ.
- Make defaults explicit when modifier omitted.

SPEC_COMPLIANCE 3: Assembler/Directive Completeness
- Close remaining parser/assembler gaps for common warrior sources and pseudo-op behavior.
- Add macro/pseudo-op features required for mainstream ICWS'94 warriors.
- Validate labels/constants/expressions against standard expectations.

SPEC_COMPLIANCE 4: Conformance Harness + Documentation
- Build a corpus-driven conformance suite (historical warriors + targeted fixtures).
- Add pass/fail matrix by spec and feature area.
- Document intentionally unsupported features (if any) and migration notes.
