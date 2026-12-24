# Postal Seasonal Ladder Versioning

Status: active MVP baseline (Sprint 6).

## Strategy
- `ladder/current.json` is the mutable latest view.
- `ladder/seasons/<snapshot-id>.json` are immutable snapshots.
- `ladder/seasons/index.json` is a reverse-chronological catalog.

## Snapshot Cadence
- Snapshot executed in `postal-run-matches` workflow after match processing, only when the standings changed.
- Snapshot IDs include season + UTC timestamp:
  - `<season>_<iso-timestamp-sanitized>`

## Season Identity
- Preferred: `ladder/current.json.season`
- Fallback: auto-derived UTC quarter (`YYYY-S<1..4>`)

## Use Cases
- Replay historical ranking states
- Audit rating progression over time
- Generate season-specific standings pages
