# Live Deployment Notes (Alpha)

Topology: `apache/nginx` edge + Live API + Live worker.

## Reference Topology
1. Edge (`apache` or `nginx`)
- Terminates TLS
- Serves built frontend (`dist/`)
- Reverse proxies `/api/live/*` to Live API service
- Applies coarse request rate limits

2. Live API service
- Command: `npm run live:server`
- Default bind: `127.0.0.1:8787`
- Handles submission, queueing, status, leaderboard, replay read APIs

3. Live worker service
- Command: `npm run live:worker`
- Processes queued jobs from `live-data/db.json`
- Can be run on cron/systemd interval for alpha

## Example nginx Snippet
```nginx
location /api/live/ {
  proxy_pass http://127.0.0.1:8787;
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
}
```

## Minimal Runbook
1. Initialize store: `npm run live:init`
2. Start API: `npm run live:server`
3. Start worker loop (external scheduler or repeated invocation):
- e.g. run `npm run live:worker` every few seconds/minutes in alpha
4. Monitor:
- API health: `GET /api/live/health`
- queue depth via health stats

## Notes
- For alpha simplicity, datastore is file-backed (`live-data/db.json`).
- Move to transactional DB before larger-scale public rollout.
- For browser testing, see `docs/user/live-alpha.md`.
- For exact Live env vars and browser localStorage keys, see `docs/dev/product/config-reference.md`.
