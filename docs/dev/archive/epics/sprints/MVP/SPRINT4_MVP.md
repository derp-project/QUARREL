# SPRINT 4 - MVP

## Sprint 3 Sanity Check Notes
- Share URLs use a versioned base64url payload (`v=1`) with warriors, settings, and seed.
- URL hydration applies payload state on load with validation and clear diagnostics for decode failures.
- Replay controls now support play/pause/step/reset/seek/speed, all consuming precomputed `MatchTrace` frames.

Goal: dual-mode foundation with Postal-first execution path.

## Tasks
- [x] Freeze v1 shared contracts (`WarriorSubmission`, `MatchSpec`, `MatchResult`, `ReplayRef`, `LeaderboardEntry`)
- [x] Add frontend `ModeAdapter` abstraction with capability flags
- [x] Refactor existing UI actions to call adapter methods instead of direct local execution wiring
- [x] Add mode selector (`Local`, `Postal`, `Live`) with feature flags (`Postal` on, `Live` hidden/disabled)
- [x] Implement Local adapter as baseline contract reference implementation
- [x] Create Postal adapter scaffolding with placeholder methods and error-safe UI integration
- [x] Add contract validation helpers and schema tests for payload compatibility
- [x] Add parity tests ensuring identical replay/result shape across adapters for same local simulation input
- [x] Add architecture and trust-boundary notes for dual-mode execution in docs
