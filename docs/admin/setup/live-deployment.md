# Run Your Own Live Server

Audience: developers.

Live is an experimental mode that uses a server instead of GitHub. Nobody hosts one. This page gets one running on your own machine; [Live alpha](../../user/live-alpha.md) covers the browser side.

**Don't put it on the internet.** It has no logins, so it only accepts connections from your own machine. The [security notes](../security/live-security-baseline.md) list what else is missing.

## Start It
Keep the data outside the repository, because `live-data/` is tracked by Git:

```sh
export QUARREL_LIVE_DATA_DIR="$HOME/quarrel-live"
npm run live:init
LIVE_ENABLE_PROCESS_ENDPOINT=1 npm run live:server
```

Check it with `curl http://127.0.0.1:8787/api/live/health`. Then run `npm run dev` in another terminal, turn on Live in the browser, and click `Use Ranked Rules`: the server refuses any other settings.

## Who Plays The Matches
A submitted match waits in a queue until something plays it:

- With `LIVE_ENABLE_PROCESS_ENDPOINT=1`, the browser asks the server to play the next match as soon as it has queued one.
- `npm run live:worker` plays up to 20 waiting matches and exits. Run it from a terminal with the same `QUARREL_LIVE_DATA_DIR`. It isn't a daemon, and the browser gives up after a few seconds, so on its own it suits scripts that call the API better than the page.

Avoid running the worker while the server is busy. Both rewrite the same `db.json` without locking, so one can undo the other's changes.

## Endpoints
| Request | Purpose |
| --- | --- |
| `GET /api/live/health` | Counts of warriors, matches and jobs |
| `POST /api/live/warriors` | Submit a warrior |
| `POST /api/live/matches` | Queue a match |
| `GET /api/live/matches/<matchId>` | Status and result |
| `GET /api/live/replays/<matchId>` | Replay |
| `GET /api/live/leaderboard` | Ratings |
| `POST /api/live/jobs/process-one` | Play the next match, if enabled |

Payloads are described in [contracts](../../dev/architecture/contracts-v1.md), and environment variables in the [config reference](../../dev/product/config-reference.md#live-environment-variables).
