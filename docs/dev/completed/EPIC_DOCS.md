# EPIC - QUARREL DOCS

This Epic focuses on documentation polish and onboarding quality across developer, admin/operator, and player audiences.

## Sprints and their Goals

DOCS 1: Documentation audit and information architecture
- Newcomer POV walkthrough of repo and app
- Gap register for missing/confusing docs
- Clarify doc ownership and navigation
- Define minimum standards for doc quality

DOCS 2: Core docs expansion and operational runbooks
- Improve user/admin/dev onboarding docs
- Add missing setup and playtest procedures
- Add manual fallbacks and troubleshooting coverage
- Tighten consistency between UI behavior and docs

DOCS 3: Wiki/bootstrap publishing and legacy references
- Define/seed repo wiki structure
- Curate selected historical references from `docs/reference/`
- Add coverage matrix to map product features -> docs pages
- Add docs QA pass for accuracy, drift, and maintainability

## Scope Notes
- Documentation is treated as product surface area.
- Acronym/lore texture should remain a "branding" move. Look for opportunities to include it in headings, titles, hovers, etc but it can be considered optional and usage of mythos/lore acronyms should never block understanding.
- We prefer small, composable docs with clear audience labeling.

## Definition of Done (Epic)
- New users can complete a Postal playtest via docs without hand-holding.
- Admin can bootstrap and operate scheduled adjudication from docs alone.
- Developers can find architecture, contracts, and runbooks from indexes quickly.
- Wiki or equivalent published structure exists and is linked from repo docs.

## Completion Summary (2026-05-24)
- DOCS Sprint 1 completed newcomer audit, gap register, audience mapping, and style baseline.
- DOCS Sprint 2 delivered onboarding expansion, runbooks, status/config references, and troubleshooting guides.
- DOCS Sprint 3 delivered wiki/equivalent bootstrap pages, curated historical references, finalized feature matrix, QA pass, maintenance SOP, and limitations/future-work tracking.

## Next Epic Recommendations
1. Align docs with Postal auth migration and trust model changes when OAuth/GitHub App is implemented.
2. Introduce automated docs checks in CI (link validation and docs-impact policy checks).
3. Add a first-class Redcode primer/tutorial path for new competitors.
4. Revisit Live-mode docs only when security hardening and production readiness milestones are met.
