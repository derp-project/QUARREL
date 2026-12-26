# Troubleshooting

Audience: whoever runs the hill, and developers. Players should start with [Fight For The Hill](../../user/postal-playtest.md#if-something-goes-wrong).

## A Submission Gets No Reply
1. Is the `Postal` workflow enabled, and did it run? If not, enable it on the Actions tab, then run it by hand.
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

## Live Won't Play
Only for people [running their own Live server](../setup/live-deployment.md). There is no public one.

| What you see | What to do |
| --- | --- |
| `Live mode is alpha-gated` | On the `The Hill` tab, open `Advanced`, set `Live Alpha Enabled` to `Enabled` and click `Save`. |
| `Ranked matches must use the ... rules` | Click `Use Ranked Rules`. |
| `Live match did not complete within local alpha polling window` | Nothing played the match in time. Start the server with `LIVE_ENABLE_PROCESS_ENDPOINT=1`. If it was already on, look for a `lastError` in `db.json`. |
| `rate limit exceeded` | Wait a minute, or raise `LIVE_RATE_LIMIT_MAX_REQ`. |
| `match not found` or `replay not found` | The match is in another data folder or was never played. Check `QUARREL_LIVE_DATA_DIR` and `Live Base URL`. |
| No answer at all | Check `GET /api/live/health`, and that `Live Base URL` has the right port. |

## Local Play Fails
1. Read the `System Feed` on the `Arena` tab; compile errors appear there.
2. Load two built-in warriors from the `Warrior Library` and click `Use Ranked Rules`. If they play, the problem is in the warrior.
3. If a shared link doesn't load, ask for it again. Chat apps sometimes cut long links short.
4. If the built-ins fail too, note any errors in the browser console and run `npm test`.
