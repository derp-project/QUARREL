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
| `maxWarriorsPerOwner` | `5` | Warriors one account can have on the hill. |
| `maxSubmissionsPerOwnerDay` | `20` | Accepted submissions per account in 24 hours. Rejected ones don't count. |

Match rules are not a policy setting. Postal and Live both use `RANKED_RULESET` in `src/simulator/rulesets.js`. `MATCH_LIMITS` in `src/simulator/limits.js` caps what Local play and replays can use.

## Postal Environment Variables

GitHub Actions sets `GITHUB_TOKEN` (from the workflow), `GITHUB_REPOSITORY`, `GITHUB_API_URL`, `GITHUB_SERVER_URL`, `GITHUB_REF_NAME` and `RUNNER_TEMP`. These are for tests and forks:

| Variable | Default | Meaning |
| --- | --- | --- |
| `POSTAL_REMOTE` | The repository | Git remote that holds the results. |
| `POSTAL_LADDER_BRANCH` | `ladder` | Branch that holds the results. The page always reads `ladder`. |
| `POSTAL_POLICY_FILE` | `ladder/policy.json` | Limits to use. |
| `POSTAL_SITE_URL` | `https://<owner>.github.io/<repo>/` | Where the links in replies go. Needs the final slash. |

## Trainer Environment Variables

| Variable | Default | Meaning |
| --- | --- | --- |
| `QUARREL_TRAIN_DIR` | `.train` | Where `npm run train` keeps its copy of the hill. |
| `QUARREL_RAW_URL` | `https://raw.githubusercontent.com` | Where it downloads the hill from. For tests. |

## Workflows

| Workflow | Runs on | Can write | Purpose |
| --- | --- | --- | --- |
| `postal.yml` | New submissions, hourly, by hand | Contents, issues, Actions | Referee every open submission. |
| `pages.yml` | Pushes to `main`, by hand | Pages | Test, build and publish the app. |
| `ci.yml` | Pull requests, pushes to `main` | Nothing | Run `npm test` and `npm run build`. |

## Saved Page State

| Key | Contents |
| --- | --- |
| `quarrel.uiState.v1` | Mode, match settings, seed and speed. The open tab is in the address instead: `#hill`, `#arena`, `#workshop` or `#how`. |
| `quarrel.warriorLibrary.v1` | The warrior library, including custom warriors. |

## Live Browser Config

Live is experimental code for running on your own machine; there is no public server. These fields are under `Advanced` on the `The Hill` tab:

| Key | UI field | Default | Notes |
| --- | --- | --- | --- |
| `quarrel.live.baseUrl` | `Live Base URL` | `http://127.0.0.1:8787` | Base URL for `/api/live/*` requests. |
| `quarrel.live.alpha` | `Live Alpha Enabled` | `0` | Set to `1` to enable Live and show the `Mode` menu. |

Keep `MODE_FLAGS.live.enabled` false in `src/modes/adapters/index.js`.

## Live Environment Variables

| Variable | Default | Used by | Meaning |
| --- | --- | --- | --- |
| `LIVE_PORT` | `8787` | `src/live/server.js` | API port. The server listens on `127.0.0.1` only. |
| `LIVE_BODY_LIMIT_BYTES` | `65536` | `src/live/server.js` | Max JSON request body size. |
| `LIVE_RATE_WINDOW_MS` | `60000` | `src/live/server.js` | In-memory rate-limit window. |
| `LIVE_RATE_LIMIT_MAX_REQ` | `120` | `src/live/server.js` | Max requests per IP per window. |
| `LIVE_ENABLE_PROCESS_ENDPOINT` | disabled | `src/live/server.js` | Set to `1` to enable `/api/live/jobs/process-one`, which the page calls to play its match at once. |
| `QUARREL_LIVE_DATA_DIR` | `live-data/` | `src/live/datastore.js` | Where Live keeps its data. `npm test` uses a temporary folder. |
| `LIVE_WORKER_MAX_JOBS` | `20` | `scripts/live/worker.mjs` | Max jobs processed per worker invocation. |
| `GITHUB_SHA` | forty zeroes fallback | Live result generation | Commit provenance in generated results. |

## Live Data Files

Source of truth: `live-data/`.

| Path | Purpose |
| --- | --- |
| `live-data/schema.json` | Description of the datastore. |
| `live-data/db.json` | Warriors, matches, jobs, replays, and ratings. |

`live-data/db.json` is tracked by git, so set `QUARREL_LIVE_DATA_DIR` when you run Live.

## Test Environment Variables

`UPDATE_GOLDEN=1` makes `tests/goldenTraces.test.js` rewrite its fixtures instead of checking them.
