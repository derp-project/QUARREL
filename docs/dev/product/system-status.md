# Current System Status And Known Limits

Audience: players, admins, and developers.
Purpose: describe what QUARREL supports right now after the MVP and what should still be treated as alpha or future work.

Status date: 2026-12-26.

## Supported Modes

| Mode | Status | Best use | Authority model | Main limits |
| --- | --- | --- | --- | --- |
| Local | Supported for local play/dev | Fast warrior iteration, deterministic replay, UI smoke testing | Browser-local simulation only | Not ranked; replay cache is local to the session. |
| Postal | Built, not yet run on GitHub | Ranked play for a place on the hill | A GitHub workflow referees and publishes every battle | Replies take minutes; needs a GitHub account to submit. |
| Live | Alpha-gated | Low-latency API/worker experiments | Live API + worker process | Disabled by default; file-backed datastore; no production auth yet. |

## Product Surfaces That Work Now
- Edit or paste two warriors into `Warrior A` and `Warrior B`.
- Load built-in warriors from `Warrior Library`.
- Save, duplicate, rename, delete, import, and export custom warriors.
- Configure core size, max cycles, process limit, warrior length, starting distance, and seed.
- Compile/play deterministic local matches.
- Scrub replay frames and inspect memory ownership/writes.
- Copy a share link for local warrior source and settings.
- Submit warriors to the hill through a GitHub issue, with no token.
- See the hill, and re-run and verify any round played on it.
- Run Live alpha locally when the server, worker, and alpha flag are enabled.

## Postal Known Limits
- It has been tested against a stand-in for GitHub, not the real service.
- Results take up to five minutes to appear because GitHub caches them.
- Battles recorded by an older `simulatorVersion` play only if the current simulator gives the same result.
- Several accounts can cooperate; see the [trust model](../../admin/security/postal-auth-trust-model.md#known-weak-spots).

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
- The `Pages` workflow publishes `main` to GitHub Pages.

## Tests And Confidence
- Main test command: `npm test`.
- Coverage includes contracts, mode adapters, the Postal referee from issue to reply, replay integrity, warrior library, share links, parser/assembler, and deterministic traces.
- `npm test` uses a temporary Live datastore, so `live-data/` is left alone.
- `icws-94` behavior is checked against battles recorded from pMARS 0.9.5.

## Related Docs
- Player entry point: `docs/user/index.md`
- Postal walkthrough: `docs/user/postal-playtest.md`
- Admin playtest checklist: `docs/admin/operations/playtest-checklist.md`
- Config reference: `docs/dev/product/config-reference.md`
- Architecture: `docs/dev/architecture/dual-mode-architecture.md`
