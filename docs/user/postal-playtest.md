# Postal Playtest Walkthrough

Audience: invited alpha testers.
Purpose: submit warriors, queue an authoritative Postal match, and load the resulting replay/leaderboard.

## What Postal Mode Means
- Your warrior source and manifest are submitted to a GitHub-backed registry.
- Matches are queued and adjudicated asynchronously.
- Results and replay traces are authoritative once the canonical workflow publishes them.
- You are not waiting for another player to submit result files. The arena adjudicates centrally.

## Ranked Rules
Ranked matches copy KOTH.org's '94 No Pspace hill (`koth-94nop`): the ICWS '94 draft as pMARS plays it, 8000 cells, 80,000 cycles, 8000 processes, warriors of up to 100 instructions, and starts at least 100 cells apart. Unlike the hill, each pairing is one battle, not a series of rounds.

Postal is slower than Local mode on purpose. The tradeoff is auditability and authoritative ranked outcomes.

## Prerequisites
- A GitHub account.
- Access to the QUARREL web client.
- Operator-provided repository target: `Repo Owner`, `Repo Name`, and `Branch`.
- A test repo/fork or explicit permission to use the canonical alpha repo.
- A temporary alpha GitHub token with repository contents write access for the playtest repo.

Token safety:
- Treat the token like a password.
- Do not include the token in screenshots, issue reports, shared links, commits, or chat logs.
- Revoke the token after the playtest if it was created only for this session.
- Prefer a token scoped only to the playtest repository.

## Before You Submit
1. Try your warrior locally first with `Mode` set to `Local`, after clicking `Use Ranked Rules`. Ranked matches ignore the settings on the page and always use those rules.
2. Confirm the match compiles and produces a replay.
3. Save or export your warrior if you care about preserving local edits.
4. Switch `Mode` to `Postal`.

## Step-By-Step
1. Open QUARREL.
2. Set `Mode` to `Postal`.
3. In `Postal Controls`, enter:
   - `GitHub Token`
   - `Repo Owner`
   - `Repo Name`
   - `Branch`
4. Click `Save Postal Config`.
5. Enter your GitHub login in `Submit Author Login`.
6. Load or write warriors in `Warrior A` and `Warrior B`.
7. Set `Warrior A Owner` and `Warrior B Owner` to the owner login that should be used for each warrior ref. For a simple self-test, use your own login for both.
8. Click `Submit A` and confirm the output says `ok`.
9. Click `Submit B` and confirm the output says `ok`.
10. Click `Queue A vs B`.
11. Copy the generated `matchId`; it also auto-fills in `Match ID`.
12. Click `Check Status` until status is `completed`.
13. Click `Load Replay` to view the authoritative trace.
14. Click `Load Leaderboard` to see current ranking state.

## Expected Lifecycle
- `Configured`: repo/token settings saved.
- `Warriors Submitted`: both warrior source/manifest files were written.
- `Match Queued`: match request was appended to `ladder/match-queue.json`.
- `Adjudicating`: GitHub workflow or manual operator process is running the match.
- `Completed`: result and replay are available.

If your timeline gets stuck at `Match Queued`, wait for the scheduled run or ask an admin to trigger `postal-run-matches.yml` manually.

## Common Errors And Fixes

| Message or symptom | What it usually means | What to do |
| --- | --- | --- |
| `Postal mode not configured` | Config was not saved or required fields are empty. | Re-enter token, owner, repo, branch; click `Save Postal Config`. |
| GitHub `401` or `403` | Token is missing, expired, under-scoped, or lacks repo access. | Create/re-authorize a token for the playtest repo; never paste it into bug reports. |
| `Queue is full` | `ladder/policy.json.maxQueueSize` has been reached. | Wait or ask the operator to drain the queue. |
| `Requester pending cap hit` | Too many pending requests for this requester in 24 hours. | Wait, use fewer queue attempts, or ask the operator during a coordinated test. |
| Status stays `queued` | Workflow has not run yet, is delayed, or failed. | Wait for the schedule or send `matchId` to the operator. |
| Status is `failed` | The match could not be played, for example because a warrior did not compile or changed after queueing. | Read the listed errors, fix or resubmit the warrior, and queue a new match. |
| `has not been submitted` | A queued warrior is not registered under that owner. | Submit it first and check the owner fields. |
| `Ranked matches must use the koth-94nop rules` | The request came from an outdated page or a custom client. | Reload QUARREL and queue again. |
| `Replay does not match the published result` or `Replay verification failed` | Re-running the match did not reproduce the ladder result. | Send `matchId` to the operator; a file may have been altered. |
| `plays it differently` | The replay was recorded by a different simulator version. | It can only be played with that version of QUARREL. |
| `Replay not found` | Match is not completed or replay file has not been published. | Check status again later; if completed, send `matchId` to the operator. |
| `Match not found` or `unknown` | Wrong repo/branch, typo in `matchId`, or queue/result not published. | Verify repo config and copied `matchId`. |

## What To Send In Feedback
Include:
- Mode: `Postal`
- `matchId`
- Approximate timestamp/timezone
- Browser and operating system if relevant
- What you clicked
- Expected result
- Actual result
- Any non-secret error text from `Postal Diagnostics`

Never include your GitHub token.

## Fallbacks
- If Postal setup is blocked, switch to `Local` and continue warrior iteration.
- If queue latency is high, keep the `matchId` and check status later.
- If an operator tells you the workflow is down, wait for the manual fallback run to publish results.
