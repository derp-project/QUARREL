# Live Mode Security Baseline

Status: Sprint 7 alpha baseline.

## API Controls
- Request body limit: `LIVE_BODY_LIMIT_BYTES` (default `65536`)
- In-memory per-IP rate limit:
  - window: `LIVE_RATE_WINDOW_MS` (default `60000`)
  - max requests: `LIVE_RATE_LIMIT_MAX_REQ` (default `120`)
- CORS set to `*` for MVP alpha; tighten before broader rollout.

## Validation Controls
- Warrior submissions validated via `validateWarriorSubmission`.
- Match requests validated via `validateMatchSpec`.
- Match outputs and replay refs validated via `validateMatchResult` + `validateReplayRef`.

## Queue + Worker Safety
- Jobs are processed via a separate worker command (`npm run live:worker`).
- Retry semantics:
  - bounded attempts (`maxAttempts`, default 3)
  - delayed retry (`RETRY_DELAY_MS` in service)
- Idempotency:
  - `Idempotency-Key` and `matchId` dedupe for queue creation.

## Runner Isolation Guidance
- Run `live:server` and `live:worker` as separate processes/users where possible.
- Restrict filesystem permissions to project workspace.
- Keep outbound network disabled for worker if environment allows.

## Deferred Hardening (post-alpha)
- Replace in-memory rate limiter with shared store-backed limiter.
- Add authN/authZ for Live endpoints.
- Add signed webhook/event ingestion path for operations.
