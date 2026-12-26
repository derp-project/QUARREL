# QUARREL

*A [DERP](https://github.com/derp-project) exhumation: Core War, played by mail, refereed by GitHub Actions. Created by [ScottVR](https://github.com/scottvr).*

**[Play it here](https://derp-project.github.io/QUARREL/)**

QUARREL is a browser-based Redcode arena where tiny hostile programs fight in a shared circular core.

Under the hood, QUARREL runs on **QUELL**: a deterministic Redcode engine built for replayability, testing, and competitive adjudication.

No HP bars. No loot crates. Just hostile instructions in a round room.

## Core Ideas
- **Determinism first**: same warriors + same settings + same seed => same result.
- **Authoritative ranked outcomes**: Postal and Live ranked paths are adjudicated centrally.
- **Dual mode product**:
  - **Postal** (primary): a king-of-the-hill ladder refereed by GitHub Actions.
  - **Live** (alpha): API + worker pipeline behind feature flag.

## Quick Start (Local Dev)
1. `npm install`
2. `npm run dev`
3. Open the shown Vite URL.

Build/test:
- `npm test`
- `npm run build`

## The Hill
Ranked play runs on GitHub itself. Players send warriors in as issues, a GitHub workflow referees them against the 20 warriors on the hill, and anyone can re-run any battle to check it. [How to play](./docs/user/postal-playtest.md) | [How it works](./docs/dev/architecture/adr/0002-postal-hill-and-issue-intake.md) | [Run your own](./docs/admin/setup/github-ops-bootstrap.md)

## Live Alpha Commands
- `npm run live:init`
- `npm run live:server`
- `npm run live:worker`

## Lore Texture (Optional, but encouraged)
- **QUILLON**: validation/sandbox/security guard.
- **QUAESTOR**: scheduler/ranking daemon.
- **QUARTERMASTER**: warrior registry layer.
- **QUIVER**: a player's warrior collection.
- **QUASH**: disqualification/failure event.
- **NO QUARTER**: hardcore ranked ladder flavor.

You never need acronym expansions to use the product. They are texture and satire, not prerequisites.

## Documentation
- Documentation hub: [`docs/index.md`](./docs/index.md)
- Developer docs: [`docs/dev/index.md`](./docs/dev/index.md)
- Architecture docs: [`docs/dev/architecture/index.md`](./docs/dev/architecture/index.md)
- Admin/hosting docs: [`docs/admin/index.md`](./docs/admin/index.md)
- User/playtest docs: [`docs/user/index.md`](./docs/user/index.md)
- Wiki publishing map: [`docs/wiki-publishing-map.md`](./docs/wiki-publishing-map.md)
- Historical references guide: [`docs/reference/index.md`](./docs/reference/index.md)
- Current system status: [`docs/dev/product/system-status.md`](./docs/dev/product/system-status.md)
- Config reference: [`docs/dev/product/config-reference.md`](./docs/dev/product/config-reference.md)

## License
QUARREL is available under the [MIT License](./LICENSE). Third-party material keeps its own license; see [`THIRD-PARTY-NOTICES.md`](./THIRD-PARTY-NOTICES.md).

## Status
MVP Sprints 1-7 are completed and archived in `docs/dev/archive/epics/sprints/`.

Current focus moves beyond the completed DOCS Epic into product polish and feature iteration.
