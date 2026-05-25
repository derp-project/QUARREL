# SPRINT 6 - SPEC_COMPLIANCE

Goal: add explicit compatibility profiles and finalize start-position/seed policy so conformance behavior is intentional and documented.

## Inputs
- `docs/dev/architecture/spec-compliance-matrix.md`
- `docs/dev/architecture/spec-compliance-deferred-items.md`
- `docs/reference/pmars/config/*.opt`
- `docs/reference/historical/specs/cwg-84.txt`
- `docs/reference/historical/specs/icws-94.html`

## Tasks
- [x] Define profile contract for ruleset/profile selection (base instruction set plus profile ID).
- [x] Implement profile-aware configuration in instruction-set/runtime selection path.
- [x] Add at least one profile-mode baseline (`94nop` or `94x`) with explicit documented differences from base `icws-94`.
- [x] Decide seeded placement policy (`deterministic-fixed` vs `seeded-randomized`) and encode as explicit setting/contract field.
- [x] Implement placement behavior accordingly and keep replay determinism guarantees explicit.
- [x] Expand parity tests to cover profile-aware Local/Postal/Live compatibility contracts.
- [x] Add or refresh golden traces for at least one non-default profile.
- [x] Update matrix rows and deferred-items doc to reflect completed profile/seed policy work.

## Exit Criteria
- A developer can select profile behavior intentionally and observe documented, test-backed differences.
- Seed behavior is no longer ambiguous; docs/tests clearly state what changes with seed and what stays fixed.
- Profile + ruleset combinations used in production paths have CI-visible parity coverage.
