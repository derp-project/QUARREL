# SPRINT 3 - DOCS

Goal: publishable documentation package, wiki bootstrap, and references curation.

## Sprint 2 Sanity Check Notes
- Sprint 2 added user/admin/dev onboarding, config reference, current system status, troubleshooting, and documentation changelog pages.
- Link check should be rerun after Sprint 3 wiki/equivalent pages are added.
- Remaining drift risks: UI labels live inline in `src/main.js`, Postal auth wording will change when OAuth/GitHub App replaces the temporary token path, and Live alpha docs must be revisited before public exposure.
- `docs/dev/FEATURE_DOC_INVENTORY.md` is now a useful coverage matrix but still needs Sprint 3 publishable polish and wiki/equivalent mapping.

## Prioritized Sprint 3 Backlog Inputs From Sprint 1
1. Convert `docs/dev/FEATURE_DOC_INVENTORY.md` into the final feature coverage matrix with source files, tests, docs, and remaining gaps (`DOC-H5`).
2. Create wiki/equivalent landing pages by audience and keep a canonical repo-to-wiki link map.
3. Curate `docs/reference/` with context notes, relevance tags, and reader guidance (`DOC-M5`).
4. Run a full QA pass against the completed Sprint 2 user/admin/dev docs.
5. Recheck acronym/lore usage for clarity and accessibility after docs expansion.

## Tasks
- [ ] Define and create initial repo wiki structure (or equivalent mirrored docs structure) with audience-based landing pages
- [ ] Port stable high-value docs into wiki pages and keep canonical link map in repo
- [ ] Curate selected `docs/reference/` historical materials with context notes and relevance tags
- [ ] Create a “Reference Guide” page summarizing why each curated historical doc matters
- [ ] Finalize feature coverage matrix (`feature -> source files -> docs pages`) and identify any remaining gaps
- [ ] Run a full docs QA pass from newcomer POV and record before/after findings
- [ ] Add documentation maintenance SOP (review cadence, ownership, acceptance checklist for PRs)
- [ ] Add explicit “known limitations / future work” documentation for Postal and Live alpha modes
- [ ] Produce final Epic wrap-up notes and recommendations for next documentation cycle
