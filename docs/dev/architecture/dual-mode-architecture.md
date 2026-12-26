# QUARREL Mode Architecture

Status: accepted. Postal is running; Live is experimental code with no server.

## Product Statement
QUARREL is one product with one deterministic simulator core and one playback UI, exposed through three modes:
- **Local**: plays a match in the browser, unranked.
- **Postal** (primary): a ranked hill, with GitHub as the backend.
- **Live** (experimental): a ranked ladder behind an HTTP API, for development on your own machine.

## Non-Negotiables
- Determinism is the core brand promise.
- The browser is never the source of a ranked result. It can only re-run one to check it.
- The simulator core knows nothing about modes or networks and has no side effects.
- Mode adapters are thin orchestration layers over the same core.
- Every ranked result records its simulator version.

## Adapter Boundary
The page uses a mode adapter from `src/modes/adapters/` with these methods:
- `compileAndRunFromEditor({ warriorA, warriorB, settings, seed })`
- `submitWarrior(submission)`
- `requestMatch(spec)`
- `getMatchStatus(matchId)`
- `getReplay(matchId)`
- `getLeaderboard()`

Problems come back as `{ ok: false, errors: [...] }`; that includes methods a mode doesn't support. `compileAndRunFromEditor` and `getReplay` return a `player` for the playback UI.

## Postal Mode
A player submits a warrior by opening a GitHub issue. A workflow plays it against everyone on the hill and pushes the results, and the page reads them and re-runs any battle to verify it. [ADR 0002](./adr/0002-postal-hill-and-issue-intake.md) covers the data, scoring and consequences; [Postal Adapter](./postal-adapter-config.md) covers the browser side.

- Strengths: no server to run, and a public record of everything.
- Tradeoffs: replies take minutes, and GitHub's limits apply.

## Live Mode
The page sends warriors and a match request to `src/live/server.js`, which queues a job. The job runs in `scripts/live/worker.mjs`, which empties the queue and exits, or in the server itself if its process endpoint is enabled. The page polls for the result, then re-runs the replay to verify it. Payloads follow [Contracts v1](./contracts-v1.md).

- Strengths: results in seconds.
- Tradeoffs: someone has to run, secure and pay for a server. The code has no authentication and keeps its data in one JSON file, so don't expose it.
