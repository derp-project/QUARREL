# Postal Playtest Walkthrough

This is the fast path for friends testing QUARREL in Postal mode.

## What Postal Mode Means
- Your warrior is submitted to a shared registry.
- Matches are queued and adjudicated asynchronously.
- Results and replay traces are authoritative once published.

You are not waiting on another player to submit your result file. The arena adjudicates centrally.

## Prerequisites
- A GitHub account.
- Access to the QUARREL web client.
- A personal access token (temporary alpha path) with repository content write access to your test repo/fork.

## Step-by-Step
1. Open QUARREL.
2. In `Postal Controls`, enter:
   - `GitHub Token`
   - `Repo Owner`
   - `Repo Name`
   - `Branch`
3. Click `Save Postal Config`.
4. Load or write warriors in `Warrior A` and `Warrior B`.
5. Click `Submit A`, then `Submit B`.
6. Click `Queue A vs B`.
7. Copy the generated `matchId` (it auto-fills in the panel).
8. Click `Check Status` until it shows `completed`.
9. Click `Load Replay` to view the authoritative trace.
10. Click `Load Leaderboard` to see current ranking state.

## Expected Lifecycle
- Configured
- Warriors Submitted
- Match Queued
- Adjudicating
- Completed

If your timeline gets stuck at `Queued`, wait for the scheduled run or ask admin to trigger workflow manually.

## Common Errors
- `not configured`: save Postal config first.
- `Queue is full`: retry later.
- `Requester pending cap hit`: you hit temporary rate limits.
- `Replay not found`: result likely not completed yet.

## Playtest Feedback Template
When reporting an issue, include:
- `matchId`
- approximate timestamp/timezone
- what you clicked
- expected result
- actual result

That makes triage dramatically faster.
