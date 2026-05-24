# Postal Adapter Config (Current MVP State)

The Postal adapter reads configuration from browser `localStorage`.

## Keys
- `quarrel.postal.token`
- `quarrel.postal.repoOwner`
- `quarrel.postal.repoName`
- `quarrel.postal.branch` (optional, defaults to `main`)

## Current Capabilities
- `submitWarrior(submission)` writes warrior `.red` + manifest `.json` into `warriors/<owner>/`
- `requestMatch(spec)` appends to `ladder/match-queue.json` and dispatches `postal-run-matches.yml`
- `getMatchStatus(matchId)` checks `results/matches/` and queue fallback
- `getReplay(matchId)` reads `replays/<matchId>.json`
- `getLeaderboard()` reads `ladder/current.json`

## Known Gaps
- No dedicated in-UI auth/config manager yet
- No OAuth flow wiring yet
- No workflow artifact pagination/log viewer yet

## Related Docs
- `docs/dev/CONFIG_REFERENCE.md`
- `docs/user/POSTAL_PLAYTEST_WALKTHROUGH.md`
- `docs/admin/PLAYTEST_CHECKLIST.md`
