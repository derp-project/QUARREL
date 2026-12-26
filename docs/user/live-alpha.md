# Live Alpha

Audience: developers.
Purpose: run the experimental Live mode on your own machine.

**There is no Live server to play on.** Nobody runs one, so there is nothing to join or be invited to. For ranked play, [fight for the hill](./postal-playtest.md); for instant battles, use [Local mode](./local-play.md).

## What It Is
Live sends both warriors to a small HTTP server, which plays the match and returns a replay for your browser to verify.

It has no authentication and accepts requests from any website, so never expose it to the internet. The server only accepts connections from your own machine.

## Run It
From the repository root, in one terminal:

```sh
export QUARREL_LIVE_DATA_DIR="$HOME/quarrel-live-data"   # otherwise it changes the tracked live-data/db.json
npm run live:init
LIVE_ENABLE_PROCESS_ENDPOINT=1 npm run live:server
```

In another, run `npm run dev` and open the URL it prints. Then:

1. Open `Configuration`, then its `Postal` tab, then `Advanced`.
2. Leave `Live Base URL` at `http://127.0.0.1:8787`, set `Live Alpha Enabled` to `Enabled`, and click `Save`.
3. Set `Mode` to `Live` and click `Use Ranked Rules`. Live refuses any others.
4. Open `Arena` and click `Compile + Play`.

`LIVE_ENABLE_PROCESS_ENDPOINT=1` lets the browser start its own match. Without it, `npm run live:worker` plays whatever is queued and exits, but the browser waits only a few seconds, so it usually gives up first.

The server's other settings are in the [configuration reference](../dev/product/config-reference.md).

## If It Doesn't Work
Errors appear in `System Feed` on the `Arena` tab.

| What you see | What to do |
| --- | --- |
| Nothing happens | The browser probably can't reach the server. Check that it is running and that `Live Base URL` is right; the browser console has the error. |
| `Live match did not complete within local alpha polling window` | Restart the server with `LIVE_ENABLE_PROCESS_ENDPOINT=1`. |
| `Ranked matches must use the koth-94nop rules` | Click `Use Ranked Rules`. |
| `rate limit exceeded` | Wait a minute; the default is 120 requests a minute. |
