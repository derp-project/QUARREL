# Troubleshooting Decision Trees

Audience: admins and developers supporting alpha testers.
Purpose: turn common QUARREL failures into quick next actions.

## A Submission Gets No Reply
1. Is the `Postal` workflow enabled, and did it run? If not, run it from the Actions tab.
2. Does the issue contain the heading `### Warrior source`? Without it, the referee treats it as an ordinary issue.
3. Does the log show `#<issue> failed`? That submission stays open and is retried hourly. Common causes:
   - A push to `ladder` was refused. Check the rules on that branch.
   - Someone else changed `ladder` during the battles. The next run starts from the new state.
   - `No record of submission X playing submission Y`: `hill.json` was edited to include warriors that never fought.
   - A warrior on the hill no longer assembles after a simulator change. Remove it, or start a new hill.

## A Battle Won't Play
1. `Verification failed`: compare `challenges/<thousands>/<issue>.json` with its Git history for edits.
2. `plays it differently`: the battle predates a simulator change. Compare `simulatorVersion` with the deployed app.
3. `is missing at commit`: the history of `ladder` was rewritten.

## Live Alpha Failure
Symptoms:
- `Live mode is alpha-gated`.
- `Live mode base URL missing`.
- `rate limit exceeded`.
- `match not found` or `replay not found`.

Decision tree:
1. Confirm tester has permission to use Live alpha.
2. Confirm `Live Alpha Enabled` is set to `Enabled` and saved.
3. Confirm `Live Base URL` points to the correct API.
4. Check `GET /api/live/health`.
5. Run `npm run live:worker` if jobs are pending.
6. If local convenience processing is expected, confirm API was started with `LIVE_ENABLE_PROCESS_ENDPOINT=1`.
7. If instability continues, disable Live alpha and route testers to Postal.

## Local UI Failure
Symptoms:
- `Compile + Play` does not produce a match.
- `Diagnostics` shows parser or runtime errors.
- Shared URL fails to load.

Decision tree:
1. Try built-in warriors to separate app issues from warrior-source issues.
2. Check `Diagnostics` for parser/assembler errors.
3. Click `Use Ranked Rules` and set `Seed=0`.
4. If a shared URL fails, ask for the full URL again; chat clients may truncate long links.
5. If built-ins fail, capture browser console errors and run `npm test` locally.
