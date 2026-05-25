# Live Alpha Feedback + Rollback Plan

Status: Sprint 7 baseline.

## Feedback Loop
1. Collect alpha user reports:
- issue template: `live-alpha-bug`
- fields: mode, request timestamp, matchId, expected vs actual

2. Collect operational signals:
- API health stats (`/api/live/health`)
- worker outcomes (`live:worker` logs)
- queue growth and failed job counts

3. Review cadence:
- daily triage during initial alpha week
- weekly stabilization thereafter

## Rollback Triggers
- sustained job failure rate > 10%
- replay/result contract validation failures
- queue growth without drain for multiple cycles
- critical API regressions impacting Local/Postal paths

## Rollback Actions
1. Disable live alpha exposure:
- set `quarrel.live.alpha` to `0` in tester guidance
- keep `MODE_FLAGS.live.enabled` false by default

2. Stop worker:
- pause `npm run live:worker` schedules

3. Preserve evidence:
- snapshot `live-data/db.json`
- archive relevant logs

4. Return testers to Postal path:
- publish known-good fallback instructions

## Recovery Criteria
- root cause fixed
- parity tests pass
- manual smoke test for submit -> queue -> complete -> replay succeeds
