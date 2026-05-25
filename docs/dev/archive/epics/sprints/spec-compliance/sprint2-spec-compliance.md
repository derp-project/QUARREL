# SPRINT 2 - SPEC_COMPLIANCE

## Sprint 1 Sanity Check Notes
- Addressing correctness is a prerequisite for opcode correctness; modifier work must use finalized addressing primitives.
- Trace write recording now includes addressing side effects and opcode writes, which may change replay snapshots while improving fidelity.
- `cwg-84` now gates unsupported advanced modes (`*`, `{`, `}`, `<`, `>`) at parse/assemble time.

Goal: implement opcode modifier semantics and default-modifier behavior for ICWS'94 while preserving CWG '84 behavior.

## Tasks
- [X] Extend instruction model to preserve normalized modifier and applied/defaulted modifier.
- [X] Implement default-modifier selection rules per opcode/mode combination for ICWS'94.
- [X] Implement modifier-driven operand selection/writeback behavior for `MOV`, `CMP/SEQ`, `SNE`, `SLT`.
- [X] Implement modifier-driven arithmetic behavior for `ADD`, `SUB`, `MUL`, `DIV`, `MOD`.
- [X] Implement control-flow semantics with modifier awareness for `JMZ`, `JMN`, `DJN`.
- [X] Keep CWG '84 behavior isolated (`JMZ`, `DJZ`, `CMP`, one-operand `JMP`) and test-locked.
- [X] Add tests for each opcode across representative modifiers (`.A/.B/.AB/.BA/.F/.X/.I` where applicable).
- [X] Add explicit invalid-combination tests and compiler diagnostics.

## Exit Criteria
- ICWS'94 modifier behavior matches documented expectations for covered opcodes.
- CWG '84 legacy behavior still passes dedicated compatibility tests.
- No silent fallback to `NOP` for malformed compiled instructions in normal execution paths.
