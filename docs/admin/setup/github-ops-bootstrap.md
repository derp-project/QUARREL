# QUARREL GitHub Ops Bootstrap

This guide covers how to stand up and operate QUARREL's GitHub-driven Postal mode, including early manual equivalents.

## 1) Repository Baseline
Required paths in default branch:
- `warriors/`
- `results/matches/`
- `results/runs/`
- `replays/`
- `ladder/` (`current.json`, `match-queue.json`, `policy.json`, `seasons/`)

Required workflows:
- `.github/workflows/postal-validate-warriors.yml`
- `.github/workflows/postal-run-matches.yml`

## 2) Branch Protection (Recommended)
Apply to default branch:
- Require pull request reviews for direct human edits to rules/workflows.
- Require status checks to pass before merge:
  - `Postal Validate Warriors`
- Restrict force-pushes.

Note:
- The `postal-run-matches` workflow commits machine-generated artifacts to default branch.
- Ensure this bot-driven write path is permitted.

## 3) Actions Permissions
Repository settings:
- Actions: enabled for this repository.
- Workflow permissions: `Read and write permissions` (needed for result commits).
- Allow GitHub Actions to create and approve pull requests only if you plan to move result commits into PR-based automation later.

## 4) Scheduled Operations
`postal-run-matches` currently does:
1. schedule matches (`postal:schedule-matches`)
2. run queued matches (`postal:run-matches`)
3. snapshot seasonal ladder (`postal:snapshot-season`)
4. upload artifacts
5. commit result changes

If a player's commit lands first, the job restarts from the new branch tip (up to five attempts).
Each pairing is ranked once per version of the two warriors' source.

Tune cadence via workflow `schedule` and policy settings in `ladder/policy.json`.

## 5) Policy Controls
`ladder/policy.json` drives abuse/throughput controls:
- `maxWarriorSourceBytes`
- `maxWarriorsPerOwner`
- `maxQueueSize`
- `maxScheduledMatchesPerRun`
- `maxPendingPerRequesterDay`

Adjust conservatively during alpha; observe queue metrics before increasing.

## 6) Manual Early-Phase Equivalent
If workflows are unavailable, run locally and push artifacts:
1. `npm run postal:validate-warriors`
2. `npm run postal:schedule-matches`
3. `npm run postal:run-matches`
4. `npm run postal:snapshot-season`
5. Commit and push `results/`, `replays/`, `ladder/`

This is sufficient for initial playtests with trusted participants.

## 7) Incident and Rollback
If Postal operations regress:
1. Disable workflow schedule temporarily.
2. Preserve current artifacts (`results`, `replays`, `ladder`).
3. Run manual process on known-good branch.
4. Re-enable schedule after fix + one successful dry run.

Use:
- `docs/admin/operations/observability.md`
- `docs/admin/operations/playtest-checklist.md`
- `docs/admin/operations/troubleshooting.md`
- `docs/admin/governance/live-alpha-rollback.md`

## 8) Playtest Session Run Sheet
Use `docs/admin/operations/playtest-checklist.md` for each session:
- workflow run IDs
- queue depth before/after
- number of matches processed
- user-reported issues
- manual fallback notes
