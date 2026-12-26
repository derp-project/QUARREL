# Config Reference

Audience: admins and developers.
Purpose: collect the current policy files, browser config keys, feature flags, and environment variables in one place.

## Postal Browser Config

| Key | UI field | Default | Notes |
| --- | --- | --- | --- |
| `quarrel.postal.repoOwner` | `Repo Owner` | `POSTAL_HOME.owner` | Set both to use a fork that runs its own hill. |
| `quarrel.postal.repoName` | `Repo Name` | `POSTAL_HOME.repo` | |

Postal stores no credentials. The page deletes `quarrel.postal.token`, which earlier versions saved.

## Hill Limits

Source of truth: `ladder/policy.json` on `main`, read by `scripts/postal/lib/policy.mjs`.

| Field | Value | Meaning |
| --- | --- | --- |
| `hillSize` | `20` | Warriors on the hill. |
| `roundsPerPairing` | `100` | Rounds against each opponent. Applies to new challenges only. |
| `maxWarriorSourceBytes` | `20000` | Largest source accepted. The page has its own copy of this limit in `postalAdapter.js`. |
| `maxWarriorsPerOwner` | `3` | Warriors one account can have on the hill. |
| `maxSubmissionsPerOwnerDay` | `5` | Accepted submissions per account in 24 hours. Rejected ones don't count. |

Match rules are not a policy setting. Postal and Live both use `RANKED_RULESET` in `src/simulator/rulesets.js`. `MATCH_LIMITS` in `src/simulator/limits.js` caps what Local play and replays can use.

## Postal Environment Variables

GitHub Actions sets `GITHUB_TOKEN` (from the workflow), `GITHUB_REPOSITORY`, `GITHUB_API_URL`, `GITHUB_SERVER_URL`, `GITHUB_REF_NAME` and `RUNNER_TEMP`. These are for tests and forks:

| Variable | Default | Meaning |
| --- | --- | --- |
| `POSTAL_REMOTE` | The repository | Git remote that holds the results. |
| `POSTAL_LADDER_BRANCH` | `ladder` | Branch that holds the results. The page always reads `ladder`. |
| `POSTAL_POLICY_FILE` | `ladder/policy.json` | Limits to use. |

## Workflows

| Workflow | Runs on | Can write | Purpose |
| --- | --- | --- | --- |
| `postal.yml` | New submissions, hourly, by hand | Contents, issues, Actions | Referee every open submission. |
| `pages.yml` | Pushes to `main`, by hand | Pages | Test, build and publish the app. |
| `ci.yml` | Pull requests, pushes to `main` | Nothing | Run `npm test` and `npm run build`. |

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
| `GITHUB_SHA` | forty zeroes fallback | Live result generation | Commit provenance in generated results. |

## Live Data Files

Source of truth: `live-data/`.

| Path | Purpose |
| --- | --- |
| `live-data/schema.json` | File-backed alpha datastore shape. |
| `live-data/db.json` | Alpha data for warriors, matches, jobs, replays, and ratings. |

`live-data/db.json` is convenient for alpha testing but not a production database.
