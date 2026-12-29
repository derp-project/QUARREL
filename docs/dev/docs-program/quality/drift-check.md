# Docs Drift Check

Audience: documentation maintainers.
Purpose: find places where the docs no longer match the app.

Last run: 2026-12-26.

## What To Compare

| Source | Check in the docs |
| --- | --- |
| `src/main.js` | UI labels and panel flow |
| `src/modes/adapters/index.js` | Which modes are visible and enabled |
| `src/modes/adapters/postalAdapter.js`, `src/ranked/*` | Page errors, warrior checks and replay errors |
| `src/modes/adapters/liveAdapter.js`, `src/live/server.js` | Live endpoints, errors and environment variables |
| `scripts/postal/lib/submission.mjs`, `scripts/postal/lib/replies.mjs` | What the referee tells players |
| `ladder/policy.json` | Hill limits |
| `.github/ISSUE_TEMPLATE/warrior.yml` | Submission steps and field names |
| `.github/workflows/*.yml` | Workflow names (`Postal`, `Pages`, `CI`), triggers and permissions |
| `package.json` | Commands |

List the current UI labels with:

```sh
grep -nE '<(button|h2|h3|label|summary)' src/main.js
```

## Labels The Docs Rely On
- Tabs: `The Hill`, `Arena`, `Workshop`, `How It Works`. The last repeats the README's introduction and house rules in short, so change them together.
- Playback: `Compile`, `Compile + Play`, `Step`, `Play`, `Pause`, `Reset`, `Copy Share Link`, `Speed`, `Frame`.
- Arena panels: `Core Memory`, `Close-up`, `Results`.
- Settings: `Seed`, `Start Policy`, `Instruction Set`, `Mode` (`Local`, `Live`; hidden until Live is enabled), `Use Ranked Rules`.
- `Warrior Library`: `Load -> A`, `Load -> B`, `Save A`, `Save B`, `New`, `Rename`, `Delete`, `Export .red`, `Import .red`.
- `The Hill`: `Refresh Hill`, `Your Warrior`, `Submit To The Hill`.
- `Watch A Battle`: `Warrior`, `Opponent`, `Round`, `Watch`.
- `Advanced`: `Repo Owner`, `Repo Name`, `Live Base URL`, `Live Alpha Enabled`, `Save`.

## Recurring Risks
- UI copy lives inline in `src/main.js`, so labels can change without anyone thinking of the docs.
- Limits in `ladder/policy.json` are repeated in the player docs.
- Live has no server. Docs shouldn't suggest a player can join one.
