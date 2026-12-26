# Docs QA Pass - Sprint 3

> Dated record of a review from 2026-05-24, kept as history. It describes QUARREL as it was then; see [System Status](../../product/system-status.md) for today.

Audience: documentation maintainers.
Purpose: record a newcomer-style QA pass after Sprint 2 expansion and Sprint 3 publishing work.

Status date: 2026-05-24.

## QA Scope
- Repo entry docs: `README.md`, `PLAYER-README.md`.
- Audience indexes: `docs/user/index.md`, `docs/admin/index.md`, `docs/dev/index.md`, `docs/dev/architecture/index.md`.
- Operational and onboarding docs added in DOCS Sprint 2.
- Sprint 3 publishability additions: wiki mirror structure and reference curation.

## Before (Sprint 2 End)
- Strong onboarding coverage existed, but there was no explicit wiki/equivalent publish structure by audience.
- `docs/reference/` had high-value historical files with little orientation for newcomers.
- Feature matrix existed but needed explicit treatment as the canonical coverage map.
- No single SOP defined who updates docs, when, and by what acceptance checklist.
- Postal/Live limits were documented in status pages but not centralized into a dedicated future-work planning artifact.

## After (Sprint 3 Completion)
- Added audience wiki/equivalent pages under `docs/wiki/` plus a canonical link map.
- Added `docs/reference/index.md` with context notes, relevance tags, and suggested reader paths.
- Finalized feature matrix usage expectations in `docs/dev/product/feature-coverage-matrix.md`.
- Added docs maintenance SOP with cadence, ownership model, and PR checklist.
- Added explicit Postal/Live known limitations and future work tracker.

## Link And Navigation Checks
- Verified all new Sprint 3 pages are reachable from at least one index or canonical map.
- Verified `docs/reference/index.md` is now the landing page for historical references.
- Verified `docs/dev/index.md` includes Sprint 3 artifacts and completed sprint archive links.

## Remaining Risks
- UI wording drift remains possible when controls in `src/main.js` change quickly.
- OAuth/GitHub App replacement for temporary Postal token flow will require another doc pass.
- Live mode is intentionally alpha and may outpace docs during rapid protocol iteration.

## Recommended Next Checks
1. Add a lightweight markdown link checker to CI.
2. Add a docs sanity checklist item to each feature PR template.
3. Re-run newcomer QA after auth strategy migration or any major UX reorder.
