# SPRINT 6 - MVP

Goal: Postal mode polish, scale controls, and onboarding quality.

## Sprint 5 Sanity Check Notes
- Postal adapter now supports submit/queue/status/replay/leaderboard calls against GitHub APIs with localStorage-based config.
- GitHub Actions workflows for warrior validation and queued match execution are in place, including result commits.
- Postal UI controls exist for config + operational actions, but OAuth login wiring and richer workflow-log UX are still pending polish.
- Replay payload generation currently stores full trace JSON; durability/index strategy is next to manage scale and retention.

## Tasks
- [x] Add match scheduling policy (sampled pairings vs full round-robin) with tunable budget
- [x] Add queue/throughput guardrails for Actions concurrency and cost control
- [ ] Add replay durability strategy (artifact mirroring/indexing + retention policy docs)
- [ ] Add postal lifecycle timeline UI (`submitted -> queued -> running -> completed/failed`)
- [ ] Add first-run guided flow for connect GitHub, submit warrior, request match, view replay
- [ ] Add structured diagnostics panel for CI logs and validation errors
- [ ] Add anti-abuse constraints (warrior size limits, submission frequency caps)
- [ ] Add seasonal ladder snapshot/versioning strategy
- [ ] Add observability notes (latency, failure rates, queue depth proxies) for Postal mode
- [ ] Add regression tests for payload compatibility and replay integrity hashes
