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

SPEC_COMPLIANCE 5: Macro + P-Space Foundations
- Expand ICWS'94 macro handling beyond integer-literal `FOR` counts (symbols/expressions with explicit bounds).
- Define and implement `PIN` parsing/assembly behavior and minimum viable p-space runtime model.
- Add compliance tests and matrix updates for all newly supported macro/pseudo-op behavior.

SPEC_COMPLIANCE 6: Profile Modes + Start Policy
- Introduce selectable compatibility profiles (for example `94nop`/`94x`) with explicit feature flags and docs.
- Decide and implement deterministic versus randomized start-position policy (including seeded behavior if enabled).
- Extend parity and golden baselines to cover profile/ruleset combinations with clear migration notes.

## Current Compliance Backlog (Post Sprint 4)
- `PIN`/p-space behavior is intentionally unsupported today.
- Full p-space execution behavior remains out of scope (parser/assembler diagnostics exist; runtime model pending).
- Macro system supports expression-based `FOR` counts with guardrails; broader macro parity is still pending.
- `94nop` profile is now available; broader pMARS profile coverage (for example `94x`) remains pending.
