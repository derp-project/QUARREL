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
| Postal page and adapter | `src/modes/adapters/postalAdapter.js`, `src/main.js` | `tests/postalAdapter.test.js`, `tests/postalPipeline.test.js` | `docs/user/postal-playtest.md`, `docs/dev/architecture/postal-adapter-config.md` | Covered | Read-only; needs no token. |
| Postal submissions | `src/ranked/submission.js`, `scripts/postal/lib/submission.mjs`, `.github/ISSUE_TEMPLATE/warrior.yml` | `tests/hill.test.js`, `tests/postalPipeline.test.js`, `tests/policy.test.js` | `docs/user/postal-playtest.md`, `docs/admin/security/postal-auth-trust-model.md` | Covered | |
| The hill | `src/ranked/hill.js`, `scripts/postal/*`, `.github/workflows/postal.yml` | `tests/hill.test.js`, `tests/postalPipeline.test.js` | `docs/dev/architecture/adr/0002-postal-hill-and-issue-intake.md`, Admin Postal docs | Covered | |
| Replays | `src/ranked/hill.js`, `src/replay/replay.js`, `src/live/recordMatch.js`, `src/mars-vm/player.js` | `tests/hill.test.js`, `tests/replayIntegrity.test.js` | `docs/admin/operations/replay-durability.md` | Covered | Postal re-runs from its records; Live stores replays. |
| Live leaderboard | `src/live/service.js` | `tests/liveService.test.js` | `docs/dev/product/system-status.md` | Covered | |
| v1 contracts | `src/contracts/v1/validators.js` | `tests/contracts.test.js` | `docs/dev/architecture/contracts-v1.md` | Covered | Keep frozen-contract status clear when versions change. |
| Live alpha API | `src/live/server.js`, `src/live/service.js`, `src/live/datastore.js` | `tests/liveService.test.js` | `docs/admin/setup/live-deployment.md`, `docs/admin/security/live-security-baseline.md`, `docs/dev/product/config-reference.md`, `docs/admin/operations/troubleshooting.md`, `docs/dev/docs-program/roadmap/known-limitations-future-work.md` | Covered | Still alpha; security hardening remains future work. |
| Live browser adapter | `src/modes/adapters/liveAdapter.js`, `src/main.js` | `tests/liveAdapter.test.js`, `tests/modeAdapters.test.js` | `docs/user/live-alpha.md`, `docs/dev/product/config-reference.md` | Covered | Includes alpha enablement and fallback guidance. |
| GitHub Actions operations | `.github/workflows/*.yml` | Covered indirectly by npm scripts/tests | `docs/admin/setup/github-ops-bootstrap.md`, `docs/admin/operations/playtest-checklist.md`, `docs/admin/operations/troubleshooting.md` | Covered | Checklist added for playtest session validation. |
| Lore/acronyms | `docs/dev/architecture/acronyms.md`, README lore list | None | `README.md`, `docs/dev/architecture/acronyms.md`, `docs/dev/docs-program/quality/style-guide.md` | Covered | Guardrails added in Sprint 1 style baseline. |

## Remaining Documentation Gaps
- Redcode authoring primer is still partial and should become a dedicated user/developer page.
- Live mode docs should be expanded when alpha constraints are lifted.

## Maintenance Rule
When a source file introduces or removes a user-visible feature, add or update a row here in the same pass.
