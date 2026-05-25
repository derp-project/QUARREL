# Docs Audience Map

Audience: documentation maintainers.
Purpose: clarify who each documentation area serves, what it should contain, and who should keep it accurate.

## Audience Lanes

| Lane | Primary reader | Needs | Canonical entry point | Owner |
| --- | --- | --- | --- | --- |
| User | Player, playtester, warrior author | Learn what QUARREL is, run local duels, submit Postal matches, view replays, report feedback. | `docs/user/index.md` | Product/docs maintainer |
| Admin | Operator, host, release wrangler | Bootstrap GitHub ops, run adjudication, monitor queues, recover from incidents, manage alpha limits. | `docs/admin/index.md` | Ops/docs maintainer |
| Developer | Contributor, future Codex session, maintainer | Understand architecture, contracts, source layout, tests, sprint history, and current work. | `docs/dev/index.md` | Engineering/docs maintainer |
| Reference | Curious contributor, lore/history reader | Understand Core War lineage and historical Redcode context. | `docs/reference/index.md` | Docs maintainer |

## Current Page Ownership

| Page | Lane | Purpose | Update trigger |
| --- | --- | --- | --- |
| `README.md` | All | Product overview, quick start, command map, top-level doc routing. | Any mode/status/command change. |
| `PLAYER-README.md` | User | Lightweight player intro and routing into task docs. | User mode labels or routing changes. |
| `docs/user/POSTAL_PLAYTEST_WALKTHROUGH.md` | User | Postal happy path for trusted alpha testers. | UI label, auth, queue, replay, or feedback-process changes. |
| `docs/admin/GITHUB_OPS_BOOTSTRAP.md` | Admin | GitHub Actions and manual Postal operations setup. | Workflow, permission, or script changes. |
| `docs/admin/POSTAL_*` | Admin | Postal trust, observability, durability, layout, and season operations. | Policy, artifact, ladder, or replay changes. |
| `docs/admin/LIVE_*` | Admin | Live alpha deployment, security, feedback, and rollback. | Live API, worker, env var, or alpha policy changes. |
| `docs/dev/arch/*` | Developer | System architecture, contracts, adapters, decisions, acronym conventions. | Contract, adapter, auth, or naming-rule changes. |
| `docs/dev/completed/EPIC_DOCS.md` and `docs/dev/completed/SPRINT*_DOCS.md` | Developer | Documentation refinement history and closeout recommendations. | New docs epic kickoff or archival correction. |
| `docs/dev/completed/*` | Developer | Archived delivery history. | Only append/correct archival notes; do not use as active plan. |

## Navigation Standard
- Every audience lane gets an `index.md` that answers: who this is for, start here, task docs, reference docs, and maintenance notes.
- Root README links only to stable lane indexes and key top-level guides.
- Active epic/sprint docs should remain discoverable from `docs/dev/index.md` during future docs cycles.
- Completed sprint/epic docs move to `docs/dev/completed/` and stay linked as history.
