# Spec Compliance Deferred Items

Purpose: record intentional gaps so they are visible and not mistaken for regressions.

## Deferred Features

| Item | Current State | Operational Impact | Why Deferred |
| --- | --- | --- | --- |
| ICWS pseudo-op `PIN` and p-space workflows | `PIN` parses in `icws-94`, then assembly rejects due unsupported p-space runtime | Warriors depending on pinning/p-space metadata still fail assembly, but now with deterministic diagnostics and captured `PIN` metadata. | Full p-space execution model remains out of current simulator/runtime scope; tracked under `docs/dev/epic-icws94-ext.md`. |
| Full macro-language parity beyond `FOR` expression expansion | Partially supported (`FOR` expression counts with known `EQU` symbols + guardrails) | Warriors relying on richer macro evaluation semantics may still fail preprocess/assembly. | Current implementation intentionally limits complexity (repeat caps and nesting bounds) pending broader macro spec pass. |
| Broader pMARS profile coverage (`94x`, etc.) | `94nop` baseline is implemented; additional profiles are pending | Users have one non-default profile path today, but not the full profile catalog. | Additional profiles require explicit behavior contracts per profile and supporting tests/docs. |
| Several labels on one line, and `EQU` values that include an addressing mode | Rejected with an error | Some published warriors need small edits to assemble. | Found while comparing against pMARS warriors; not needed for the baseline. |
| `;assert` and `;redcode` directives | Treated as comments | A warrior written for an 8000-cell core runs in any core without a warning. | No contract yet for reporting them. |

## Near-Term Rule

When adding a deferred item to active scope:
1. Add/modify the matrix row in `spec-compliance-matrix.md`.
2. Add at least one tagged bucket test and one behavior test.
3. Revisit and update this deferred-items table in the same PR.
