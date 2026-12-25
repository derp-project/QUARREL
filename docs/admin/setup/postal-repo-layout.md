# Postal Repository Layout (MVP)

Status: accepted target layout for Sprint 5.

## Top-Level Directories
- `warriors/`
  - Canonical warrior manifests and source snapshots by user/warrior ID.
- `results/`
  - Match outputs and machine-readable adjudication artifacts.
- `ladder/`
  - Current leaderboard snapshots and season metadata.
- `replays/`
  - Replay index and one small replay per match: warriors, settings, seed and a hash to verify the re-run.

## Proposed Structure
```
warriors/
  <owner-login>/
    <warrior-id>.red
    <warrior-id>.json

results/
  matches/
    <match-id>.json
  runs/
    <workflow-run-id>.json

ladder/
  current.json
  seasons/
    <season-id>.json

replays/
  index.json
  <match-id>.json
```

## Notes
- `*.json` files must conform to v1 contracts where applicable.
- Replay durability may initially point at workflow artifacts, then mirror to durable paths.
- Result files are append-only records; leaderboard snapshots are derived views.
