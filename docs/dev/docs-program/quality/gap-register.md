# Docs Gap Register

> Dated record of a review from 2026-05-23, kept as history. It describes QUARREL as it was then; see [System Status](../../product/system-status.md) for today.

Audience: documentation maintainers.
Purpose: severity-ranked list of documentation gaps found during DOCS Sprint 1.

Severity meanings:
- High: likely to block a new player, operator, or developer from completing a core workflow.
- Medium: likely to cause avoidable support questions, drift, or slower onboarding.
- Low: polish, consistency, or future-proofing.

| ID | Severity | Audience | Gap | Evidence | Proposed fix | Target |
| --- | --- | --- | --- | --- | --- | --- |
| DOC-H1 | High | Developer | No first-30-minutes onboarding path. | Root README has commands, but no ordered tour through app architecture, tests, and docs. | Create a concise clone -> install -> run -> test -> app tour -> docs map page. | Sprint 2 |
| DOC-H2 | High | User | Postal playtest setup assumes GitHub token/repo comfort. | Walkthrough asks for token, owner, repo, and branch without scope/safety guidance. | Expand prerequisites, token caveats, fork/test repo setup, and troubleshooting branches. | Sprint 2 |
| DOC-H3 | High | Admin | Playtest operation is spread across multiple admin pages. | Bootstrap, observability, replay durability, and rollback docs are separate with no session run sheet. | Add admin playtest checklist and incident decision tree. | Sprint 2 |
| DOC-H4 | High | All | No single current-status and known-limits page. | README says post-MVP focus, but mode support and limitations require reading code/admin docs. | Add status page covering Local, Postal, Live alpha, supported workflows, and limits. | Sprint 2 |
| DOC-H5 | High | Maintainer | Feature coverage matrix is only implicit. | Product features exist in `src/main.js`, adapters, scripts, and tests but are not mapped to docs. | Promote `feature-coverage-matrix.md` into an actively maintained coverage matrix. | Sprint 3 |
| DOC-M1 | Medium | User | `PLAYER-README.md` is duplicated and not task-oriented. | It repeats the title and description, then ends with flavor text. | Rewrite or replace with links to task-based user docs. | Sprint 2 |
| DOC-M2 | Medium | User/Admin | Live alpha discovery and fallback guidance is incomplete for testers. | Admin docs mention rollback; UI alpha gate lives in localStorage config. | Add Live alpha user flow, enabling instructions, and fallback path. | Sprint 2 |
| DOC-M3 | Medium | Admin/Developer | Config reference is split between Postal adapter, policy JSON, env vars, and localStorage. | `POSTAL_ADAPTER_CONFIG.md`, `ladder/policy.json`, and Live env vars are separate. | Add config reference for Postal policy, Postal browser config, Live localStorage, and Live env vars. | Sprint 2 |
| DOC-M4 | Medium | Maintainer | Documentation revision tracking is absent. | No changelog/update log exists for docs changes. | Add docs update log or changelog section. | Sprint 2 |
| DOC-M5 | Medium | Maintainer | Reference materials lack curation/context. | `docs/reference/` contains valuable Core War materials without audience notes. | Add reference guide with relevance tags and canonical link map. | Sprint 3 |
| DOC-L1 | Low | All | Lore/acronym rules are partially documented but not normalized across docs. | `ACRONYMS.md` has rich texture, while epic scope says lore must not block understanding. | Add guardrails to style baseline and keep plain-language labels first. | Sprint 1 complete; revisit in Sprint 3 QA |
| DOC-L2 | Low | Maintainer | Generated/static artifact expectations are implicit. | `dist/` exists, but docs do not say whether it is committed intentionally. | Clarify deployment artifact expectations in deployment docs. | Sprint 2 or 3 |
| DOC-L3 | Low | Maintainer | Housekeeping artifacts may distract newcomers. | `.DS_Store` files are present under repo/docs. | Add cleanup item or ignore policy if desired. | Backlog |

## Link Review Result
No broken local Markdown links were found in the current docs/index set during Sprint 1. The main issue is navigation completeness, especially the missing active DOCS epic/sprint links in the developer index.

## Sprint 2 Resolution Notes
- `DOC-H1` resolved by `docs/dev/onboarding/first-30-minutes.md`.
- `DOC-H2` resolved by expanded `docs/user/postal-playtest.md`.
- `DOC-H3` resolved by `docs/admin/operations/playtest-checklist.md` and `docs/admin/operations/troubleshooting.md`.
- `DOC-H4` resolved by `docs/dev/product/system-status.md`.
- `DOC-H5` has an active matrix in `docs/dev/product/feature-coverage-matrix.md`; Sprint 3 should finalize it into the publishable feature coverage matrix.
- `DOC-M1` resolved by rewriting `PLAYER-README.md` as a task router.
- `DOC-M2` resolved for alpha scope by `docs/user/live-alpha.md` plus admin rollback links.
- `DOC-M3` resolved by `docs/dev/product/config-reference.md`.
- `DOC-M4` resolved by `docs/dev/docs-program/changelog.md`.

## Sprint 3 Resolution Notes
- `DOC-H5` resolved by finalizing `docs/dev/product/feature-coverage-matrix.md` as the canonical coverage matrix and adding explicit remaining gaps.
- `DOC-M5` resolved by curated reference guidance in `docs/reference/index.md`.
- `DOC-L1` revalidated in Sprint 3 QA and maintained via `docs/dev/docs-program/maintenance-sop.md` acceptance criteria.
