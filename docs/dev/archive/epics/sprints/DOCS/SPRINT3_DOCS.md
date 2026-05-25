# SPRINT 3 - DOCS

Goal: publishable documentation package, wiki bootstrap, and references curation.

## Sprint 2 Sanity Check Notes
- Sprint 2 added user/admin/dev onboarding, config reference, current system status, troubleshooting, and documentation changelog pages.
- Link check should be rerun after Sprint 3 wiki/equivalent pages are added.
- Remaining drift risks: UI labels live inline in `src/main.js`, Postal auth wording will change when OAuth/GitHub App replaces the temporary token path, and Live alpha docs must be revisited before public exposure.
- `docs/dev/product/feature-coverage-matrix.md` is now a useful coverage matrix but still needs Sprint 3 publishable polish and wiki/equivalent mapping.

## Prioritized Sprint 3 Backlog Inputs From Sprint 1
1. Convert `docs/dev/product/feature-coverage-matrix.md` into the final feature coverage matrix with source files, tests, docs, and remaining gaps (`DOC-H5`).
2. Create wiki/equivalent landing pages by audience and keep a canonical repo-to-wiki link map.
3. Curate `docs/reference/` with context notes, relevance tags, and reader guidance (`DOC-M5`).
4. Run a full QA pass against the completed Sprint 2 user/admin/dev docs.
5. Recheck acronym/lore usage for clarity and accessibility after docs expansion.

## Tasks
- [X] Define and create initial repo wiki structure (or equivalent mirrored docs structure) with audience-based landing pages
- [X] Port stable high-value docs into wiki pages and keep canonical link map in repo
- [X] Curate selected `docs/reference/` historical materials with context notes and relevance tags
- [X] Create a “Reference Guide” page summarizing why each curated historical doc matters
- [X] Finalize feature coverage matrix (`feature -> source files -> docs pages`) and identify any remaining gaps
- [X] Run a full docs QA pass from newcomer POV and record before/after findings
- [X] Add documentation maintenance SOP (review cadence, ownership, acceptance checklist for PRs)
- [X] Add explicit “known limitations / future work” documentation for Postal and Live alpha modes
- [X] Produce final Epic wrap-up notes and recommendations for next documentation cycle

## Sprint 3 Deliverables
- Added wiki/equivalent mirror pages: `docs/wiki/index.md`, `docs/wiki/user.md`, `docs/wiki/admin.md`, `docs/wiki/dev.md`.
- Added canonical repo-to-wiki map: `docs/wiki/CANONICAL_LINK_MAP.md`.
- Curated legacy references with context and relevance tags: `docs/reference/index.md`.
- Finalized feature mapping and explicit remaining gaps: `docs/dev/product/feature-coverage-matrix.md`.
- Added newcomer QA pass report: `docs/dev/docs-program/quality/sprint3-qa-pass.md`.
- Added documentation maintenance SOP: `docs/dev/docs-program/maintenance-sop.md`.
- Added dedicated Postal/Live limitations and future work page: `docs/dev/docs-program/roadmap/known-limitations-future-work.md`.

## Recommendations For Next Docs Cycle
1. Add a dedicated Redcode authoring primer with beginner and advanced paths.
2. Add CI markdown link checking plus docs impact gating in PR templates.
3. Re-run docs QA immediately after Postal auth migration (OAuth/GitHub App).
4. Expand Live docs only when security and production posture hardening lands.
