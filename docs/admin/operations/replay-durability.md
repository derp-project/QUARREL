# Postal Replay Durability Policy

Status: active MVP policy (Sprint 6).

## Goals
- Replays remain available beyond transient workflow artifact lifetimes.
- Replay metadata is discoverable and integrity-checkable.
- Storage strategy is explicit and automatable.

## Storage Tiers
1. Durable canonical tier:
- `replays/<match-id>.json` committed in repository.
- `replays/index.json` maintained as replay catalog and integrity map.

2. Transient mirror tier:
- GitHub Actions artifact `postal-run-<run_id>` uploaded per run.
- Includes match results, queue snapshot, leaderboard, and replay files.

## Replay Index Requirements
Each replay index item includes:
- `matchId`, `replayId`, `uri`
- `traceSha256`, `frameCount`, `eventCount`
- `generatedAt`, `simulatorVersion`, `generatedBy`
- `retentionClass` and mirror metadata

This enables:
- deterministic replay verification (`traceSha256`)
- provenance/audit inspection (`generatedBy`, run ID)
- operational recovery from transient fetch failures (artifact mirror)

## Retention Policy
- Durable repo tier: retained indefinitely by default.
- Artifact mirror tier: follows GitHub artifact retention policy.
- If repo size pressure grows, move old replays to `replays/archive/` with index entries preserved.

## Operational Notes
- `scripts/postal/run-matches.mjs` updates `replays/index.json` on each processed match.
- Workflow `postal-run-matches.yml` uploads replay/result artifacts before commit.
- Clients should prefer canonical `replays/index.json` and replay files; artifact mirror is recovery path.
