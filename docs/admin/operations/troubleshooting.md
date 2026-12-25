# Troubleshooting Decision Trees

Audience: admins and developers supporting alpha testers.
Purpose: turn common QUARREL failures into quick next actions.

## Auth Or GitHub Token Failure
Symptoms:
- Postal action returns `Postal mode not configured`.
- GitHub API returns `401`, `403`, or `Resource not accessible by integration`.
- Tester cannot submit warrior or queue match.

Decision tree:
1. Did the tester click `Save Postal Config` after entering token/repo/branch?
2. Does `Repo Owner` contain only the owner/org and `Repo Name` contain only the repo name?
3. Does the token have write access to repository contents for the target repo/branch?
4. Does branch protection allow the token or GitHub Actions path being used?
5. If workflow dispatch fails but queue write succeeds, manually dispatch `postal-run-matches.yml` or use the manual fallback.

Do not ask testers to paste tokens into bug reports.

## Queue Failure
Symptoms:
- `Queue is full`.
- `Requester pending cap hit`.
- Status stays `queued` longer than expected.

Decision tree:
1. Check `ladder/match-queue.json.pending.length`.
2. Compare queue depth with `ladder/policy.json.maxQueueSize`.
3. For requester caps, check recent pending entries by `requestedBy` over the last 24 hours.
4. Check `Postal Run Matches` workflow status.
5. If workflow is failing, inspect logs for validation/execution errors.
6. If workflow is healthy but cadence is too slow, temporarily reduce scheduler budget or run manual fallback.

## Workflow Failure
Symptoms:
- GitHub Actions run fails.
- No result commit appears after queue entries are added.
- Artifacts are missing.

Decision tree:
1. Identify failing step: `Adjudicate and publish` (schedule, run, snapshot, commit, push) or artifact upload. A bad match does not fail the workflow; look for `status: "failed"` in `results/matches/<match-id>.json`.
2. If install fails, check Node version and lockfile state.
3. If validation fails, inspect warrior manifest/source and policy limits.
4. If run fails, inspect missing warrior source, invalid `MatchSpec`, parser errors, or replay/result contract errors.
5. If commit/push fails, check workflow `contents: write` permission and branch protection.
6. If upload fails but commit succeeds, canonical repo replay files are still the durable tier.

## Replay Failure
Symptoms:
- `Replay not found`.
- Replay loads but integrity looks suspicious.
- `Load Replay` fails after status says completed.

Decision tree:
1. Confirm `results/matches/<match-id>.json` exists.
2. Confirm result `replayRef.storage.uri` points to `replays/<match-id>.json`.
3. Confirm `replays/<match-id>.json` exists.
4. Confirm `replays/index.json` has the match and matching `traceSha256`.
5. A verification error means re-running the match did not reproduce the published result. Check the Git history of the replay and result files for edits, and compare `simulatorVersion` with the deployed app.
6. If the replay file is missing but result exists, preserve evidence and rerun from a known-good queue/result state rather than hand-editing ranked data.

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
3. Reset settings to `Core Size=128`, `Max Cycles=600`, `Process Limit=32`, `Seed=0`.
4. If a shared URL fails, ask for the full URL again; chat clients may truncate long links.
5. If built-ins fail, capture browser console errors and run `npm test` locally.
