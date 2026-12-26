# EPIC - ICWS94_EXT

Goal: implement a separate, opt-in extension mode for pMARS-style ICWS'94 extensions (post-0.8 lineage), without destabilizing baseline `cwg-84` and `icws-94` compliance paths.

## Why This Epic Exists
- We intentionally deferred full p-space execution from `SPEC_COMPLIANCE`.
- `PIN` is parsed, then rejected at assembly; `LDP` and `STP` are not recognized at all.
- Extension behavior should be versioned and test-gated as a distinct mode, not blended into baseline rulesets.

## Scope

### In Scope
- Define a new extension profile family (for example `icws94-ext` or `icws-94` + explicit extension profile IDs).
- Implement p-space runtime model and lifecycle semantics required by extension warriors.
- Implement extension pseudo-op/directive and opcode behavior needed for practical pMARS-compatible workflows.
- Add explicit contracts/docs for extension-specific settings, replay metadata, and compatibility notes.
- Add conformance and parity tests for extension mode paths.

### Out Of Scope (For Initial Phase)
- Full clone-level parity with every historical simulator quirk.
- UI/editor ergonomics beyond minimum settings/config entry points.
- Strategy/tutorial content for extension-only features.

## Proposed Sprint Breakdown

ICWS94_EXT 1: Extension Contract + Profile Surface
- Define extension mode/profile IDs and setting schema.
- Add validation and adapter plumbing for extension settings.
- Publish compatibility matrix rows for extension surface area.

ICWS94_EXT 2: P-Space Core Runtime
- Add p-space memory model and per-warrior state handling.
- Implement deterministic execution semantics and replay recording fields.
- Add focused VM tests for p-space reads/writes and lifecycle behavior.

ICWS94_EXT 3: Pseudo-ops/Opcodes For Practical Compatibility
- Promote currently deferred `PIN` flow from diagnostics-only to executable semantics.
- Implement required extension instructions/directives based on chosen compatibility target.
- Add corpus tests using local references in `docs/reference/pmars/`.

ICWS94_EXT 4: Conformance + Parity Hardening
- Add golden traces for extension warriors.
- Extend contract and replay checks for extension profile cases.
- Finalize documentation: non-goals, known deltas, migration/handoff checklist.

## Quality Gates
- Every extension matrix row marked `supported` must map to CI-visible tests.
- Baseline `cwg-84` and `icws-94` tests must remain green with extension mode disabled.
- Extension behavior must be deterministic under fixed seed/settings.

## Dependencies And Inputs
- `docs/dev/architecture/spec-compliance-matrix.md`
- `docs/dev/architecture/spec-compliance-deferred-items.md`
- the ICWS '94 draft, linked from `docs/reference/index.md`
- `docs/reference/pmars/src/*`, `docs/reference/pmars/doc/*`, `docs/reference/pmars/config/*`. Git ignores this folder, so unpack the pMARS source there first; `docs/reference/index.md` links to it.

## Exit Definition
- Team can clearly answer: "is this behavior baseline ICWS'94 or extension-mode only?"
- Extension warriors using p-space features execute through authoritative runtime paths with documented, test-backed semantics.
