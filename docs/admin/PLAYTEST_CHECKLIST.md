# Postal Playtest Checklist

Audience: QUARREL playtest operators.
Purpose: provide a compact run sheet for preparing, running, and closing a Postal alpha playtest.

## Before The Session
1. Confirm dependencies and tests on the operator machine:
   ```sh
   npm install
   npm test
   ```
2. Confirm required repo paths exist:
   - `warriors/`
   - `results/matches/`
   - `results/runs/`
   - `replays/`
   - `ladder/current.json`
   - `ladder/match-queue.json`
   - `ladder/policy.json`
   - `ladder/seasons/`
3. Confirm workflows exist:
   - `.github/workflows/postal-validate-warriors.yml`
   - `.github/workflows/postal-run-matches.yml`
4. Confirm GitHub Actions is enabled with workflow `Read and write permissions` for result commits.
5. Review `ladder/policy.json` and decide whether limits are appropriate for expected testers.
6. Snapshot starting state:
   - Queue depth from `ladder/match-queue.json`.
   - Current leaderboard entry count from `ladder/current.json`.
   - Replay index count from `replays/index.json`.

## Tester Instructions To Send
- Use a test repo/fork unless the operator explicitly gives canonical repo access.
- Treat the GitHub token like a password.
- Follow `docs/user/POSTAL_PLAYTEST_WALKTHROUGH.md`.
- Report `matchId`, timestamp/timezone, clicked action, expected result, and actual result.

## During The Session
1. Watch GitHub Actions for `Postal Validate Warriors` and `Postal Run Matches` failures.
2. Track queue depth before and after runs.
3. Confirm generated files appear after adjudication:
   - `results/matches/<match-id>.json`
   - `replays/<match-id>.json`
   - `replays/index.json`
   - `ladder/current.json`
4. Confirm testers can click `Check Status`, `Load Replay`, and `Load Leaderboard` successfully.
5. Record workflow run IDs for any failed or suspicious run.

## Manual Fallback
If scheduled workflows are unavailable, run from repo root on a trusted machine:
```sh
npm run postal:validate-warriors
npm run postal:schedule-matches
npm run postal:run-matches
npm run postal:snapshot-season
```

Then inspect and commit intended result artifacts:
- `results/`
- `replays/`
- `ladder/`

Use the manual fallback only from a trusted checkout because ranked outcomes depend on trusted execution.

## Incident Response
If validation fails:
- Inspect the failing warrior manifest/source path.
- Compare failure against `ladder/policy.json` limits.
- Ask the tester to fix source/metadata and resubmit.

If queue stops draining:
- Check workflow status and run logs.
- Confirm `postal-run-matches.yml` has write permission.
- Run manual fallback on a trusted machine if needed.

If replay is missing:
- Confirm result exists in `results/matches/`.
- Confirm replay exists in `replays/`.
- Confirm `replays/index.json` includes the match.
- Rerun `npm run postal:run-matches` only if the queue still contains the match and no authoritative result was published.

If bad results were published:
- Disable scheduled Postal workflow temporarily.
- Preserve `results/`, `replays/`, and `ladder/` evidence.
- Reproduce on a known-good branch.
- Publish correction notes before re-enabling the schedule.

## After The Session
1. Record run IDs, number of submitted warriors, matches processed, failures, and unresolved reports.
2. Confirm queue state is expected.
3. Confirm replay index and replay files agree.
4. Snapshot season state if it did not run automatically:
   ```sh
   npm run postal:snapshot-season
   ```
5. Add follow-up items to docs/dev sprint notes or issue tracker.
