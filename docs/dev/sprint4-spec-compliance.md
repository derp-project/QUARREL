# SPRINT 4 - SPEC_COMPLIANCE

## Sprint 3 Sanity Check Notes
- At this stage, most remaining risk should be behavioral drift, not missing syntax.
- We should resist adding new features without expanding the conformance matrix in the same PR.
- Parser now expands ICWS'94 `FOR`/`ROF` macros (integer-literal repeat counts) and emits explicit diagnostics for unmatched or unsupported macro usage.
- Assembler now enforces CWG'84 operand-mode legality checks and applies `END` as an assembly terminator.
- Historical fixture coverage now includes successful `phoenix.red`, `silkwarrior13.red`, `timescape.red` and expected-failure macro gating under `cwg-84`.

Goal: establish a durable conformance harness and documentation baseline for both specs.

## Tasks
- [x] Create a spec compliance matrix doc keyed by feature area (`parser`, `assembler`, `addressing`, `opcode semantics`, `directives`, `modifiers`).
- [x] Add test buckets tagged by ruleset (`cwg-84`, `icws-94`) and by behavior category.
- [x] Add golden trace fixtures for representative warriors (including one per major strategy archetype).
- [x] Add parity checks to ensure Local/Live/Postal execution remains contract-compatible under both instruction sets.
- [x] Document intentional non-goals or deferred items with rationale and operational impact.
- [x] Update onboarding/docs map to point to conformance matrix and test entry points.
- [x] Add a handoff checklist for future spec work (where to edit + what tests must be touched).

## Exit Criteria
- Team can answer "is feature X compliant in spec Y?" from one matrix.
- CI-visible test coverage exists for every matrix row marked "supported".
