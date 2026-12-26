# Stopping A Live Server

There is no hosted Live server to roll back. If you are [running your own](../setup/live-deployment.md) and want to stop:

1. Stop `npm run live:server`, and anything that runs `npm run live:worker`.
2. Keep a copy of `db.json` from your `QUARREL_LIVE_DATA_DIR` if you want to investigate a problem. Failed jobs record their `lastError` there.
3. In the browser, open `Advanced` on the `The Hill` tab, set `Live Alpha Enabled` to `Disabled` and click `Save`.

To start again with no data, point `QUARREL_LIVE_DATA_DIR` at an empty folder. Local and Postal don't depend on Live.

Live stays off for everyone else as long as `MODE_FLAGS.live.enabled` is `false` in `src/modes/adapters/index.js`.
