# Known Limitations And Future Work

Audience: players, admins, and developers.
Purpose: centralize mode-specific constraints and planned improvements.

Status date: 2026-05-24.

## Postal Mode

### Current Limitations
- Uses temporary token-based browser auth configuration during alpha.
- Queue latency depends on GitHub Actions schedule, dispatch load, and repository permissions.
- UI does not yet deep-link workflow logs, run traces, or artifact pagination.
- Replay/leaderboard retrieval is eventually consistent, not immediate.

### Planned Work
- Replace temporary token flow with OAuth/GitHub App strategy.
- Add richer in-UI status telemetry for match queue and replay availability.
- Introduce explicit correlation surfaces for submitted warriors, match ids, and adjudication outcomes.
- Add tighter anti-tamper verification UX messaging around replay hash/provenance checks.

## Live Alpha Mode

### Current Limitations
- Disabled by default behind local feature flag.
- File-backed datastore (`live-data/db.json`) is not production-grade.
- AuthN/AuthZ and strict rate-limit defenses are incomplete.
- CORS is permissive for alpha testing.

### Planned Work
- Replace file datastore with durable multi-user backend.
- Add strong auth and operator-level abuse controls.
- Add production-safe job processing and observability standards.
- Harden deployment defaults and provide immutable config baselines.

## Documentation Follow-Ups
- Re-run docs QA after Postal auth migration lands.
- Update user/admin onboarding once Live mode exits alpha gate.
- Keep `docs/dev/product/system-status.md` and `docs/dev/product/feature-coverage-matrix.md` synchronized with implementation changes.
