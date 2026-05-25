# SPRINT 1 - SPEC_COMPLIANCE

Goal: correct and complete operand addressing behavior so VM execution uses spec-faithful effective addresses and side effects.

## Tasks
- [ ] Refactor `src/mars-vm/addressing.js` into ruleset-aware operand resolution primitives (read path, write target path, side-effect path).
- [ ] Implement true indirect resolution for `@` and `*` (A/B-field indirection selection).
- [ ] Implement predecrement modes (`<`, `{`) with correct pre-evaluation writes.
- [ ] Implement postincrement modes (`>`, `}`) with correct post-evaluation writes.
- [ ] Ensure operand-evaluation side effects are captured in trace `writes` for replay fidelity.
- [ ] Add ruleset gating so unsupported modes in `cwg-84` are rejected at parse/assemble time or mapped intentionally.
- [ ] Add VM tests for each addressing mode with both operand positions (A and B).
- [ ] Add regression tests for multi-side-effect instructions (both operands using side-effecting modes).
- [ ] Verify no behavior regressions in existing Local/Postal/Live parity tests.

## Exit Criteria
- Addressing-mode fixtures demonstrate expected effective targets and side effects.
- Existing simulator tests pass.
- New addressing tests cover all supported modes and both specs.
