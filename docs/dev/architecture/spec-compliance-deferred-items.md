# Spec Compliance Deferred Items

Purpose: record intentional gaps so they are visible and not mistaken for regressions.

## Deferred Features

| Item | Current State | Operational Impact | Why Deferred |
| --- | --- | --- | --- |
| ICWS pseudo-op `PIN` and p-space workflows | `PIN` parses in `icws-94`, then assembly rejects due unsupported p-space runtime | Warriors that use `PIN` fail assembly with a clear message. `LDP` and `STP` are rejected as unknown opcodes. | Full p-space execution model remains out of current simulator/runtime scope; tracked under `docs/dev/epic-icws94-ext.md`. |
| Full macro-language parity beyond `FOR` expansion | Partially supported: nested `FOR` blocks, `&counter` labels, and repeat counts using known `EQU` symbols and predefined constants, with guardrails | Warriors relying on richer macro evaluation semantics may still fail preprocess/assembly. | Current implementation intentionally limits complexity (repeat caps and nesting bounds) pending broader macro spec pass. |
| Broader pMARS profile coverage (`94x`, etc.) | `94nop` baseline is implemented; additional profiles are pending | Users have one non-default profile path today, but not the full profile catalog. | Additional profiles require explicit behavior contracts per profile and supporting tests/docs. |
| Several labels on one line, and `EQU` values that include an addressing mode | Rejected with an error | Some published warriors need small edits to assemble. | Found while comparing against pMARS warriors; not needed for the baseline. |
| `;assert` and `;redcode` directives | Treated as comments | A warrior written for an 8000-cell core runs in any core without a warning. | No contract yet for reporting them. |

## Near-Term Rule

When adding a deferred item to active scope:
1. Add/modify the matrix row in `spec-compliance-matrix.md`.
2. Add at least one tagged bucket test and one behavior test.
3. Revisit and update this deferred-items table in the same PR.
