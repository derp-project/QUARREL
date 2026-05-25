# Feature Coverage Matrix

Audience: documentation maintainers and sprint planners.
Purpose: canonical map of implemented product features to source files, tests, and current docs coverage.

Coverage statuses:
- Covered: enough for current alpha usage.
- Partial: documented, but missing setup, troubleshooting, limits, or audience routing.
- Gap: little or no direct documentation.

| Feature | Source of truth | Tests | Current docs | Coverage | Notes |
| --- | --- | --- | --- | --- | --- |
| Local deterministic duel | `src/main.js`, `src/modes/adapters/localAdapter.js`, `src/mars-vm/*` | `tests/smoke.test.js`, `tests/parity.test.js`, `tests/modeAdapters.test.js` | `README.md`, `docs/user/LOCAL_PLAY_GUIDE.md`, `docs/wiki/user.md` | Covered | Wiki/equivalent mirror path is now available. |
| Redcode parsing and assembly | `src/redcode-parser/*`, `src/mars-vm/vm.js` | `tests/smoke.test.js`, `tests/parity.test.js` | `docs/dev/arch/ARCHITECTURE_DUAL_MODE.md`, `docs/reference/index.md` | Partial | Add a focused Redcode primer in a future docs cycle. |
| Warrior library | `src/quarrel-ui/warriorLibrary.js`, `src/main.js` | `tests/library.test.js` | `docs/user/WARRIOR_LIBRARY_AND_SHARING.md` | Covered | Includes built-ins, duplicate/edit, save, rename, delete, import, export. |
| Share links | `src/quarrel-ui/share.js`, `src/main.js` | `tests/share.test.js` | `docs/user/WARRIOR_LIBRARY_AND_SHARING.md` | Covered | Includes privacy note about source embedded in URLs. |
| Postal browser adapter | `src/modes/adapters/postalAdapter.js`, `src/main.js` | `tests/postalAdapter.test.js` | `docs/dev/arch/POSTAL_ADAPTER_CONFIG.md`, `docs/user/POSTAL_PLAYTEST_WALKTHROUGH.md`, `docs/dev/CONFIG_REFERENCE.md`, `docs/dev/KNOWN_LIMITATIONS_FUTURE_WORK.md` | Covered | Must be updated when auth strategy migration lands. |
| Postal validation | `scripts/postal/validate-warriors.mjs`, `ladder/policy.json`, `.github/workflows/postal-validate-warriors.yml` | `tests/policy.test.js`, `tests/contracts.test.js` | `docs/admin/GITHUB_OPS_BOOTSTRAP.md`, `docs/dev/CONFIG_REFERENCE.md`, `docs/admin/TROUBLESHOOTING_DECISION_TREES.md` | Covered | Common validation and policy failures are documented. |
| Postal scheduling and adjudication | `scripts/postal/schedule-matches.mjs`, `scripts/postal/run-matches.mjs`, `.github/workflows/postal-run-matches.yml` | `tests/replayIntegrity.test.js`, `tests/replayIndex.test.js`, `tests/parity.test.js` | Admin Postal docs, `docs/admin/PLAYTEST_CHECKLIST.md` | Covered | Operator run sheet added in Sprint 2. |
| Replay durability and index | `scripts/postal/lib/replay-index.mjs`, `scripts/postal/lib/replay-integrity.mjs`, `replays/index.json` | `tests/replayIndex.test.js`, `tests/replayIntegrity.test.js` | `docs/admin/POSTAL_REPLAY_DURABILITY.md`, `docs/user/POSTAL_PLAYTEST_WALKTHROUGH.md` | Covered | User-facing replay lookup notes now included in Postal troubleshooting. |
| Leaderboard and seasons | `ladder/current.json`, `scripts/postal/snapshot-season.mjs`, `src/live/service.js` | `tests/liveService.test.js` | `docs/admin/POSTAL_SEASONAL_VERSIONING.md`, `docs/dev/CURRENT_SYSTEM_STATUS.md` | Covered | Known limits/status page added. |
| v1 contracts | `src/contracts/v1/validators.js` | `tests/contracts.test.js` | `docs/dev/arch/CONTRACTS_V1.md` | Covered | Keep frozen-contract status clear when versions change. |
| Live alpha API | `src/live/server.js`, `src/live/service.js`, `src/live/datastore.js` | `tests/liveService.test.js` | `docs/admin/LIVE_DEPLOYMENT_NOTES.md`, `docs/admin/LIVE_SECURITY_BASELINE.md`, `docs/dev/CONFIG_REFERENCE.md`, `docs/admin/TROUBLESHOOTING_DECISION_TREES.md`, `docs/dev/KNOWN_LIMITATIONS_FUTURE_WORK.md` | Covered | Still alpha; security hardening remains future work. |
| Live browser adapter | `src/modes/adapters/liveAdapter.js`, `src/main.js` | `tests/liveAdapter.test.js`, `tests/modeAdapters.test.js` | `docs/user/LIVE_ALPHA_GUIDE.md`, `docs/dev/CONFIG_REFERENCE.md` | Covered | Includes alpha enablement and fallback guidance. |
| GitHub Actions operations | `.github/workflows/*.yml` | Covered indirectly by npm scripts/tests | `docs/admin/GITHUB_OPS_BOOTSTRAP.md`, `docs/admin/PLAYTEST_CHECKLIST.md`, `docs/admin/TROUBLESHOOTING_DECISION_TREES.md` | Covered | Checklist added for playtest session validation. |
| Lore/acronyms | `docs/dev/arch/ACRONYMS.md`, README lore list | None | `README.md`, `docs/dev/arch/ACRONYMS.md`, `docs/dev/DOCS_STYLE_BASELINE.md` | Covered | Guardrails added in Sprint 1 style baseline. |

## Remaining Documentation Gaps
- Redcode authoring primer is still partial and should become a dedicated user/developer page.
- Postal auth migration docs must be updated once OAuth/GitHub App replaces temporary token flow.
- Live mode docs should be expanded when alpha constraints are lifted.

## Maintenance Rule
When a source file introduces or removes a user-visible feature, add or update a row here in the same pass.
