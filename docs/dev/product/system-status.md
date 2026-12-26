# Current System Status And Known Limits

Audience: players, admins, and developers.
Purpose: describe what QUARREL supports right now after the MVP and what should still be treated as alpha or future work.

Status date: 2026-05-23.

## Supported Modes

| Mode | Status | Best use | Authority model | Main limits |
| --- | --- | --- | --- | --- |
| Local | Supported for local play/dev | Fast warrior iteration, deterministic replay, UI smoke testing | Browser-local simulation only | Not ranked; replay cache is local to the session. |
| Postal | Primary ranked alpha path | Asynchronous playtests and GitHub-backed ladder operations | Canonical GitHub workflows publish results/replays | Requires repo write token during alpha; queue/workflow latency is expected. |
| Live | Alpha-gated | Low-latency API/worker experiments | Live API + worker process | Disabled by default; file-backed datastore; no production auth yet. |

## Product Surfaces That Work Now
- Edit or paste two warriors into `Warrior A` and `Warrior B`.
- Load built-in warriors from `Warrior Library`.
- Save, duplicate, rename, delete, import, and export custom warriors.
- Configure core size, max cycles, process limit, warrior length, starting distance, and seed.
- Compile/play deterministic local matches.
- Scrub replay frames and inspect memory ownership/writes.
- Copy a share link for local warrior source and settings.
- Submit warriors and queue matches in Postal mode when GitHub config is valid.
- Check Postal status, load Postal replays, and load Postal leaderboard snapshots.
- Run Live alpha locally when the server, worker, and alpha flag are enabled.

## Postal Known Limits
- The browser currently stores Postal config in localStorage keys documented in `docs/dev/product/config-reference.md`.
- The temporary alpha path uses a GitHub token with repository contents write access. Treat that token like a password.
- Queue and result latency depends on GitHub Actions schedule, workflow dispatch, and repository permissions.
- The UI does not yet expose workflow logs or artifact pagination.
- OAuth/GitHub App auth is documented as the preferred direction but not wired into the MVP UI.
- Replays are re-run rather than stored turn by turn, so one recorded by an older `simulatorVersion` can only be played if the current simulator still produces the same battle.
- Ranked matches always use the `koth-94nop` rules (8000 cells, 80,000 cycles). Each pairing is a single battle at one starting distance, so results are noisier than on a hill that plays many rounds.

## Live Alpha Known Limits
- Live is visible in the mode selector but disabled until `quarrel.live.alpha` is set to `1`.
- The Live datastore is `live-data/db.json`; it is not suitable for public scale or concurrent production workloads.
- API authN/authZ is deferred; do not expose public Live endpoints broadly.
- CORS is permissive for alpha.
- The optional `/api/live/jobs/process-one` endpoint only works when `LIVE_ENABLE_PROCESS_ENDPOINT=1`.
- For normal alpha operation, run the worker separately with `npm run live:worker`.

## Deployment And Build Status
- Development server: `npm run dev`.
- Production build: `npm run build`.
- Static output: `dist/`.
- Intended static hosting targets include Apache/nginx or GitHub Pages after build.
- CI/CD for broader deployment is not finalized beyond the Postal GitHub Actions workflows.

## Tests And Confidence
- Main test command: `npm test`.
- Coverage includes contracts, mode adapters, policy reading, replay integrity/indexing, warrior library, share links, parser/assembler, and deterministic traces.
- `npm test` uses a temporary Live datastore, so `live-data/` is left alone.
- `icws-94` behavior is checked against battles recorded from pMARS 0.9.5.

## Related Docs
- Player entry point: `docs/user/index.md`
- Postal walkthrough: `docs/user/postal-playtest.md`
- Admin playtest checklist: `docs/admin/operations/playtest-checklist.md`
- Config reference: `docs/dev/product/config-reference.md`
- Architecture: `docs/dev/architecture/dual-mode-architecture.md`
