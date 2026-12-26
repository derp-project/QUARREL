# Docs Audience Map

Audience: documentation maintainers.
Purpose: clarify who each documentation area serves and what should trigger an update.

## Audience Lanes

| Lane | Primary reader | Needs | Entry point |
| --- | --- | --- | --- |
| User | Player, warrior author | Learn what QUARREL is, play locally, submit to the hill, watch battles. | `docs/user/index.md` |
| Admin | Whoever runs a hill, here or on a fork | Set up GitHub, watch the referee, recover from incidents. | `docs/admin/index.md` |
| Developer | Contributor, maintainer, coding agent | Understand architecture, source layout, tests and current work. | `docs/dev/index.md` |
| Reference | Curious player, history reader | Core War lineage and historical Redcode context. | `docs/reference/index.md` |

## Page Map

| Page | Lane | Purpose | Update trigger |
| --- | --- | --- | --- |
| `README.md` | All, players first | What QUARREL is, a link to the game, how playing by mail works. | Any change to modes, submissions or commands. |
| `PLAYER-README.md` | User | Short intro that routes to the player docs. | Mode labels or routing changes. |
| `DEVELOPER-README.md` | Developer | The owner's working rules for contributors and coding agents. | Changes to process or deployment. |
| `CLAUDE.md` | Developer | Commands, architecture and conventions for coding agents. | Architecture, command or convention changes. |
| `docs/user/postal-playtest.md` | User | Ranked rules, submitting, and watching battles. | UI labels, limits, rules or referee replies. |
| `docs/user/live-alpha.md` | Developer | Trying Live on your own machine. | Live API, worker or UI changes. |
| `docs/admin/setup/github-ops-bootstrap.md`, `docs/admin/setup/postal-repo-layout.md` | Admin | Setting up a hill, and where its data lives. | Workflow, permission or `ladder` branch changes. |
| `docs/admin/operations/*` | Admin | Running and troubleshooting the hill. | Workflow, policy or replay changes. |
| `docs/admin/security/postal-auth-trust-model.md` | Admin | What can be trusted, and why. | Submission, permission or verification changes. |
| `docs/admin/setup/live-deployment.md`, `docs/admin/security/live-security-baseline.md`, `docs/admin/governance/live-alpha-rollback.md` | Admin | Notes on the experimental Live server. | Live API, worker or environment variable changes. |
| `docs/dev/product/*` | Developer | Status, configuration and feature coverage. | Any feature or config change. |
| `docs/dev/architecture/*` | Developer | Architecture, contracts, decisions and spec compliance. | Contract, adapter, simulator or naming changes. |
| `docs/dev/archive/*` | Developer | Finished work. | Corrections only; not an active plan. |

## Navigation Standard
- Every lane has an `index.md` that lists its pages.
- The root README links only to stable indexes and key guides.
- Active epics and sprints are linked from `docs/dev/index.md`; finished ones move to `docs/dev/archive/`.
