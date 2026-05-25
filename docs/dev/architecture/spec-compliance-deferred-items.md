# Spec Compliance Deferred Items

Purpose: record intentional gaps so they are visible and not mistaken for regressions.

## Deferred Features

| Item | Current State | Operational Impact | Why Deferred |
| --- | --- | --- | --- |
| ICWS pseudo-op `PIN` and p-space workflows | Not supported in parser/assembler | Warriors depending on pinning/p-space metadata will fail assembly with explicit diagnostics. | Out of Sprint 1-4 scope; requires additional runtime model and storage semantics. |
| `FOR` repeat expressions beyond integer literals | Partially supported (`FOR <int>` only) | Warriors using symbolic or expression-based repeat counts are rejected. | Kept intentionally narrow to avoid implicit macro-language complexity before full macro spec pass. |
| Full pMARS config variants (`94nop`, `94x`, etc.) as selectable profiles | Not exposed as runtime ruleset profiles | Users cannot select these profile-specific behavior bundles in UI/API yet. | Requires config/versioning design that should be handled as a dedicated feature epic. |
| Seed-driven warrior placement/randomization | Seed accepted, placement currently deterministic and fixed-half-core | Seed does not currently alter start offsets; reproducibility exists, randomness profile does not. | Current product favors deterministic replay stability; randomized starts need explicit product decision and migration plan. |

## Near-Term Rule

When adding a deferred item to active scope:
1. Add/modify the matrix row in `spec-compliance-matrix.md`.
2. Add at least one tagged bucket test and one behavior test.
3. Revisit and update this deferred-items table in the same PR.
