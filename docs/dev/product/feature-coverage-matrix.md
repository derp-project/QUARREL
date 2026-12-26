# Feature Coverage Matrix

Audience: documentation maintainers and sprint planners.
Purpose: canonical map of implemented product features to source files, tests, and current docs coverage.

Coverage statuses:
- Covered: enough for current alpha usage.
- Partial: documented, but missing setup, troubleshooting, limits, or audience routing.
- Gap: little or no direct documentation.

| Feature | Source of truth | Tests | Current docs | Coverage | Notes |
| --- | --- | --- | --- | --- | --- |
| Local deterministic duel | `src/main.js`, `src/modes/adapters/localAdapter.js`, `src/mars-vm/*` | `tests/smoke.test.js`, `tests/parity.test.js`, `tests/modeAdapters.test.js` | `README.md`, `docs/user/local-play.md`, `docs/index.md` | Covered | Primary player route is via `docs/user/index.md`. |
| Redcode parsing and assembly | `src/redcode-parser/*`, `src/mars-vm/vm.js` | `tests/pmarsConformance.test.js`, `tests/redcodeAssemblerCompliance.test.js`, `tests/smoke.test.js` | `docs/dev/architecture/dual-mode-architecture.md`, `docs/reference/index.md` | Partial | Add a focused Redcode primer in a future docs cycle. |
| Core map and close-up | `src/quarrel-ui/coreMap.js`, `src/main.js` | `tests/coreMap.test.js` | `docs/user/local-play.md` | Covered | Colors show ownership and recent activity. |
| Warrior library | `src/quarrel-ui/warriorLibrary.js`, `src/main.js` | `tests/library.test.js` | `docs/user/warrior-library-sharing.md` | Covered | Includes built-ins, duplicate/edit, save, rename, delete, import, export. |
| Share links | `src/quarrel-ui/share.js`, `src/main.js` | `tests/share.test.js` | `docs/user/warrior-library-sharing.md` | Covered | Includes privacy note about source embedded in URLs. |
| Postal browser adapter | `src/modes/adapters/postalAdapter.js`, `src/main.js` | `tests/postalAdapter.test.js` | `docs/dev/architecture/postal-adapter-config.md`, `docs/user/postal-playtest.md`, `docs/dev/product/config-reference.md`, `docs/dev/docs-program/roadmap/known-limitations-future-work.md` | Covered | Must be updated when auth strategy migration lands. |
| Postal validation | `scripts/postal/validate-warriors.mjs`, `ladder/policy.json`, `.github/workflows/postal-validate-warriors.yml` | `tests/policy.test.js`, `tests/contracts.test.js` | `docs/admin/setup/github-ops-bootstrap.md`, `docs/dev/product/config-reference.md`, `docs/admin/operations/troubleshooting.md` | Covered | Common validation and policy failures are documented. |
| Postal scheduling and adjudication | `scripts/postal/schedule-matches.mjs`, `scripts/postal/run-matches.mjs`, `.github/workflows/postal-run-matches.yml` | `tests/postalPipeline.test.js`, `tests/replayIntegrity.test.js`, `tests/replayIndex.test.js`, `tests/parity.test.js` | Admin Postal docs, `docs/admin/operations/playtest-checklist.md` | Covered | Operator run sheet added in Sprint 2. |
| Replay durability and index | `scripts/postal/lib/replay-index.mjs`, `scripts/postal/lib/replay-integrity.mjs`, `src/replay/replay.js`, `src/mars-vm/player.js`, `replays/index.json` | `tests/replayIndex.test.js`, `tests/replayIntegrity.test.js` | `docs/admin/operations/replay-durability.md`, `docs/user/postal-playtest.md` | Covered | User-facing replay lookup notes now included in Postal troubleshooting. |
| Leaderboard and seasons | `ladder/current.json`, `scripts/postal/snapshot-season.mjs`, `src/live/service.js` | `tests/liveService.test.js` | `docs/admin/operations/seasonal-versioning.md`, `docs/dev/product/system-status.md` | Covered | Known limits/status page added. |
| v1 contracts | `src/contracts/v1/validators.js` | `tests/contracts.test.js` | `docs/dev/architecture/contracts-v1.md` | Covered | Keep frozen-contract status clear when versions change. |
| Live alpha API | `src/live/server.js`, `src/live/service.js`, `src/live/datastore.js` | `tests/liveService.test.js` | `docs/admin/setup/live-deployment.md`, `docs/admin/security/live-security-baseline.md`, `docs/dev/product/config-reference.md`, `docs/admin/operations/troubleshooting.md`, `docs/dev/docs-program/roadmap/known-limitations-future-work.md` | Covered | Still alpha; security hardening remains future work. |
| Live browser adapter | `src/modes/adapters/liveAdapter.js`, `src/main.js` | `tests/liveAdapter.test.js`, `tests/modeAdapters.test.js` | `docs/user/live-alpha.md`, `docs/dev/product/config-reference.md` | Covered | Includes alpha enablement and fallback guidance. |
| GitHub Actions operations | `.github/workflows/*.yml` | Covered indirectly by npm scripts/tests | `docs/admin/setup/github-ops-bootstrap.md`, `docs/admin/operations/playtest-checklist.md`, `docs/admin/operations/troubleshooting.md` | Covered | Checklist added for playtest session validation. |
| Lore/acronyms | `docs/dev/architecture/acronyms.md`, README lore list | None | `README.md`, `docs/dev/architecture/acronyms.md`, `docs/dev/docs-program/quality/style-guide.md` | Covered | Guardrails added in Sprint 1 style baseline. |

## Remaining Documentation Gaps
- Redcode authoring primer is still partial and should become a dedicated user/developer page.
- Postal auth migration docs must be updated once OAuth/GitHub App replaces temporary token flow.
- Live mode docs should be expanded when alpha constraints are lifted.

## Maintenance Rule
When a source file introduces or removes a user-visible feature, add or update a row here in the same pass.
