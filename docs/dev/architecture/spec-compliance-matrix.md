# Spec Compliance Matrix

Purpose: answer "is feature X compliant in spec Y?" from a single page.

Status legend:
- `supported`: covered by implementation and CI tests.
- `partial`: implemented with known limits (see deferred items).
- `not_supported`: intentionally out of scope for now.
- `n/a`: feature does not apply to that spec.

| Feature Area | CWG '84 (`cwg-84`) | ICWS '94 (`icws-94`) | Primary Evidence | Notes |
| --- | --- | --- | --- | --- |
| Parser: opcode set + aliases | `supported` | `supported` | `tests/instructionSets.test.js`, `tests/specComplianceBuckets.test.js` | Alias mapping: `DJN` -> `DJZ` in `cwg-84`, `DJZ` -> `DJN` in `icws-94`. |
| Parser: addressing-mode validation | `supported` | `supported` | `tests/instructionSets.test.js`, `tests/specComplianceBuckets.test.js`, `tests/marsVmAddressing.test.js` | `cwg-84` allows `#`, `$`, `@`; `icws-94` allows all eight standard modes. |
| Parser: macros/pseudo-ops (`FOR`/`ROF`, `PIN`) | `not_supported` | `partial` | `tests/redcodeAssemblerCompliance.test.js`, `tests/specComplianceBuckets.test.js` | `FOR`/`ROF` supports repeat counts using `EQU` names, earlier labels, `CURLINE` and comparisons, with guardrails, in `icws-94`; `PIN` is parsed but currently rejected at assembly due missing p-space runtime support. `LDP` and `STP` are unknown opcodes. |
| Assembler: expressions + symbol resolution | `supported` | `supported` | `tests/redcodeAssemblerCompliance.test.js`, `tests/specComplianceBuckets.test.js` | `EQU` is textual, so it may hold an addressing mode, both operands or several lines. Lines may have several labels. |
| Assembler: operand legality and one-operand mapping | `supported` | `supported` | `tests/instructionSets.test.js`, `tests/redcodeAssemblerCompliance.test.js`, `tests/specComplianceBuckets.test.js` | Includes spec-specific one-operand targets (for example `JMP`). |
| Directives: `EQU`, `ORG`, `END` | `supported` | `supported` | `tests/redcodeAssemblerCompliance.test.js`, `tests/specComplianceBuckets.test.js` | `END` terminates assembly pass; trailing source is ignored. |
| Addressing engine: effective address + side effects | `supported` | `supported` | `tests/marsVmAddressing.test.js` | Pre/post increment/decrement behaviors are tested in VM-level cases. |
| Opcode semantics (non-modifier behavior) | `supported` | `supported` | `tests/pmarsConformance.test.js` (`icws-94`), `tests/marsVmOpcodes.test.js`, `tests/specComplianceBuckets.test.js` | Includes process creation/termination and control-flow behavior. |
| Modifier semantics (`.A/.B/.AB/.BA/.F/.X/.I`) | `n/a` | `supported` | `tests/marsVmModifiers.test.js`, `tests/instructionSets.test.js`, `tests/specComplianceBuckets.test.js` | `cwg-84` rejects modifiers by design. |
| Compatibility profiles (`default`, `94nop`) | `supported` | `supported` | `tests/instructionProfiles.test.js`, `tests/parity.test.js` | `94nop` means '94, no p-space, as in pMARS; it rejects `LDP` and `STP` but allows `NOP`. `cwg-84` uses `default` only. |
| Start policy (`deterministic-fixed`, `seeded-randomized`) | `supported` | `supported` | `tests/battlefieldPolicy.test.js`, `tests/parity.test.js` | Seed influences initial placement only when `startPolicy` is `seeded-randomized`. |
| Golden conformance traces (strategy archetypes) | `n/a` | `supported` | `tests/goldenTraces.test.js`, `tests/fixtures/golden-traces/*.json` | Includes default `icws-94` archetypes and a non-default `94nop` baseline fixture. |
| Match results fit the v1 contracts | `supported` | `supported` | `tests/parity.test.js` | Checks contract shapes under both instruction sets, using sample payloads rather than the adapters. |

Related docs:
- `docs/dev/architecture/spec-compliance-deferred-items.md`
- `docs/dev/architecture/spec-compliance-handoff-checklist.md`
