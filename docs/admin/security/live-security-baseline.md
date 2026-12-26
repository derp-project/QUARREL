# Live Security Notes

Live is experimental code for your own machine, not a service to expose. These are the protections it has, and the ones it doesn't. To run it, see [Run Your Own Live Server](../setup/live-deployment.md).

## What It Has
- It listens on `127.0.0.1` only, so other machines can't reach it.
- Request bodies are limited to 64 KB (`LIVE_BODY_LIMIT_BYTES`).
- Each IP address gets 120 requests a minute (`LIVE_RATE_LIMIT_MAX_REQ`, `LIVE_RATE_WINDOW_MS`). The counts are in memory, so a restart clears them.
- Submissions and matches are checked by `src/contracts/v1/validators.js`, and matches must use the ranked rules.
- Repeating a match request with the same `matchId` or `Idempotency-Key` returns the first one.
- A failing match is tried 3 times, at least 15 seconds apart, then marked `failed`.

## What It Lacks
- **Authentication.** Anyone who can reach the port can submit warriors under any name, replace someone else's, and queue matches.
- **Origin checks.** It sends `Access-Control-Allow-Origin: *`, so any website open in your browser may be able to call it.
- **Proxy support.** It ignores `X-Forwarded-For`, so everyone behind a reverse proxy shares one rate limit.
- **Safe storage.** The server and worker rewrite one JSON file without locking or transactions.
- **Isolation.** With `LIVE_ENABLE_PROCESS_ENDPOINT=1`, matches run inside the API server and block it until they finish.

All of these would need fixing before anyone hosted it.
