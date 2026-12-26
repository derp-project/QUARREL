# Known Limitations And Future Work

Audience: players, admins, and developers.
Purpose: centralize mode-specific constraints and planned improvements.

Status date: 2026-12-26.

## Postal Mode

### Current Limitations
See [system status](../../product/system-status.md#postal-known-limits).

### Planned Work
- Trial run on the real repository.
- Links that open a specific battle, so replies can point to them.
- A tool to replay the whole hill after a simulator change.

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
- Update user/admin onboarding once Live mode exits alpha gate.
- Keep `docs/dev/product/system-status.md` and `docs/dev/product/feature-coverage-matrix.md` synchronized with implementation changes.
