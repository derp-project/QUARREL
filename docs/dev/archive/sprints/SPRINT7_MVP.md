# SPRINT 7 - MVP

Goal: Live mode alpha behind feature flag, preserving parity with Postal mode.

## Sprint 6 Sanity Check Notes
- Postal mode now has lifecycle UI guidance, structured diagnostics, and adapter-backed queue/status/replay flows.
- Queue/scheduling/anti-abuse controls are policy-driven via `ladder/policy.json` and enforced in postal scripts/adapter.
- Replay durability includes canonical replay index + artifact mirroring + retention docs; seasonal ladder snapshots are automated.
- OAuth login UX is still not wired; current Postal config uses manual token/repo inputs for MVP operations.

## Tasks
- [x] Stand up minimal Live API surface implementing the shared contracts
- [x] Add server-side authoritative worker path using deterministic simulator package
- [x] Add datastore schema for warriors, matches, ratings, and replay references
- [x] Add queue/job execution pipeline with retry and idempotency semantics
- [x] Add Live adapter implementation in frontend with same UX primitives as Postal mode
- [x] Add feature flag control for exposing Live mode to alpha testers only
- [x] Add parity test harness comparing Postal vs Live result/replay contract conformance
- [x] Add operational security baseline (rate limits, payload validation, runner isolation)
- [x] Add deployment notes for `apache/nginx` edge + app backend topology
- [x] Add alpha feedback loop and rollback plan
