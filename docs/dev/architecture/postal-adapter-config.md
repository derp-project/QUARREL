# Postal Adapter

`src/modes/adapters/postalAdapter.js` reads results from `raw.githubusercontent.com` and never writes anything or needs a token. It uses the repository in `POSTAL_HOME`, unless `quarrel.postal.repoOwner` or `quarrel.postal.repoName` is set in localStorage.

| Method | What it does |
| --- | --- |
| `submitWarrior({ name, source })` | Checks the warrior and returns the link that opens a filled-in issue. |
| `getLeaderboard()` | Reads `hill.json`. |
| `getPairing(first, second)` | Finds how two submissions fared against each other. |
| `getReplay('42.17.3')` | Fetches both sources at their pinned commits, re-runs that round and checks the result. |
| `getMatchStatus(issue)` | Says whether a submission has been refereed. |
| `requestMatch()` | Always refuses: submitting is what starts battles. |

GitHub caches these files for five minutes.
