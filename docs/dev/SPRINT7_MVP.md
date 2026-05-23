# SPRINT 7 - MVP

Goal: Live mode alpha behind feature flag, preserving parity with Postal mode.

## Sprint 6 Sanity Check Notes
- Fill after Sprint 6 completion: launch readiness of Postal mode and minimum Live alpha scope.

## Tasks
- [ ] Stand up minimal Live API surface implementing the shared contracts
- [ ] Add server-side authoritative worker path using deterministic simulator package
- [ ] Add datastore schema for warriors, matches, ratings, and replay references
- [ ] Add queue/job execution pipeline with retry and idempotency semantics
- [ ] Add Live adapter implementation in frontend with same UX primitives as Postal mode
- [ ] Add feature flag control for exposing Live mode to alpha testers only
- [ ] Add parity test harness comparing Postal vs Live result/replay contract conformance
- [ ] Add operational security baseline (rate limits, payload validation, runner isolation)
- [ ] Add deployment notes for `apache/nginx` edge + app backend topology
- [ ] Add alpha feedback loop and rollback plan
