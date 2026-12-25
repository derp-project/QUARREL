# Config Reference

Audience: admins and developers.
Purpose: collect the current policy files, browser config keys, feature flags, and environment variables in one place.

## Postal Browser Config

The Postal adapter reads these browser localStorage keys:

| Key | UI field | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `quarrel.postal.token` | `GitHub Token` | Yes | none | Temporary alpha token used for GitHub Contents API writes and workflow dispatch. |
| `quarrel.postal.repoOwner` | `Repo Owner` | Yes | none | Owner or org of the canonical/test repo. |
| `quarrel.postal.repoName` | `Repo Name` | Yes | none | Repository name only, not `owner/repo`. |
| `quarrel.postal.branch` | `Branch` | No | `main` | Branch used for reads, writes, and workflow dispatch. |

Safety notes:
- Use a test repo or fork for playtests unless the operator explicitly directs testers to the canonical repo.
- Treat the token like a password; do not paste it into issue reports, screenshots, commits, or shared links.
- Prefer the narrowest GitHub token scope that can read/write repository contents and dispatch workflows for the playtest repo.

## Postal Policy File

Source of truth: `ladder/policy.json`.

| Field | Current value | Used by | Meaning |
| --- | --- | --- | --- |
| `maxWarriorSourceBytes` | `20000` | `postal:validate-warriors` | Maximum `.red` source size per warrior. |
| `maxWarriorsPerOwner` | `12` | `postal:validate-warriors` | Maximum warrior manifests per owner login. |
| `maxQueueSize` | `500` | Postal browser adapter, scheduler | Maximum pending queue entries before new queue requests are rejected. |
| `maxScheduledMatchesPerRun` | `20` | `postal:schedule-matches` | Default scheduled round-robin candidate budget per scheduler run. |
| `maxPendingPerRequesterDay` | `25` | Postal browser adapter | Per-requester pending match cap over the last 24 hours. |
| `maxCoreSize` | `8192` | Postal browser adapter, `postal:run-matches` | Largest `coreSize` for a ranked match. |
| `maxTurns` | `160000` | Same | Largest `maxCycles`. The standard 80,000 cycles is 160,000 turns here. |
| `maxProcesses` | `8192` | Same | Largest `processLimit`. |

The last three can lower the app's own limits (`MATCH_LIMITS` in `src/simulator/limits.js`) but not raise them. Live always uses the app limits.

Related environment variables:
- `POSTAL_SCHEDULER_POLICY`: scheduler policy name; currently `round_robin_sample`.
- `POSTAL_SCHEDULER_BUDGET`: override scheduler budget; defaults to `maxScheduledMatchesPerRun`.
- `POSTAL_MATCH_BUDGET`: max queued matches processed by `postal:run-matches`; defaults to `50`.

## Postal Workflows

Source of truth: `.github/workflows/`.

| Workflow | Triggers | Permissions | Purpose |
| --- | --- | --- | --- |
| `postal-validate-warriors.yml` | pull request path filters, manual dispatch | `contents: read` | Validate warrior manifests and source files. |
| `postal-run-matches.yml` | manual dispatch, 30-minute cron, selected pushes | `contents: write` | Schedule matches, run queued matches, snapshot season, upload artifacts, commit results. |
| `ci.yml` | pull requests, pushes to `main` | `contents: read` | Run `npm test` and `npm run build`. |

## Live Browser Config

The Live adapter reads these browser localStorage keys:

| Key | UI field | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `quarrel.live.baseUrl` | `Live Base URL` | Yes for Live | `http://127.0.0.1:8787` | Base URL for `/api/live/*` requests. |
| `quarrel.live.alpha` | `Live Alpha Enabled` | Yes for Live | `0` | Set to `1` to enable Live in the mode selector. |

Live is intentionally alpha-gated. Keep `MODE_FLAGS.live.enabled` false by default unless the product decision changes.

## Live Environment Variables

| Variable | Default | Used by | Meaning |
| --- | --- | --- | --- |
| `LIVE_PORT` | `8787` | `src/live/server.js` | API bind port on `127.0.0.1`. |
| `LIVE_BODY_LIMIT_BYTES` | `65536` | `src/live/server.js` | Max JSON request body size. |
| `LIVE_RATE_WINDOW_MS` | `60000` | `src/live/server.js` | In-memory rate-limit window. |
| `LIVE_RATE_LIMIT_MAX_REQ` | `120` | `src/live/server.js` | Max requests per IP per window. |
| `LIVE_ENABLE_PROCESS_ENDPOINT` | disabled | `src/live/server.js` | Enables `/api/live/jobs/process-one`; useful only for local alpha convenience. |
| `LIVE_WORKER_MAX_JOBS` | `20` | `scripts/live/worker.mjs` | Max jobs processed per worker invocation. |
| `GITHUB_SHA` | forty zeroes fallback | Postal/Live result generation | Commit provenance in generated results when running under GitHub Actions or equivalent. |

## Live Data Files

Source of truth: `live-data/`.

| Path | Purpose |
| --- | --- |
| `live-data/schema.json` | File-backed alpha datastore shape. |
| `live-data/db.json` | Alpha data for warriors, matches, jobs, replays, and ratings. |

`live-data/db.json` is convenient for alpha testing but not a production database.
