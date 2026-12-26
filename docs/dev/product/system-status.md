# Current System Status And Known Limits

Audience: players, admins, and developers.
Purpose: describe what works right now and what doesn't.

Status date: 2026-12-26.

## Modes

| Mode | Status | Best use | Who decides the result | Main limits |
| --- | --- | --- | --- | --- |
| Local | Supported | Writing and testing warriors | Your browser | Not ranked; matches aren't saved. |
| Postal | Running at [derp-project/QUARREL](https://derp-project.github.io/QUARREL/) | Ranked play for a place on the hill | A GitHub workflow, which publishes every battle | Replies take minutes; needs a GitHub account to submit. |
| Live | Experimental code; no server is running | Development on your own machine | A server and worker you run | Off by default; no authentication. |

## What Works Now
- Edit, paste, save, import and export warriors, or load built-in ones from `Warrior Library`.
- Configure core size, max cycles, process limit, warrior length, starting distance, start policy, instruction set and seed.
- Play a match, scrub through it, and see who owns each cell.
- Copy a share link containing both warriors and the settings.
- Submit warriors to the hill through a GitHub issue, with no token.
- See the hill, and re-run and verify any round between two warriors on it.

## Postal Known Limits
- Results take a minute to appear, or up to five when GitHub's API limit is used up, because GitHub caches them.
- Battles recorded by an older `simulatorVersion` play only if the current simulator gives the same result.
- Several accounts can cooperate; see the [trust model](../../admin/security/postal-auth-trust-model.md#known-weak-spots).

## Live Known Limits
- There is no authentication, and any website can call the API (CORS is open). The server listens on `127.0.0.1` only; don't expose it.
- All data is in one JSON file, with nothing to stop the server and worker overwriting each other's changes.
- `npm run live:worker` plays what is queued and exits. The page waits only a few seconds, so for browser play start the server with `LIVE_ENABLE_PROCESS_ENDPOINT=1`.
- Only matches using the ranked rules are accepted.

## Deployment And Tests
- The `Pages` workflow tests, builds and publishes `main` to GitHub Pages. `npm run build` writes the same static app to `dist/`, for any web server.
- The `CI` workflow runs `npm test` and `npm run build` on every pull request, and `main` requires both to pass.
- Tests cover the simulator, parser and assembler, contracts, mode adapters, the Postal referee from issue to reply, replays, the warrior library and share links.
- `icws-94` behavior is checked against battles recorded from pMARS 0.9.5.

## Related Docs
- [Player docs](../../user/index.md)
- [Admin docs](../../admin/index.md)
- [Config reference](./config-reference.md)
- [Mode architecture](../architecture/dual-mode-architecture.md)
- [Planned work](../docs-program/roadmap/known-limitations-future-work.md)
