# SPRINT 5 - MVP

Goal: Postal ladder end-to-end beta (primary launch path).

## Sprint 4 Sanity Check Notes
- Fill after Sprint 4 completion: contract drift concerns, adapter seams, and mode-toggle UX findings.

## Tasks
- [ ] Decide GitHub auth strategy (GitHub App vs OAuth) and document rationale
- [ ] Define repo layout for Postal assets (`warriors/`, `results/`, `ladder/`, `replays/`)
- [ ] Implement warrior submission flow via GitHub API (fork/branch/PR or direct branch write where authorized)
- [ ] Implement Postal match request trigger flow (workflow dispatch/label/comment command)
- [ ] Add CI workflow to validate/assemble submitted warriors with deterministic simulator version pinning
- [ ] Add CI workflow to execute scheduled/on-demand matches and emit machine-readable results
- [ ] Add results ingestor in frontend adapter for workflow status + artifact/result retrieval
- [ ] Add leaderboard view backed by Postal results
- [ ] Add replay fetch/view flow using artifact/result references
- [ ] Add failure-state UX for rate limit, workflow failure, and auth denial
- [ ] Add integration tests for Postal adapter happy path and error path handling
