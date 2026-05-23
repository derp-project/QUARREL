# SPRINT 4 - MVP

## Sprint 3 Sanity Check Notes
- Share URLs use a versioned base64url payload (`v=1`) with warriors, settings, and seed.
- URL hydration applies payload state on load with validation and clear diagnostics for decode failures.
- Replay controls now support play/pause/step/reset/seek/speed, all consuming precomputed `MatchTrace` frames.

Goal: first server-backed ladder flow.

## Tasks
- [ ] Define minimal API contract for warrior upload, match execution, and rankings
- [ ] Add server-side match runner integration using deterministic VM
- [ ] Add upload flow from client to server
- [ ] Add rankings view (top warriors, stats summary)
- [ ] Add basic tournament bracket generation/display
- [ ] Add optional anonymous mode (no account required)
- [ ] Add match result history retrieval endpoint + UI
- [ ] Add integration tests for server match + ranking updates
- [ ] Add operational notes for deployment and observability
