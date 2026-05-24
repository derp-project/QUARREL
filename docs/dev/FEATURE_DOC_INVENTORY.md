# Feature Documentation Inventory

Audience: documentation maintainers and sprint planners.
Purpose: draft map of implemented product features to source files, tests, and current docs coverage.

Coverage statuses:
- Covered: enough for current alpha usage.
- Partial: documented, but missing setup, troubleshooting, limits, or audience routing.
- Gap: little or no direct documentation.

| Feature | Source of truth | Tests | Current docs | Coverage | Notes |
| --- | --- | --- | --- | --- | --- |
| Local deterministic duel | `src/main.js`, `src/modes/adapters/localAdapter.js`, `src/mars-vm/*` | `tests/smoke.test.js`, `tests/parity.test.js`, `tests/modeAdapters.test.js` | `README.md` | Partial | Needs user task doc for local duel, settings, seed, playback, and results. |
| Redcode parsing and assembly | `src/redcode-parser/*`, `src/mars-vm/vm.js` | `tests/smoke.test.js`, `tests/parity.test.js` | Architecture docs mention simulator indirectly | Partial | Needs short Redcode authoring primer or links to curated references. |
| Warrior library | `src/quarrel-ui/warriorLibrary.js`, `src/main.js` | `tests/library.test.js` | None dedicated | Gap | Needs user docs for built-ins, duplicate/edit, save, rename, delete, import, export. |
| Share links | `src/quarrel-ui/share.js`, `src/main.js` | `tests/share.test.js` | None dedicated | Gap | Needs user docs for copying/loading shared duels and privacy note about embedded source. |
| Postal browser adapter | `src/modes/adapters/postalAdapter.js`, `src/main.js` | `tests/postalAdapter.test.js` | `docs/dev/arch/POSTAL_ADAPTER_CONFIG.md`, `docs/user/POSTAL_PLAYTEST_WALKTHROUGH.md` | Partial | Needs stronger token/repo setup and troubleshooting. |
| Postal validation | `scripts/postal/validate-warriors.mjs`, `ladder/policy.json`, `.github/workflows/postal-validate-warriors.yml` | `tests/policy.test.js`, `tests/contracts.test.js` | `docs/admin/GITHUB_OPS_BOOTSTRAP.md` | Partial | Needs config reference and common validation failure guide. |
| Postal scheduling and adjudication | `scripts/postal/schedule-matches.mjs`, `scripts/postal/run-matches.mjs`, `.github/workflows/postal-run-matches.yml` | `tests/replayIntegrity.test.js`, `tests/replayIndex.test.js`, `tests/parity.test.js` | Admin Postal docs | Covered | Add operator run sheet in Sprint 2. |
| Replay durability and index | `scripts/postal/lib/replay-index.mjs`, `scripts/postal/lib/replay-integrity.mjs`, `replays/index.json` | `tests/replayIndex.test.js`, `tests/replayIntegrity.test.js` | `docs/admin/POSTAL_REPLAY_DURABILITY.md` | Covered | Add user-facing replay lookup notes. |
| Leaderboard and seasons | `ladder/current.json`, `scripts/postal/snapshot-season.mjs`, `src/live/service.js` | `tests/liveService.test.js` | `docs/admin/POSTAL_SEASONAL_VERSIONING.md` | Partial | Needs current status/known limits page. |
| v1 contracts | `src/contracts/v1/validators.js` | `tests/contracts.test.js` | `docs/dev/arch/CONTRACTS_V1.md` | Covered | Keep frozen-contract status clear when versions change. |
| Live alpha API | `src/live/server.js`, `src/live/service.js`, `src/live/datastore.js` | `tests/liveService.test.js` | `docs/admin/LIVE_DEPLOYMENT_NOTES.md`, `docs/admin/LIVE_SECURITY_BASELINE.md` | Partial | Needs user/admin troubleshooting and env var reference. |
| Live browser adapter | `src/modes/adapters/liveAdapter.js`, `src/main.js` | `tests/liveAdapter.test.js`, `tests/modeAdapters.test.js` | Admin Live docs | Partial | Needs alpha enablement and fallback guidance. |
| GitHub Actions operations | `.github/workflows/*.yml` | Covered indirectly by npm scripts/tests | `docs/admin/GITHUB_OPS_BOOTSTRAP.md` | Partial | Needs checklist for playtest session validation. |
| Lore/acronyms | `docs/dev/arch/ACRONYMS.md`, README lore list | None | `README.md`, `docs/dev/arch/ACRONYMS.md`, `docs/dev/DOCS_STYLE_BASELINE.md` | Covered | Guardrails added in Sprint 1 style baseline. |

## Maintenance Rule
When a source file introduces or removes a user-visible feature, add or update a row here in the same pass. Sprint 3 should convert this draft into the final feature coverage matrix.
