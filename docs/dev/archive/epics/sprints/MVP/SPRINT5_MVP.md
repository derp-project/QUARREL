# SPRINT 5 - MVP

Goal: Postal ladder end-to-end beta (primary launch path).

## Sprint 4 Sanity Check Notes
- Contract/validator layer is now explicit (`src/contracts/v1/validators.js`) and enforced by tests.
- UI execution now routes through mode adapters; Local is functional, Postal/Live are scaffolded placeholders.
- Mode toggle exists with feature flags (`Postal` enabled, `Live` disabled), minimizing churn for upcoming Postal integration.
- Trust model and dual-mode architecture are documented in `docs/admin/security/postal-auth-trust-model.md` and `docs/dev/architecture/dual-mode-architecture.md`.

## Tasks
- [x] Decide GitHub auth strategy (GitHub App vs OAuth) and document rationale
- [x] Define repo layout for Postal assets (`warriors/`, `results/`, `ladder/`, `replays/`)
- [x] Implement warrior submission flow via GitHub API (fork/branch/PR or direct branch write where authorized)
- [x] Implement Postal match request trigger flow (workflow dispatch/label/comment command)
- [x] Add CI workflow to validate/assemble submitted warriors with deterministic simulator version pinning
- [x] Add CI workflow to execute scheduled/on-demand matches and emit machine-readable results
- [x] Add results ingestor in frontend adapter for workflow status + artifact/result retrieval
- [x] Add leaderboard view backed by Postal results
- [x] Add replay fetch/view flow using artifact/result references
- [x] Add failure-state UX for rate limit, workflow failure, and auth denial
- [x] Add integration tests for Postal adapter happy path and error path handling
