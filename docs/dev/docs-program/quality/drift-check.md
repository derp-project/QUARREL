# Docs Drift Check

Audience: documentation maintainers.
Purpose: record Sprint 2 checks between current UI/code behavior and documentation.

## Checked Sources
- `src/main.js` for visible UI labels and panel flow.
- `src/modes/adapters/index.js` for mode visibility and enablement.
- `src/modes/adapters/postalAdapter.js` for Postal localStorage keys, GitHub behavior, status/replay/leaderboard paths, and user-facing errors.
- `src/modes/adapters/liveAdapter.js` for Live localStorage keys, alpha gate, endpoints, and user-facing errors.
- `src/live/server.js` for Live API endpoints and environment variables.
- `scripts/postal/*.mjs` and `ladder/policy.json` for Postal operations and policy fields.
- `.github/workflows/*.yml` for workflow names, triggers, and permissions.

## UI Label Match
Current docs now use these exact visible labels where task instructions depend on the UI:
- `Mode`
- `Local`
- `Postal`
- `Live`
- `Warrior A`
- `Warrior B`
- `Warrior Library`
- `Load -> A`
- `Load -> B`
- `Save A`
- `Save B`
- `New`
- `Rename`
- `Duplicate`
- `Delete`
- `Export .red`
- `Import .red`
- `Postal Controls`
- `GitHub Token`
- `Repo Owner`
- `Repo Name`
- `Branch`
- `Live Base URL`
- `Live Alpha Enabled`
- `Submit Author Login`
- `Warrior A Owner`
- `Warrior B Owner`
- `Match ID`
- `Save Postal Config`
- `Save Live Config`
- `Submit A`
- `Submit B`
- `Queue A vs B`
- `Check Status`
- `Load Leaderboard`
- `Load Replay`
- `Compile`
- `Compile + Play`
- `Step`
- `Play`
- `Pause`
- `Reset`
- `Copy Share Link`
- `Speed`
- `Frame`

## Behavior Match
- Postal docs match current GitHub Contents API behavior: warrior source/manifests are written under `warriors/<owner>/`, queue is `ladder/match-queue.json`, results are read from `results/matches/`, replays from `replays/`, and leaderboard from `ladder/current.json`.
- Postal troubleshooting uses current user-facing errors from `postalAdapter.js` and policy constraints from `ladder/policy.json`.
- Live docs match the alpha gate: `quarrel.live.alpha` must be `1`, and `Live` remains disabled by default in `MODE_FLAGS`.
- Live docs match current endpoints: `/api/live/health`, `/api/live/warriors`, `/api/live/matches`, `/api/live/matches/<matchId>`, `/api/live/replays/<matchId>`, `/api/live/leaderboard`, and optional `/api/live/jobs/process-one`.
- Admin docs match current workflow names: `Postal Validate Warriors` and `Postal Run Matches`.

## Remaining Drift Risks
- UI copy lives inline in `src/main.js`; docs can drift if labels change without a docs update.
- GitHub token scope wording may need adjustment when OAuth or GitHub App auth replaces the temporary alpha token path.
- Live alpha guidance should be revisited before any public exposure because security and storage are intentionally alpha-grade.
- Sprint 3 should repeat this check after wiki/bootstrap pages are created.
