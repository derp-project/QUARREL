# ADR 0002 - Issues In, One Hill Out

Date: 2026-12-26
Status: Accepted. Supersedes ADR 0001 for Postal mode.

## Context
Postal first asked players for a token that could write to the repository, so any player could edit the standings or the code that produces them. It also played every warrior against every other, once each, which grows with the square of the number of warriors and lets one lucky start decide a pairing.

## Decision
- **Players submit by opening a GitHub issue.** GitHub vouches for the author, and nobody needs a token. Identity comes only from the issue's `user` field, never from its text.
- **The ladder is a hill**, as on KOTH.org. It holds 20 warriors. A newcomer plays 100 rounds against each of them, everyone is rescored, and the lowest score falls off. Work per submission is therefore constant.
- **Results live on their own branch, `ladder`,** which only the workflow writes. `main` can be fully protected.
- **Every battle is pinned.** A record names each warrior's commit and source hash, plus the seed, so anyone can re-run any round.
- **The referee picks the seed** after the warrior is submitted, and pushes both before playing. Players can't shop for seeds, and a crashed run resumes with the same one.

## Data On The `ladder` Branch
| File | Contents |
| --- | --- |
| `warriors/<login>/<warrior>.red` | Latest source of a warrior; older versions are in the git history. |
| `submissions/<thousands>/<issue>.json` | Who submitted what, its source hash, the seed, and the warriors it retires. |
| `challenges/<thousands>/<issue>.json` | Every round against each warrior then on the hill, and the verdict. Never rewritten. |
| `hill.json` | Current standings, derived from the challenges of its members. |

A submission's issue number identifies that version of the warrior everywhere. A battle is `<challenger issue>.<opponent issue>.<round>`.

## Scoring
A pairing is worth 3 points a win and 1 a draw, divided by its rounds and times 100, so 0 to 300. A warrior's score is the average over its opponents on the hill. The older submission wins ties, so a newcomer has to beat the lowest score to get on.

A warrior's age is the number of challengers it has outlasted that made the hill. Its count is kept in `hill.json`.

## Retiring Warriors
A warrior on the hill never changes. A player retires their own with a `;kill <name>` line in the header of a new submission, as on KOTH.org and SAL, and the old warrior leaves before the new one fights. The entries to retire are looked up and committed with the submission, so a resumed run retires the same ones. Reusing a name without `;kill` is refused; until December 2026 it silently replaced the old version.

## Consequences
- GitHub's terms limit hosted runners to work related to the repository's software, and forbid burdens out of proportion to the benefit. Refereeing a game is a grey area, so only one run happens at a time, and per-player limits keep the volume modest.
- A bot reply can fail after results are pushed. The issue then stays open, and the next run replies from the record.
- GitHub keeps only one run waiting, so every run handles all open submissions rather than the one that triggered it.
- Friendly accounts can still throw games to each other. The per-owner limit makes that harder, not impossible.
- Changing `SIMULATOR_VERSION` or the ranked rules leaves old rounds on the hill that new code may play differently. Start a new hill when that happens.
