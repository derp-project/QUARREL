# Postal Observability Notes

Status: baseline for Sprint 6.

## Primary Signals
- Queue depth:
  - `ladder/match-queue.json.pending.length`
  - `remaining` after each run in queue file
- Throughput:
  - matches processed per `postal-run-matches` workflow run
  - scheduler additions per `postal-schedule-matches` run
- Failure rate:
  - workflow failure count from Actions UI/API
  - validation failures from `postal:validate-warriors` logs
- Replay integrity:
  - replay index growth (`replays/index.json.items.length`)
  - trace hash mismatches (should be zero)

## Log Anchors
- `[postal:validate-warriors]`
- `[postal:schedule-matches]`
- `[postal:run-matches]`

These stable prefixes support log filtering and quick triage.

## Practical Alert Heuristics
- Queue saturation:
  - `pending.length >= maxQueueSize` for 2+ consecutive schedule runs
- Starvation:
  - `remaining` in queue keeps increasing across run windows
- Replay/index drift:
  - replay files created without corresponding `replays/index.json` entries

## Operational Loop
1. Check queue depth and remaining after each run.
2. If queue grows, reduce schedule budget or increase run cadence.
3. If validation failures spike, inspect policy constraints and user docs.
4. Periodically verify replay index consistency with on-disk replay files.

## Related Runbooks
- `docs/admin/operations/playtest-checklist.md`
- `docs/admin/operations/troubleshooting.md`
- `docs/dev/product/config-reference.md`
