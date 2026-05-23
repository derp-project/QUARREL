# QUARREL Dual-Mode Architecture

Status: accepted for MVP direction.

## Product Statement
QUARREL is one product with one deterministic simulator core and one replay UI, exposed through two execution modes:
- Postal Mode (primary): GitHub-native asynchronous ladder
- Live Mode (stretch): low-latency server-authoritative ladder

Neither mode is a toy. They share contracts and replay semantics.

## Non-Negotiables
- Determinism is the core brand promise.
- Client execution is visual-only; ranked truth comes from authoritative execution.
- Core simulation package is transport-agnostic and side-effect free.
- Mode adapters are thin orchestration layers over the same contracts.

## Shared Contracts
- WarriorSubmission: identity + source + metadata + content hash
- MatchSpec: warrior refs + settings + seed + ruleset version
- MatchResult: winner + reason + cycles + simulator version + signatures/hashes
- ReplayRef: immutable pointer to trace payload + integrity hash
- LeaderboardEntry: rating + W/L/D + updated timestamp

## Adapter Boundary
The frontend consumes a mode adapter with these capabilities:
- `submitWarrior(draft)`
- `requestMatch(spec)`
- `getMatchStatus(matchId)`
- `getReplay(matchId)`
- `getLeaderboard()`

## Postal Mode (Primary)
Execution path:
- User submits warrior via GitHub-backed workflow
- CI validates/assembles/runs matches
- Artifacts/results become canonical replay + ranking inputs
- UI polls GitHub-backed status and presents ladder/replay

Strengths:
- Zero always-on backend requirement
- Full audit trail
- Novel gameplay meta loop for developers

Tradeoffs:
- Slower feedback loop
- Queue latency and workflow limits
- UX must make waiting feel intentional, not broken

## Live Mode (Stretch)
Execution path:
- User submits warrior to API
- API enqueues deterministic match jobs
- Worker executes authoritative matches
- UI receives progress via polling/SSE/WebSocket

Strengths:
- Fast iteration and better spectator flow
- Lower perceived friction

Tradeoffs:
- Infra burden (API/queue/db/ops)
- Abuse prevention and cost concerns

## Risks and Objections (Speak Now)
- GitHub rate limits and Actions concurrency can bottleneck Postal Mode.
- GitHub artifact retention policy can break long-term replay availability.
- Auth strategy must be chosen early (GitHub App vs OAuth) to avoid churn.
- If contracts are not locked early, dual-mode parity will drift.
- Ladder integrity needs strict version pinning of simulator/runtime in CI.

## Recommendations
- Build Postal Mode as launch path, not side path.
- Freeze v1 contracts before heavy UI work.
- Version simulator outputs and include checksum in all match results.
- Store a local cache/index of replays to survive artifact expiry.
- Keep Live Mode behind a feature flag until parity tests pass.
