# SPRINT 1 - MVP

Goal: local match runner in browser with two warriors and visual feedback.

## Tasks
- [x] Establish simulator module boundaries (`parser`, `assembler`, `vm`, `trace`)
- [x] Define core domain types for instructions, addressing modes, processes, and match settings
- [x] Implement a minimal Redcode parser for a supported opcode subset
- [x] Implement assembler pass for labels, constants, and operand validation
- [x] Implement deterministic VM loop with cycle limit and process limit
- [x] Implement `runMatch(warriorA, warriorB, settings, seed) -> MatchTrace`
- [x] Add step/run/pause/reset controls in the UI
- [x] Add memory visualization (grid or ring) driven by `MatchTrace`
- [x] Add basic results panel (winner, reason, cycle count)
- [x] Add smoke tests for parser + VM determinism

