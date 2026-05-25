# SPRINT 5 - SPEC_COMPLIANCE

Goal: close the language/runtime gaps around ICWS'94 macro completeness and `PIN`/p-space support, with test-backed behavior contracts.

## Inputs
- `docs/dev/architecture/spec-compliance-matrix.md`
- `docs/dev/architecture/spec-compliance-deferred-items.md`
- `docs/reference/historical/specs/icws-94.html`
- `docs/reference/pmars/src/*` and `docs/reference/pmars/doc/*` (local reference behavior checks)

## Tasks
- [x] Extend `FOR` support from literal-only to expression-based repeat counts (`EQU` symbols and arithmetic expressions).
- [x] Add strict guardrails for macro expansion (max repeat count, nesting depth, deterministic error diagnostics).
- [x] Define parser/assembler behavior for `PIN` (accepted syntax, emitted intermediate representation, and failure modes).
- [x] Add minimum viable p-space runtime hooks required for `PIN`-dependent warriors (or explicitly compile-time reject unsupported execution paths with precise diagnostics).
- [x] Add tagged tests in `tests/specComplianceBuckets.test.js` for macro-expression and `PIN` behavior under `icws-94`.
- [x] Add focused behavior tests in parser/assembler/VM suites for new macro and p-space behavior.
- [x] Update `spec-compliance-matrix.md` row statuses and evidence for pseudo-op/macro coverage.
- [x] Update `spec-compliance-deferred-items.md` to remove or narrow items completed in this sprint.

## Exit Criteria
- At least one fixture warrior using expression-based `FOR` compiles under `icws-94`.
- `PIN` behavior is either supported end-to-end or rejected with deterministic, spec-documented diagnostics.
- Matrix row for `FOR`/`ROF` and pseudo-ops is no longer stale relative to implementation.
