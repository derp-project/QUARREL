# Live Alpha Guide

Audience: invited alpha testers and developers.
Purpose: explain how to use Live mode when an operator has explicitly enabled it.

## What Live Alpha Means
Live mode sends submissions and match requests to a running QUARREL API and worker. It is intended for low-latency experiments, not broad public ranked play yet.

Use Live only when:
- An operator has given you a Live API base URL.
- You understand this is alpha infrastructure.
- You can fall back to Local or Postal if the API is unavailable.

## Prerequisites
- QUARREL web client.
- Live API running at a known `Live Base URL`.
- Live worker running or a local alpha server with process endpoint enabled.
- Operator approval to enable Live alpha.

## Enable Live In The Browser
1. Open QUARREL.
2. On the `Postal` tab, open `Advanced` and set `Live Base URL` to the operator-provided value, for example `http://127.0.0.1:8787` for local alpha.
3. Set `Live Alpha Enabled` to `Enabled`.
4. Click `Save Live Config`.
5. Refresh the page if `Mode` still shows `Live (coming soon)`.
6. Select `Live` in `Mode`.

## Run A Live Match
1. Load or write warriors in `Warrior A` and `Warrior B`.
2. Confirm `Mode` is `Live`.
3. Click `Compile + Play`.
4. Wait for the API/worker to submit, queue, process, and return the replay.

Expected result:
- A replay loads into the same playback UI used by Local mode.
- Live leaderboard/replay/status actions use the Live API, not GitHub.

## Local Operator Quick Start
For local development only:
1. Run `npm run live:init`.
2. Start the API with `LIVE_ENABLE_PROCESS_ENDPOINT=1 npm run live:server` if you want the browser to trigger one local job directly.
3. Alternatively, start the API normally and run `npm run live:worker` repeatedly or on a scheduler.
4. Use `http://127.0.0.1:8787` as `Live Base URL`.

## Common Errors
- `Live mode is alpha-gated`: set `Live Alpha Enabled` to `Enabled`, click `Save Live Config`, and refresh.
- `Live mode base URL missing`: save a valid `Live Base URL`.
- `rate limit exceeded`: wait for the operator-defined rate-limit window to reset.
- `match not found`: the match was not queued in the current Live datastore or the wrong base URL is configured.
- `replay not found`: the worker has not completed the match or the datastore was reset.
- `process endpoint disabled`: local convenience processing requires `LIVE_ENABLE_PROCESS_ENDPOINT=1`; otherwise run the worker separately.

## Fallback
If Live alpha is unstable:
1. Switch `Mode` to `Local` for immediate warrior testing.
2. Use Postal mode for authoritative asynchronous playtests.
3. Include the Live base URL, timestamp/timezone, and `matchId` in any bug report.
