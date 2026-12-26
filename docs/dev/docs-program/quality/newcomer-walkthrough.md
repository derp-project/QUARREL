# Docs Newcomer Walkthrough

> Dated record of a review from 2026-05-23, kept as history. It describes QUARREL as it was then; see [System Status](../../product/system-status.md) for today.

Audience: maintainers and future contributors.
Purpose: record the first-pass repo/docs experience from the perspective of someone arriving after the MVP.

## Walkthrough Path
1. Start at `README.md`.
2. Install and run with `npm install`, `npm run dev`, `npm test`, and `npm run build`.
3. Follow the repo documentation links to developer, architecture, admin, and user docs.
4. Read `PLAYER-README.md` and `docs/user/postal-playtest.md` as a first-time player.
5. Read `docs/admin/index.md` and its Postal/Live runbooks as an operator.
6. Read `docs/dev/index.md`, `docs/dev/architecture/index.md`, active epic/sprint docs, and completed sprint history as a contributor.
7. Inspect the app surface in `src/main.js` to compare documented actions with visible controls.

## What Works
- The root README gives a useful product summary, local quick start, command list, and doc entry points.
- Admin docs already cover Postal repo layout, GitHub bootstrap, security, observability, replay durability, seasonal snapshots, and Live alpha rollback.
- Architecture docs establish the dual-mode model, v1 contracts, Postal adapter config, auth strategy, and acronym/lore texture.
- User Postal walkthrough matches the current UI control labels closely enough for an alpha tester to find the happy path.
- Tests pass locally, which makes the docs pass safer to ground in current behavior.

## Confusion Points
- `docs/dev/index.md` still framed the docs as MVP delivery history and did not link the active DOCS epic/sprints or Sprint 1 audit outputs.
- New developers do not yet have a single first-30-minutes path that goes from clone -> run -> tests -> app tour -> docs map.
- Player guidance is split between `PLAYER-README.md` and the Postal walkthrough. The player README is duplicated and less actionable than the walkthrough.
- Postal playtest docs assume the tester understands the temporary GitHub token/repo model, but do not spell out token scope, fork/test repo expectations, or safety caveats.
- Admin procedures are strong individually, but there is no single session checklist for a playtest operator to run before, during, and after Postal adjudication.
- Live alpha is present in code and admin docs, but user-facing expectations for enabling, troubleshooting, and falling back remain thin.

## Index And Link Pass
- Reviewed Markdown links in `README.md`, `PLAYER-README.md`, `DEVELOPER-README.md`, and `docs/**`.
- No broken local Markdown links were found during this pass.
- Completeness gap found: developer index needed active DOCS epic/sprint and audit links.
- Completeness gap found: user index should eventually route players by intent: local duel, Postal playtest, replay/share, and Live alpha when exposed.
- Completeness gap found: admin index should eventually add a playtest checklist and incident decision tree once Sprint 2 creates them.

## First-Hour Blockers
1. No single developer first-30-minutes or first-hour route.
2. Postal playtest setup depends on GitHub token/repo concepts without enough guardrails.
3. Current system status and known limits are spread across several docs.
4. Player docs do not yet cover local mode, warrior library, share links, and import/export as explicit tasks.
5. Operator docs do not yet provide a compact playtest run sheet with success signals and rollback triggers.

## Recommended Fix Order
1. Add first-30-minutes developer onboarding in Sprint 2.
2. Expand Postal playtest prerequisites and troubleshooting in Sprint 2.
3. Add current system status plus known limits in Sprint 2.
4. Add admin playtest checklist and incident decision trees in Sprint 2.
5. Build the wiki/bootstrap map and reference curation package in Sprint 3.
